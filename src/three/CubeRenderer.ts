import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import {
  FACELET_COUNT,
  FACE_GEOMETRY,
  FACES,
  SOLVED_FACELETS,
  stickerPosition,
  type FaceLetter,
} from '../core/cube/facelets'
import type { Move } from '../core/cube/moves'
import {
  DEFAULT_CUBE_APPEARANCE,
  FACE_NUMBERS,
  type CubeAppearance,
  type FacePattern,
} from '../app/settingsStore'
import { FACE_COLOR_HEX } from '../shared/faceColors'
import { isNewPattern, patternSource } from '../shared/facePatterns'

const CUBIE_SIZE = 0.96
const STICKER_SIZE = 0.8
const STICKER_OFFSET = 0.49
const FALLBACK_COLOR = '#888888'
const VIEW_ROTATE_STEP = Math.PI / 12
const VIEW_ZOOM_STEP = 1.25
const HIGHLIGHT_GLOW = 0.45
const TEXTURE_SIZE = 256

/** Colours to highlight, named by the face they belong to when the cube is solved. */
export type CubeHighlight = readonly FaceLetter[]

/** Rounds a location and normal into a string key. Stickers are identified by these keys. */
function keyOf(position: readonly number[], normal: readonly number[]): string {
  return [...position, ...normal].map((v) => Math.round(v)).join(',')
}

// Maps each sticker location (cubie position plus outward normal) to its facelet index.
const STICKER_INDEX = new Map<string, number>()
for (const face of FACES) {
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const index = FACES.indexOf(face) * 9 + row * 3 + col
      STICKER_INDEX.set(keyOf(stickerPosition(face, row, col), FACE_GEOMETRY[face].normal), index)
    }
  }
}

/**
 * Three.js view of the cube. Each cubie is a group that carries its stickers, so a
 * quarter turn is shown by moving the cubies of one layer under a temporary pivot.
 * The selected appearance is always reapplied from the facelet string, so the view matches the engine.
 */
export class CubeRenderer {
  private readonly container: HTMLElement
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera: THREE.PerspectiveCamera
  private readonly controls: OrbitControls
  private readonly resizeObserver: ResizeObserver
  private readonly cubies: THREE.Group[] = []
  private readonly stickers: THREE.Mesh[] = []
  private readonly appearanceTextures = new Map<FaceLetter, THREE.CanvasTexture>()
  private appearance: CubeAppearance = DEFAULT_CUBE_APPEARANCE
  private currentFacelets = SOLVED_FACELETS
  private frameId = 0
  private disposed = false
  private animating = false
  /** Colours requested while a turn is in progress, applied once the cubies are back in place. */
  private pendingFacelets: string | null = null
  private pendingAppearance: CubeAppearance | null = null

  constructor(container: HTMLElement) {
    this.container = container
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.domElement.style.width = '100%'
    this.renderer.domElement.style.height = '100%'
    this.renderer.domElement.style.display = 'block'
    container.appendChild(this.renderer.domElement)

    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
    this.camera.position.set(4.2, 3.4, 6.2)

    this.scene.add(new THREE.AmbientLight(0xffffff, 1.2))
    const light = new THREE.DirectionalLight(0xffffff, 1.9)
    light.position.set(3, 5, 4)
    this.scene.add(light)
    const fill = new THREE.DirectionalLight(0xffffff, 0.6)
    fill.position.set(-4, 2, -3)
    this.scene.add(fill)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.enablePan = false
    // Remembers the default camera so resetView() can restore it.
    this.controls.saveState()

    this.buildCube()
    this.resize()
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(container)
    this.loop()
  }

  setControlsEnabled(enabled: boolean): void {
    this.controls.enabled = enabled
  }

  /** Colours every sticker from a 54-character facelet string. */
  setState(facelets: string): void {
    if (facelets.length !== FACELET_COUNT) return
    this.currentFacelets = facelets
    if (this.animating) {
      // Locating stickers mid-turn would read the pivot, so wait until the turn has finished.
      this.pendingFacelets = facelets
      return
    }
    for (const sticker of this.stickers) {
      const index = STICKER_INDEX.get(this.locate(sticker))
      if (index === undefined) continue
      const letter = facelets[index] as FaceLetter
      const material = sticker.material as THREE.MeshStandardMaterial
      this.applyAppearance(letter, material)
    }
  }

  setAppearance(appearance: CubeAppearance): void {
    if (this.animating) {
      this.pendingAppearance = appearance
      return
    }
    this.applyNewAppearance(appearance)
  }

