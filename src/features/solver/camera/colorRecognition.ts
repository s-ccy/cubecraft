import { FACES, type FaceLetter } from '../../../core/cube/facelets'

export interface RgbColor {
  r: number
  g: number
  b: number
}

export interface CapturedFace {
  samples: RgbColor[]
  averageLuminance: number
}

export type CapturedFaces = Record<FaceLetter, CapturedFace>

export interface FaceRecognition {
  facelets: string
  uncertainFacelets: number[]
  poorLightingFaces: FaceLetter[]
}

const SAMPLE_SIZE = 300
const CELL_INSET = 18
const CELL_END_INSET = 82

function luminance(color: RgbColor): number {
  return color.r * 0.2126 + color.g * 0.7152 + color.b * 0.0722
}

function trimmedAverage(pixels: RgbColor[]): RgbColor {
  const sorted = [...pixels].sort((a, b) => luminance(a) - luminance(b))
  const trim = Math.floor(sorted.length * 0.15)
  const kept = sorted.slice(trim, Math.max(trim + 1, sorted.length - trim))
  const total = kept.reduce(
    (sum, pixel) => ({ r: sum.r + pixel.r, g: sum.g + pixel.g, b: sum.b + pixel.b }),
    { r: 0, g: 0, b: 0 },
  )
  return {
    r: total.r / kept.length,
    g: total.g / kept.length,
    b: total.b / kept.length,
  }
}

export function sampleFaceGrid(video: HTMLVideoElement): CapturedFace {
  if (!video.videoWidth || !video.videoHeight) throw new Error('video-not-ready')
  const canvas = document.createElement('canvas')
  canvas.width = SAMPLE_SIZE
  canvas.height = SAMPLE_SIZE
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('canvas-unavailable')

  // Match the preview grid's 6% inset within the square video crop.
  const cropSize = Math.min(video.videoWidth, video.videoHeight) * 0.88
  const cropX = (video.videoWidth - cropSize) / 2
  const cropY = (video.videoHeight - cropSize) / 2
  context.drawImage(video, cropX, cropY, cropSize, cropSize, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE)
  const { data } = context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE)
  const samples: RgbColor[] = []

  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 3; column++) {
      const pixels: RgbColor[] = []
      const startX = column * (SAMPLE_SIZE / 3) + CELL_INSET
      const endX = column * (SAMPLE_SIZE / 3) + CELL_END_INSET
      const startY = row * (SAMPLE_SIZE / 3) + CELL_INSET
      const endY = row * (SAMPLE_SIZE / 3) + CELL_END_INSET
      for (let y = startY; y < endY; y += 4) {
        for (let x = startX; x < endX; x += 4) {
          const offset = (y * SAMPLE_SIZE + x) * 4
          if (data[offset + 3] < 220) continue
          pixels.push({ r: data[offset], g: data[offset + 1], b: data[offset + 2] })
        }
      }
      if (pixels.length === 0) throw new Error('empty-cell')
      samples.push(trimmedAverage(pixels))
    }
  }

  const averageLuminance = samples.reduce((sum, color) => sum + luminance(color), 0) / samples.length
  return { samples, averageLuminance }
}

function rgbToLab(color: RgbColor): [number, number, number] {
  const linear = [color.r, color.g, color.b].map((channel) => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  const x = (linear[0] * 0.4124 + linear[1] * 0.3576 + linear[2] * 0.1805) / 0.95047
  const y = linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722
  const z = (linear[0] * 0.0193 + linear[1] * 0.1192 + linear[2] * 0.9505) / 1.08883
  const transform = (value: number) => value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116
  const fx = transform(x)
  const fy = transform(y)
  const fz = transform(z)
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}

function colorDistance(left: RgbColor, right: RgbColor): number {
  const a = rgbToLab(left)
  const b = rgbToLab(right)
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}

export function recognizeFaceScans(scans: CapturedFaces): FaceRecognition {
  const centers = FACES.map((face) => ({ face, color: scans[face].samples[4] }))
  const facelets: string[] = []
  const uncertainFacelets: number[] = []
  const poorLightingFaces = FACES.filter((face) => {
    const level = scans[face].averageLuminance
    return level < 35
  })

  FACES.forEach((face, faceIndex) => {
    const samples = scans[face].samples
    if (samples.length !== 9) throw new Error(`Face ${face} must have nine color samples`)
    samples.forEach((sample, cellIndex) => {
      if (cellIndex === 4) {
        facelets.push(face)
        return
      }
      const matches = centers
        .map((center) => ({ face: center.face, distance: colorDistance(sample, center.color) }))
        .sort((a, b) => a.distance - b.distance)
      facelets.push(matches[0].face)
      if (matches[0].distance > 24 || matches[1].distance - matches[0].distance < 7) {
        uncertainFacelets.push(faceIndex * 9 + cellIndex)
      }
    })
  })

  return { facelets: facelets.join(''), uncertainFacelets, poorLightingFaces }
}
