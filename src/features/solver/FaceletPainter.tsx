import { useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { FACE_NUMBERS, useSettings, type CubeAppearance } from '../../app/settingsStore'
import { FACES, type FaceLetter } from '../../core/cube/facelets'
import { FACE_COLOR_HEX } from '../../shared/faceColors'
import { displayName } from '../../shared/displayNames'
import { patternSource } from '../../shared/facePatterns'
import { paintFacelet } from './paintFacelet'

interface FaceletPainterProps {
  input: string
  onChange: (input: string) => void
  allowUnspecified?: boolean
}

const UNSPECIFIED_STYLE: CSSProperties = { backgroundColor: '#808080', color: '#111111' }

const NET_POSITION: Record<FaceLetter, [number, number]> = {
  U: [0, 1],
  L: [1, 0],
  F: [1, 1],
  R: [1, 2],
  B: [1, 3],
  D: [2, 1],
}

function contrastColor(color: string): string {
  if (!/^#[\da-f]{6}$/i.test(color)) return '#ffffff'
  const channels = [0, 2, 4].map((index) => parseInt(color.slice(index + 1, index + 3), 16) / 255)
  const weights = [0.2126, 0.7152, 0.0722]
  const luminance = channels
    .map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4))
    .reduce((sum, channel, index) => sum + channel * weights[index], 0)
  return luminance > 0.45 ? '#111111' : '#ffffff'
}

function stickerStyle(face: FaceLetter, appearance: CubeAppearance): CSSProperties {
  const backgroundColor = appearance.faceColors[face] ?? FACE_COLOR_HEX[face]
  const style: CSSProperties = { backgroundColor }
  switch (appearance.mode) {
    case 'patterns':
      style.backgroundImage = `url("${patternSource(appearance.facePatterns[face], appearance.patternColors[face])}")`
      style.backgroundSize = 'cover'
      break
    case 'drawings': {
      const drawing = appearance.faceDrawings[face]
      if (drawing) {
        style.backgroundImage = `url("${drawing}")`
        style.backgroundSize = 'cover'
        style.backgroundPosition = 'center'
      }
      break
    }
    case 'images': {
      const image = appearance.faceImages[face]
      if (image) {
        style.backgroundImage = `url("${image}")`
        style.backgroundSize = 'cover'
        style.backgroundPosition = 'center'
      }
      break
    }
    default:
      break
  }
  if (appearance.mode === 'numbers' || appearance.mode === 'words') {
    style.color = contrastColor(backgroundColor)
  }
  return style
}

function stickerMark(face: FaceLetter, appearance: CubeAppearance): string {
  if (appearance.mode === 'numbers') return String(FACE_NUMBERS[face])
  if (appearance.mode === 'words') return appearance.faceLabels[face] ?? ''
  return ''
}

function stickerIndexFromTarget(target: EventTarget | null, root: HTMLDivElement): number | undefined {
  if (!(target instanceof Element)) return undefined
  const sticker = target.closest<HTMLElement>('[data-sticker-index]')
  if (!sticker || !root.contains(sticker)) return undefined
  const index = Number(sticker.dataset.stickerIndex)
  return Number.isInteger(index) ? index : undefined
}

function stickerIndexAtPoint(root: HTMLDivElement, x: number, y: number): number | undefined {
  for (const sticker of root.querySelectorAll<HTMLElement>('[data-sticker-index]')) {
    const bounds = sticker.getBoundingClientRect()
    if (x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom) {
      const index = Number(sticker.dataset.stickerIndex)
      return Number.isInteger(index) ? index : undefined
    }
  }
  return undefined
}