  private applyNewAppearance(appearance: CubeAppearance): void {
    this.appearance = appearance
    for (const texture of this.appearanceTextures.values()) texture.dispose()
    this.appearanceTextures.clear()
    this.setState(this.currentFacelets)
  }

  /**
   * Makes stickers glow when their solved colour is listed, so a lesson can point at pieces.
   * Highlights follow the stickers through turns, because each sticker keeps its solved colour.
   */
  setHighlight(highlight: CubeHighlight | null): void {
    for (const sticker of this.stickers) {
      const material = sticker.material as THREE.MeshStandardMaterial
      const lit = highlight?.includes(sticker.userData.homeLetter as FaceLetter) ?? false
      material.emissive.set(lit ? '#ffffff' : '#000000')
      material.emissiveIntensity = lit ? HIGHLIGHT_GLOW : 0
    }
  }

  /** Turns one layer by a quarter, half, or reversed-quarter turn. Resolves when the turn finishes. */
  animateMove(move: Move, durationMs: number): Promise<void> {
    if (this.animating) return Promise.reject(new Error('A move animation is already running'))
    if (this.disposed) return Promise.resolve()

    const axis = new THREE.Vector3(
      ...(move.face === 'M'
        ? FACE_GEOMETRY.L.normal
        : move.face === 'x'
          ? FACE_GEOMETRY.R.normal
          : FACE_GEOMETRY[move.face].normal),
    )
    // Clockwise as seen from the turned face is a negative rotation about its outward normal.
    // Prime moves (amount 3) turn one quarter counter-clockwise, not three quarters clockwise.
    const targetAngle = move.amount === 3 ? Math.PI / 2 : -move.amount * (Math.PI / 2)
    const layer = this.cubies.filter((cubie) => {
      if (move.face === 'x') return true
      if (move.face === 'M') return Math.abs(cubie.position.dot(axis)) < 0.5
      return cubie.position.dot(axis) > 0.5
    })
    const pivot = new THREE.Group()
    this.scene.add(pivot)
    for (const cubie of layer) pivot.attach(cubie)
    this.animating = true

    return new Promise<void>((resolve) => {
      const start = performance.now()
      const step = () => {
        if (this.disposed) {
          resolve()
          return
        }
        // durationMs will be doubled if the move amount is 2 (half turn), because a half turn is twice as long as a quarter turn.
        const t = durationMs <= 0 ? 1 : Math.min(1, (performance.now() - start) / (move.amount === 2 ? durationMs * 2 : durationMs))
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
        pivot.quaternion.setFromAxisAngle(axis, targetAngle * eased)
        if (t < 1) {
          requestAnimationFrame(step)
          return
        }
        for (const cubie of layer) {
          this.scene.attach(cubie)
          cubie.position.round()
        }
        this.scene.remove(pivot)
        this.animating = false
        if (this.pendingAppearance !== null) {
          const appearance = this.pendingAppearance
          this.pendingAppearance = null
          this.applyNewAppearance(appearance)
        }
        if (this.pendingFacelets !== null) {
          const pending = this.pendingFacelets
          this.pendingFacelets = null
          this.setState(pending)
        }
        resolve()
      }
      requestAnimationFrame(step)
    })
  }

  /** Orbits the camera by one step in the given direction. Mouse and touch dragging still work. */
  rotateView(direction: 'left' | 'right' | 'up' | 'down'): void {
    switch (direction) {
      case 'left':
        this.controls.rotateLeft(VIEW_ROTATE_STEP)
        break
      case 'right':
        this.controls.rotateLeft(-VIEW_ROTATE_STEP)
        break
      case 'up':
        this.controls.rotateUp(VIEW_ROTATE_STEP)
        break
      case 'down':
        this.controls.rotateUp(-VIEW_ROTATE_STEP)
        break
    }
  }

  zoomView(direction: 'in' | 'out'): void {
    if (direction === 'in') this.controls.dollyIn(VIEW_ZOOM_STEP)
    else this.controls.dollyOut(VIEW_ZOOM_STEP)
  }

  /** Restores the camera position saved at construction. */
  resetView(): void {
    this.controls.reset()
  }

