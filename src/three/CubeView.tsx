import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSettings } from '../app/settingsStore'
import type { Move } from '../core/cube/moves'
import { CubeRenderer, type CubeHighlight } from './CubeRenderer'

export interface CubeViewHandle {
  animateMove: (move: Move, durationMs: number) => Promise<void>
}

type ViewAction = 'rotateLeft' | 'rotateRight' | 'rotateUp' | 'rotateDown' | 'zoomIn' | 'zoomOut' | 'reset'

interface CubeViewProps {
  facelets: string
  className?: string
  highlight?: CubeHighlight
  controlsDisabled?: boolean
  masked?: boolean
}

export const CubeView = forwardRef<CubeViewHandle, CubeViewProps>(function CubeView(
  { facelets, className = 'cube-view', highlight, controlsDisabled = false, masked = false },
  ref,
) {
  const { t } = useTranslation()
  const cubeAppearance = useSettings((s) => s.cubeAppearance)
  const containerRef = useRef<HTMLDivElement>(null)
  const rendererRef = useRef<CubeRenderer | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    try {
      rendererRef.current = new CubeRenderer(container)
    } catch {
      setFailed(true)
      return
    }
    return () => {
      rendererRef.current?.dispose()
      rendererRef.current = null
    }
  }, [])

  useEffect(() => {
    rendererRef.current?.setState(facelets)
  }, [facelets])

  useEffect(() => {
    rendererRef.current?.setAppearance(cubeAppearance)
  }, [cubeAppearance])

  useEffect(() => {
    rendererRef.current?.setHighlight(highlight ?? null)
  }, [highlight])

  useEffect(() => {
    rendererRef.current?.setControlsEnabled(!controlsDisabled && !masked)
  }, [controlsDisabled, masked])

  useImperativeHandle(
    ref,
    () => ({
      animateMove: (move, durationMs) => rendererRef.current?.animateMove(move, durationMs) ?? Promise.resolve(),
    }),
    [],
  )

  const viewButtons: { key: ViewAction; label: string; symbol: string }[] = [
    { key: 'rotateLeft', label: t('common.view.rotateLeft'), symbol: '←' },
    { key: 'rotateUp', label: t('common.view.rotateUp'), symbol: '↑' },
    { key: 'rotateDown', label: t('common.view.rotateDown'), symbol: '↓' },
    { key: 'rotateRight', label: t('common.view.rotateRight'), symbol: '→' },
    { key: 'zoomIn', label: t('common.view.zoomIn'), symbol: '+' },
    { key: 'zoomOut', label: t('common.view.zoomOut'), symbol: '−' },
    { key: 'reset', label: t('common.view.reset'), symbol: '⟲' },
  ]

  function runViewAction(action: ViewAction) {
    if (controlsDisabled || masked) return
    const renderer = rendererRef.current
    if (!renderer) return
    switch (action) {
      case 'rotateLeft':
        renderer.rotateView('left')
        break
      case 'rotateRight':
        renderer.rotateView('right')
        break
      case 'rotateUp':
        renderer.rotateView('up')
        break
      case 'rotateDown':
        renderer.rotateView('down')
        break
      case 'zoomIn':
        renderer.zoomView('in')
        break
      case 'zoomOut':
        renderer.zoomView('out')
        break
      case 'reset':
        renderer.resetView()
        break
    }
  }

  return (
    <div className="cube-view-wrap">
      <div className="cube-view-stage">
        <div ref={containerRef} className={className} role="img" aria-label={t('common.cubeLabel')}
          style={{ visibility: masked ? 'hidden' : undefined }} aria-hidden={masked}>
          {failed && <p className="notice">{t('common.webglUnavailable')}</p>}
        </div>
        {masked && <div className="cube-pause-mask" role="status">{t('challenges.paused')}</div>}
      </div>
      {!failed && (
        <div className="view-controls" role="group" aria-label={t('common.view.controls')}>
          {viewButtons.map((button) => (
            <button
              key={button.key}
              type="button"
              disabled={controlsDisabled || masked}
              aria-label={button.label}
              title={button.label}
              onClick={() => runViewAction(button.key)}
            >
              <span aria-hidden="true">{button.symbol}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
})