export function FaceletPainter({ input, onChange, allowUnspecified = false }: FaceletPainterProps) {
  const { t, i18n } = useTranslation()
  const appearance = useSettings((state) => state.cubeAppearance)
  const [paint, setPaint] = useState<FaceLetter | '?'>('U')
  const activePaint = paint === '?' && !allowUnspecified ? 'U' : paint
  const netRef = useRef<HTMLDivElement>(null)
  const paintingPointer = useRef<number | null>(null)
  const lastPaintedIndex = useRef<number | null>(null)
  const appearanceStyles = useMemo(
    () => Object.fromEntries(FACES.map((face) => [face, stickerStyle(face, appearance)])) as Record<FaceLetter, CSSProperties>,
    [appearance],
  )

  function paintSticker(index: number) {
    onChange(paintFacelet(input, index, activePaint))
  }

  function startPainting(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    const index = stickerIndexFromTarget(event.target, event.currentTarget)
    if (index === undefined) return
    event.preventDefault()
    paintingPointer.current = event.pointerId
    lastPaintedIndex.current = index
    event.currentTarget.setPointerCapture(event.pointerId)
    paintSticker(index)
  }

  function continuePainting(event: ReactPointerEvent<HTMLDivElement>) {
    if (paintingPointer.current !== event.pointerId) return
    event.preventDefault()
    const index = stickerIndexAtPoint(event.currentTarget, event.clientX, event.clientY)
    if (index === undefined || index === lastPaintedIndex.current) return
    lastPaintedIndex.current = index
    paintSticker(index)
  }

  function stopPainting(event: ReactPointerEvent<HTMLDivElement>) {
    if (paintingPointer.current !== event.pointerId) return
    paintingPointer.current = null
    lastPaintedIndex.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  return (
    <>
      <div className="palette" role="radiogroup" aria-label={t('solver.palette')}>
        <span>{t('solver.palette')}:</span>
        {FACES.map((face) => {
          const mark = stickerMark(face, appearance)
          const name = displayName(face, appearance, t, i18n?.resolvedLanguage)
          return (
            <button
              key={face}
              type="button"
              role="radio"
              aria-checked={activePaint === face}
              aria-label={name}
              title={name}
              className={`swatch${activePaint === face ? ' selected' : ''}`}
              style={appearanceStyles[face]}
              onClick={() => setPaint(face)}
            >
              {mark && <span className="sticker-mark">{mark}</span>}
            </button>
          )
        })}
        {allowUnspecified && (
          <button
            type="button"
            role="radio"
            aria-checked={activePaint === '?'}
            aria-label={t('solver.endState.unspecified')}
            className={`swatch unspecified${activePaint === '?' ? ' selected' : ''}`}
            style={UNSPECIFIED_STYLE}
            onClick={() => setPaint('?')}
          >
            <span className="sticker-mark">?</span>
          </button>
        )}
      </div>

      <div
        ref={netRef}
        className="net"
        onPointerDown={startPainting}
        onPointerMove={continuePainting}
        onPointerUp={stopPainting}
        onPointerCancel={stopPainting}
        onLostPointerCapture={stopPainting}
      >
        {FACES.map((face) => {
          const [row, col] = NET_POSITION[face]
          const faceIndex = FACES.indexOf(face)
          return (
            <div
              key={face}
              className="net-face"
              style={{ gridRow: row + 1, gridColumn: col + 1 }}
              role="group"
              aria-label={t('solver.faceLabel', { face: t(`solver.faces.${face}`) })}
            >
              {Array.from({ length: 9 }, (_, i) => {
                const index = faceIndex * 9 + i
                const letter = input[index] as FaceLetter | '?'
                const mark = letter === '?' ? '?' : stickerMark(letter, appearance)
                const label = letter === '?' ? t('solver.endState.unspecified') : displayName(letter, appearance, t, i18n?.resolvedLanguage)
                return (
                  <button
                    key={index}
                    type="button"
                    className={`sticker${letter === '?' ? ' unspecified' : ''}`}
                    data-sticker-index={index}
                    aria-label={t('solver.stickerLabel', { face: label })}
                    title={label}
                    style={letter === '?' ? UNSPECIFIED_STYLE : appearanceStyles[letter]}
                    onClick={(event) => {
                      if (event.detail === 0) paintSticker(index)
                    }}
                  >
                    {mark && <span className="sticker-mark">{mark}</span>}
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>
    </>
  )
}
