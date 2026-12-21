import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ANIMATION_MS, useSettings } from '../../app/settingsStore'
import { SOLVED_FACELETS } from '../../core/cube/facelets'
import { applyMove, type Move } from '../../core/cube/moves'
import { validateTargetFacelets } from '../../core/solver/targetState'
import { CubeCodeField } from '../../shared/CubeCodeField'
import { CubeMoveControls } from '../../shared/CubeMoveControls'
import { CubeView, type CubeViewHandle } from '../../three/CubeView'
import { FaceletPainter } from '../solver/FaceletPainter'

export function CubeCodePage() {
  const { t } = useTranslation()
  const speed = useSettings((settings) => settings.animationSpeed)
  const [input, setInput] = useState(SOLVED_FACELETS)
  const [valid, setValid] = useState<boolean>()
  const [state, setState] = useState(SOLVED_FACELETS)
  const stateRef = useRef(state)
  const viewRef = useRef<CubeViewHandle>(null)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const generation = useRef(0)
  const [viewKey, setViewKey] = useState(0)
  const [error, setError] = useState<string>()

  useEffect(() => () => { generation.current++ }, [])

  function paint(next: string) {
    setInput(next)
    setValid(undefined)
  }

  function mapToRenderer() {
    if (busyRef.current) return
    stateRef.current = input
    setState(input)
    setError(undefined)
  }

  async function turn(move: Move) {
    if (busyRef.current) return
    const session = generation.current
    const previous = stateRef.current
    const next = applyMove(previous, move)
    busyRef.current = true
    setBusy(true)
    stateRef.current = next
    setState(next)
    setError(undefined)
    try {
      await viewRef.current?.animateMove(move, ANIMATION_MS[speed])
    } catch (cause) {
      if (session !== generation.current) return
      stateRef.current = previous
      setState(previous)
      setViewKey((key) => key + 1)
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      if (session === generation.current) {
        busyRef.current = false
        setBusy(false)
      }
    }
  }

  return (
    <section className="page">
      <h1>{t('cubeCode.pageTitle')}</h1>
      <p className="muted">{t('cubeCode.pageIntro')}</p>
      <div className="solver-layout">
        <section className="card state-input" aria-labelledby="code-painter-title">
          <h2 id="code-painter-title">{t('cubeCode.painterTitle')}</h2>
          <FaceletPainter input={input} onChange={paint} />
          <div className="button-row">
            <button type="button" onClick={() => paint(SOLVED_FACELETS)}>{t('solver.clear')}</button>
            <button type="button" onClick={() => setValid(validateTargetFacelets(input, input).valid)}>{t('cubeCode.validate')}</button>
            <button type="button" className="primary" disabled={busy} onClick={mapToRenderer}>{t('cubeCode.mapToRenderer')}</button>
          </div>
          {valid !== undefined && <p className={`notice ${valid ? 'success' : 'error'}`} role={valid ? 'status' : 'alert'}>
            {t(valid ? 'solver.valid' : 'solver.invalid')}
          </p>}
        </section>
        <section className="card solution-output" aria-labelledby="code-renderer-title">
          <h2 id="code-renderer-title">{t('cubeCode.rendererTitle')}</h2>
          <CubeView key={viewKey} ref={viewRef} facelets={state} />
          <CubeMoveControls disabled={busy} onMove={(move) => void turn(move)} />
          <p className="small muted">{t('challenges.metric')}</p>
          <CubeCodeField facelets={state} />
          {error && <p className="notice error" role="alert">{t('cubeCode.moveError', { message: error })}</p>}
        </section>
      </div>
    </section>
  )
}