  dispose(): void {
    this.disposed = true
    cancelAnimationFrame(this.frameId)
    this.resizeObserver.disconnect()
    this.controls.dispose()
    for (const texture of this.appearanceTextures.values()) texture.dispose()
    this.appearanceTextures.clear()
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose()
        ;(object.material as THREE.Material).dispose()
      }
    })
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }

  private buildCube(): void {
    const bodyGeometry = new THREE.BoxGeometry(CUBIE_SIZE, CUBIE_SIZE, CUBIE_SIZE)
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: '#262626', roughness: 0.6 })
    const stickerGeometry = new THREE.PlaneGeometry(STICKER_SIZE, STICKER_SIZE)
    const planeNormal = new THREE.Vector3(0, 0, 1)

    for (const x of [-1, 0, 1]) {
      for (const y of [-1, 0, 1]) {
        for (const z of [-1, 0, 1]) {
          if (x === 0 && y === 0 && z === 0) continue
          const cubie = new THREE.Group()
          cubie.position.set(x, y, z)
          cubie.add(new THREE.Mesh(bodyGeometry, bodyMaterial))
          this.cubies.push(cubie)
          this.scene.add(cubie)
        }
      }
    }

    for (const face of FACES) {
      const normal = new THREE.Vector3(...FACE_GEOMETRY[face].normal)
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          const position = new THREE.Vector3(...stickerPosition(face, row, col))
          const cubie = this.cubies.find((c) => c.position.equals(position))
          if (!cubie) continue
          const material = new THREE.MeshStandardMaterial({ color: '#888888', roughness: 0.35 })
          const sticker = new THREE.Mesh(stickerGeometry, material)
          sticker.quaternion.setFromUnitVectors(planeNormal, normal)
          sticker.position.copy(normal).multiplyScalar(STICKER_OFFSET)
          sticker.userData.localNormal = normal.clone()
          sticker.userData.homeLetter = SOLVED_FACELETS[FACES.indexOf(face) * 9 + row * 3 + col]
          cubie.add(sticker)
          this.stickers.push(sticker)
        }
      }
    }
  }

  private applyAppearance(face: FaceLetter, material: THREE.MeshStandardMaterial): void {
    if (this.appearance.mode === 'colors') {
      material.map = null
      material.color.set(this.appearance.faceColors[face] ?? FACE_COLOR_HEX[face] ?? FALLBACK_COLOR)
    } else {
      material.map = this.getAppearanceTexture(face)
      material.color.set('#ffffff')
    }
    material.needsUpdate = true
  }

  private getAppearanceTexture(face: FaceLetter): THREE.CanvasTexture {
    const cached = this.appearanceTextures.get(face)
    if (cached) return cached

    const canvas = document.createElement('canvas')
    canvas.width = TEXTURE_SIZE
    canvas.height = TEXTURE_SIZE
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas 2D context is unavailable for cube stickers')

    const background = this.appearance.faceColors[face] ?? FACE_COLOR_HEX[face] ?? FALLBACK_COLOR
    context.fillStyle = background
    context.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace

    switch (this.appearance.mode) {
      case 'patterns':
        if (isNewPattern(this.appearance.facePatterns[face])) {
          this.drawSavedImage(context, patternSource(this.appearance.facePatterns[face], this.appearance.patternColors[face]), texture, face)
        } else {
          this.drawPattern(context, this.appearance.facePatterns[face], this.appearance.patternColors[face])
        }
        break
      case 'numbers':
        this.drawLabel(context, String(FACE_NUMBERS[face]), background)
        break
      case 'words':
        this.drawLabel(context, this.appearance.faceLabels[face] ?? '', background)
        break
      case 'drawings':
        this.drawSavedImage(context, this.appearance.faceDrawings[face], texture, face)
        break
      case 'images':
        this.drawSavedImage(context, this.appearance.faceImages[face], texture, face)
        break
    }

    this.appearanceTextures.set(face, texture)
    return texture
  }

  private drawLabel(context: CanvasRenderingContext2D, text: string, background: string): void {
    const luminance = this.luminance(background)
    context.fillStyle = luminance > 0.45 ? '#111111' : '#ffffff'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    const width = TEXTURE_SIZE - 24
    context.font = '700 72px system-ui, sans-serif'
    if (!text.includes('\n') && context.measureText(text).width <= width) {
      context.fillText(text, TEXTURE_SIZE / 2, TEXTURE_SIZE / 2)
      return
    }
    const lineHeight = 38
    context.font = '700 32px system-ui, sans-serif'
    const lines: string[] = []
    let line = ''
    for (const character of text) {
      if (character === '\n' || (line && context.measureText(line + character).width > width)) {
        lines.push(line)
        line = ''
        if (lines.length * lineHeight >= TEXTURE_SIZE - 16) break
      }
      if (character !== '\n') line += character
    }
    if (line && lines.length * lineHeight < TEXTURE_SIZE - 16) lines.push(line)
    const top = (TEXTURE_SIZE - lines.length * lineHeight) / 2 + lineHeight / 2
    lines.forEach((value, index) => context.fillText(value, TEXTURE_SIZE / 2, top + index * lineHeight))
  }

  private drawPattern(context: CanvasRenderingContext2D, pattern: FacePattern, color: string): void {
    context.fillStyle = color || '#111111'
    context.strokeStyle = context.fillStyle
    context.lineWidth = 12

    switch (pattern) {
      case 'stripes':
        context.save()
        context.translate(TEXTURE_SIZE / 2, TEXTURE_SIZE / 2)
        context.rotate(-Math.PI / 4)
        for (let offset = -TEXTURE_SIZE; offset <= TEXTURE_SIZE; offset += 40) {
          context.fillRect(offset, -TEXTURE_SIZE, 16, TEXTURE_SIZE * 2)
        }
        context.restore()
        break
      case 'dots':
        for (let y = 32; y < TEXTURE_SIZE; y += 64) {
          for (let x = 32; x < TEXTURE_SIZE; x += 64) {
            context.beginPath()
            context.arc(x, y, 13, 0, Math.PI * 2)
            context.fill()
          }
        }
        break
      case 'checkerboard':
        for (let row = 0; row < 4; row++) {
          for (let column = 0; column < 4; column++) {
            if ((row + column) % 2 === 0) context.fillRect(column * 64, row * 64, 64, 64)
          }
        }
        break
      case 'crosshatch':
        context.beginPath()
        for (let offset = 16; offset < TEXTURE_SIZE; offset += 48) {
          context.moveTo(offset, 0)
          context.lineTo(offset, TEXTURE_SIZE)
          context.moveTo(0, offset)
          context.lineTo(TEXTURE_SIZE, offset)
        }
        context.stroke()
        break
      case 'hearts':
        for (let y = 48; y < TEXTURE_SIZE; y += 96) {
          for (let x = 48; x < TEXTURE_SIZE; x += 96) this.drawHeart(context, x, y, 28)
        }
        break
      case 'diamonds':
        for (let y = -32; y < TEXTURE_SIZE + 32; y += 64) {
          for (let x = -32; x < TEXTURE_SIZE + 32; x += 64) {
            context.beginPath()
            context.moveTo(x, y - 22)
            context.lineTo(x + 22, y)
            context.lineTo(x, y + 22)
            context.lineTo(x - 22, y)
            context.closePath()
            context.stroke()
          }
        }
        break
    }
  }

  private drawHeart(context: CanvasRenderingContext2D, x: number, y: number, size: number): void {
    context.beginPath()
    context.moveTo(x, y + size * 0.35)
    context.bezierCurveTo(x - size * 1.2, y - size * 0.35, x - size * 0.55, y - size, x, y - size * 0.45)
    context.bezierCurveTo(x + size * 0.55, y - size, x + size * 1.2, y - size * 0.35, x, y + size * 0.35)
    context.fill()
  }

  private drawSavedImage(
    context: CanvasRenderingContext2D,
    source: string | null | undefined,
    texture: THREE.CanvasTexture,
    face: FaceLetter,
  ): void {
    if (!source) return
    const image = new Image()
    image.onload = () => {
      if (this.appearanceTextures.get(face) !== texture) return
      context.drawImage(image, 0, 0, TEXTURE_SIZE, TEXTURE_SIZE)
      texture.needsUpdate = true
    }
    image.onerror = () => console.error('Unable to render saved artwork on a cube face.')
    image.src = source
  }

  private luminance(hex: string): number {
    const value = hex.replace('#', '')
    if (!/^[\da-f]{6}$/i.test(value)) return 0.5
    const channels = [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16) / 255)
    const linear = channels.map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    )
    return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722
  }

  /** Current sticker location key, taking any turns already applied to the cubie into account. */
  private locate(sticker: THREE.Mesh): string {
    const cubie = sticker.parent as THREE.Group
    const normal = (sticker.userData.localNormal as THREE.Vector3).clone().applyQuaternion(cubie.quaternion)
    return keyOf(cubie.position.toArray(), normal.toArray())
  }

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.container
    if (width === 0 || height === 0) return
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  private loop = (): void => {
    if (this.disposed) return
    this.frameId = requestAnimationFrame(this.loop)
    this.controls.update()
    this.renderer.render(this.scene, this.camera)
  }
}
