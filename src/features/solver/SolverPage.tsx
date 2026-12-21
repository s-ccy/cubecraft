import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FACES, FACELET_COUNT, SOLVED_FACELETS } from '../../core/cube/facelets'
import { applyAlgorithm, formatMove, type Move } from '../../core/cube/moves'
import { validateFacelets, type ValidationIssue } from '../../core/validation/validate'
import { solveMethodInWorker, type ComparisonJob } from '../../core/solver/comparisonClient'
import { validateTargetFacelets } from '../../core/solver/targetState'
import { measureSolution, type MethodSolution, type SearchProgress, type SolverMethod } from '../../core/solver/methodTypes'
import { useCubePlayback } from '../../app/useCubePlayback'
import { CubeView } from '../../three/CubeView'
import { PlaybackControls } from '../playback/PlaybackControls'
import { CameraScanner } from './camera/CameraScanner'
import { FaceletPainter } from './FaceletPainter'
import { useSettings } from '../../app/settingsStore'
import { displayName } from '../../shared/displayNames'
import { CubeCodeField } from '../../shared/CubeCodeField'
import { decodeCubeCode } from '../../core/cube/code'
import type { FaceLetter } from '../../core/cube/facelets'

const METHODS: SolverMethod[] = ['two-phase', 'beginner', 'cfop', 'roux', 'optimal']

interface SolutionEntry {
  method: SolverMethod
  status: 'running' | 'ready' | 'cancelled' | 'error'
  solution?: MethodSolution
  normalized?: string
  progress?: SearchProgress
  elapsedMs?: number
  error?: string
  goalMode?: 'standard' | 'constructed'
}

function randomScramble(length: number): Move[] {
  const moves: Move[] = []
  for (let i = 0; i < length; i++) {
    const face = FACES[Math.floor(Math.random() * FACES.length)]
    const amount = (Math.floor(Math.random() * 3) + 1) as Move['amount']
    moves.push({ face, amount })
  }
  return moves
}

export function SolverPage() {
  const { t, i18n } = useTranslation()
  const appearance = useSettings((state) => state.cubeAppearance)
  const codeFeatureEnabled = useSettings((state) => state.codeFeatureEnabled)
  const [input, setInput] = useState(SOLVED_FACELETS)
  const [inputCode, setInputCode] = useState('')
  const [codeStatus, setCodeStatus] = useState<'format' | 'state' | 'imported'>()
  const [issues, setIssues] = useState<ValidationIssue[] | null>(null)
  const [checked, setChecked] = useState(false)
  const [endEnabled, setEndEnabled] = useState(false)
  const [desiredState, setDesiredState] = useState<string | null>(null)
  const [endIssues, setEndIssues] = useState<ValidationIssue[] | null>(null)
  const [endChecked, setEndChecked] = useState(false)
  const [entries, setEntries] = useState<SolutionEntry[]>([])
  const [selectedMethod, setSelectedMethod] = useState<SolverMethod>('two-phase')
  const selectedMethodRef = useRef<SolverMethod>('two-phase')
  const jobs = useRef(new Map<SolverMethod, ComparisonJob>())
  const requestId = useRef(0)
  const solutionView = useRef<HTMLDivElement>(null)
  const [cameraOpen, setCameraOpen] = useState(false)
  const playback = useCubePlayback(SOLVED_FACELETS)
  const centreColours = FACES.map((_, index) => input[index * 9 + 4])
  const centresValid = new Set(centreColours).size === 6
    && centreColours.every((colour) => FACES.some((face) => face === colour))
  const perfectEnd = centresValid ? centreColours.map((colour) => colour.repeat(9)).join('') : SOLVED_FACELETS
  const endInput = desiredState ?? perfectEnd

  useEffect(() => () => {
    requestId.current++
    for (const job of jobs.current.values()) job.cancel()
    jobs.current.clear()
  }, [])

  function cancelAll() {
    requestId.current++
    for (const job of jobs.current.values()) job.cancel()
    jobs.current.clear()
    setEntries((current) => current.map((entry) => entry.status === 'running'
      ? { ...entry, status: 'cancelled' }
      : entry))
  }

  /** Changing the editor cancels any playback and clears the previous result. */
  function updateInput(next: string) {
    cancelAll()
    setEntries([])
    setInput(next)
    setCodeStatus(undefined)
    playback.load(next)
    setIssues(null)
    setChecked(false)
    setEndIssues(null)
    setEndChecked(false)
  }

  function updateEnd(next: string | null) {
    cancelAll()
    setEntries([])
    setDesiredState(next)
    setEndIssues(null)
    setEndChecked(false)
    playback.load(input)
  }

  function toggleEnd(enabled: boolean) {
    cancelAll()
    setEntries([])
    setEndEnabled(enabled)
    setEndIssues(null)
    setEndChecked(false)
    playback.load(input)
  }

  function reverseInputs() {
    const nextStart = endInput
    setDesiredState(input)
    updateInput(nextStart)
    setIssues(validateFacelets(nextStart).issues)
    setChecked(true)
  }

  /** Builds a localised message using the selected paint names. */
  function describeIssue(issue: ValidationIssue): string {
    const params: Record<string, string | number> = {}
    for (const [key, value] of Object.entries(issue.params ?? {})) {
      if (key === 'color') {
        params[key] = displayName(value as FaceLetter, appearance, t, i18n?.resolvedLanguage)
      } else if (key === 'colors') {
        params[key] = [...String(value)].map((c) => displayName(c as FaceLetter, appearance, t, i18n?.resolvedLanguage)).join(', ')
      } else {
        params[key] = value
      }
    }
    return t(`solver.issues.${issue.code}`, params)
  }

  function check() {
    setIssues(validateFacelets(input).issues)
    setChecked(true)
  }

  function importCode() {
    const result = decodeCubeCode(inputCode)
    if (!result.ok) {
      setCodeStatus(result.reason)
      return
    }
    updateInput(result.facelets)
    setCodeStatus('imported')
  }

  function checkEnd() {
    const start = validateFacelets(input)
    setIssues(start.issues)
    setChecked(true)
    setEndChecked(true)
    setEndIssues(start.valid ? validateTargetFacelets(input, endInput).issues : null)
  }

  function solve() {
    cancelAll()
    const validation = validateFacelets(input)
    setIssues(validation.issues)
    setChecked(true)
    if (!validation.valid) {
      setEntries([])
      if (endEnabled) {
        setEndChecked(true)
        setEndIssues(null)
      }
      return
    }
    const target = endEnabled ? endInput : undefined
    if (target !== undefined) {
      const endValidation = validateTargetFacelets(input, target)
      setEndIssues(endValidation.issues)
      setEndChecked(true)
      if (!endValidation.valid) {
        setEntries([])
        return
      }
    }
    const id = requestId.current
    selectedMethodRef.current = 'two-phase'
    setSelectedMethod('two-phase')
    setEntries(METHODS.map((method) => ({ method, status: 'running' })))
    playback.load(input)
    for (const method of METHODS) {
      const started = performance.now()
      const job = solveMethodInWorker(input, method, (progress) => {
        if (id !== requestId.current) return
        setEntries((current) => current.map((entry) => entry.method === method ? { ...entry, progress } : entry))
      }, target)
      jobs.current.set(method, job)
      void job.promise.then((result) => {
        if (id !== requestId.current || jobs.current.get(method) !== job) return
        if (!result.ok) throw new Error(result.issues.map((issue) => describeIssue(issue)).join('; '))
        jobs.current.delete(method)
        setEntries((current) => current.map((entry) => entry.method === method
          ? { ...entry, status: 'ready', solution: result.solution, normalized: result.normalized, goalMode: result.goalMode, elapsedMs: performance.now() - started }
          : entry))
        if (selectedMethodRef.current === method) playback.load(input, result.solution.moves)
      }).catch((error: unknown) => {
        if (id !== requestId.current || jobs.current.get(method) !== job) return
        jobs.current.delete(method)
        setEntries((current) => current.map((entry) => entry.method === method
          ? { ...entry, status: 'error', error: error instanceof Error ? error.message : String(error) }
          : entry))
      })
    }
  }

  function cancelMethod(method: SolverMethod) {
    const job = jobs.current.get(method)
    jobs.current.delete(method)
    job?.cancel()
    setEntries((current) => current.map((entry) => entry.method === method ? { ...entry, status: 'cancelled' } : entry))
  }

  function selectSolution(entry: SolutionEntry) {
    if (!entry.solution || !entry.normalized) return
    selectedMethodRef.current = entry.method
    setSelectedMethod(entry.method)
    playback.load(input, entry.solution.moves)
    solutionView.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
  }

  function scramble() {
    const moves = randomScramble(20)
    updateInput(applyAlgorithm(SOLVED_FACELETS, moves))
  }

  const valid = checked && issues !== null && issues.length === 0
  const isFullyEntered = input.length === FACELET_COUNT
  const solving = entries.some((entry) => entry.status === 'running')
  const selectedEntry = entries.find((entry) => entry.method === selectedMethod && entry.status === 'ready')
  const optimalSolution = entries.find((entry) => entry.method === 'optimal' && entry.status === 'ready')?.solution
  const optimalCount = optimalSolution ? measureSolution(optimalSolution.moves).faceTurns : undefined

  return (
    <section className="page">
      <h1>{t('solver.title')}</h1>
      <p className="muted">{t('solver.intro')}</p>

      <div className="solver-layout">
        <div className="card state-input">
          <div className="button-row">
            <button type="button" onClick={() => setCameraOpen(true)}>{t('solver.camera.open')}</button>
          </div>
          {cameraOpen && (
            <CameraScanner
              onClose={() => setCameraOpen(false)}
              onConfirm={(state) => {
                updateInput(state)
                setCameraOpen(false)
              }}
            />
          )}
          <section aria-label={t('solver.endState.startLabel')}>
            <FaceletPainter input={input} onChange={updateInput} />
            {codeFeatureEnabled && <>
              <CubeCodeField facelets={input} />
              <form className="cube-code-import" onSubmit={(event) => { event.preventDefault(); importCode() }}>
                <label>{t('cubeCode.enter')}
                  <input type="text" value={inputCode} dir="ltr" spellCheck={false}
                    onChange={(event) => { setInputCode(event.target.value); setCodeStatus(undefined) }} />
                </label>
                <div className="button-row">
                  <button type="submit" disabled={!inputCode.trim()}>{t('cubeCode.import')}</button>
                </div>
                {codeStatus && <p role={codeStatus === 'imported' ? 'status' : 'alert'}>
                  {t(`cubeCode.${codeStatus === 'imported' ? 'imported' : codeStatus === 'format' ? 'invalidFormat' : 'invalidState'}`)}
                </p>}
              </form>
            </>}
          </section>

          <div className="button-row">
            <button type="button" onClick={() => updateInput(SOLVED_FACELETS)}>{t('solver.clear')}</button>
            <button type="button" onClick={scramble}>{t('solver.scramble')}</button>
            <button type="button" onClick={check} disabled={!isFullyEntered}>{t('solver.check')}</button>
          </div>

          {checked && valid && <p className="notice success">{t('solver.valid')}</p>}
          {checked && issues && issues.length > 0 && (
            <div className="notice error">
              <p>{t('solver.invalid')}</p>
              <ul>
                {issues.map((issue, i) => (
                  <li key={`${issue.code}-${i}`}>{describeIssue(issue)}</li>
                ))}
              </ul>
            </div>
          )}

          <section className="desired-end-state" aria-labelledby="desired-end-title">
            <h2 id="desired-end-title">{t('solver.endState.title')}</h2>
            <label className="end-state-toggle">
              <input type="checkbox" checked={endEnabled} onChange={(event) => toggleEnd(event.target.checked)} />
              {t('solver.endState.enable')}
            </label>
            <p className="muted small">{t('solver.endState.intro')}</p>
            {endEnabled && (
              <>
                <p className="small">{t('solver.endState.wildcardHelp')}</p>
                <p className="muted small">{t('solver.endState.centreHelp')}</p>
                <p className="muted small">{t('solver.endState.reverseHelp')}</p>
                <FaceletPainter input={endInput} onChange={updateEnd} allowUnspecified />
                <div className="button-row">
                  <button type="button" onClick={() => updateEnd(null)}>{t('solver.endState.clear')}</button>
                  <button type="button" onClick={() => updateEnd(input)}>{t('solver.endState.copy')}</button>
                  <button type="button" onClick={reverseInputs}>{t('solver.endState.reverse')}</button>
                  <button type="button" onClick={checkEnd}>{t('solver.endState.check')}</button>
                </div>
                {((endChecked && endIssues === null) || !centresValid) && <p className="notice error">{t('solver.endState.needsStart')}</p>}
                {endChecked && endIssues?.length === 0 && <p className="notice success">{t('solver.endState.valid')}</p>}
                {endChecked && endIssues && endIssues.length > 0 && (
                  <div className="notice error" role="alert">
                    <p>{t('solver.endState.invalid')}</p>
                    <ul>
                      {endIssues.map((issue, index) => <li key={`${issue.code}-${index}`}>{describeIssue(issue)}</li>)}
                    </ul>
                  </div>
                )}
              </>
            )}
          </section>

          <div className="button-row">
            <button type="button" className="primary" onClick={solve} disabled={solving || !isFullyEntered}>
              {solving ? t('solver.solving') : t('solver.solve')}
            </button>
            {solving && <button type="button" onClick={cancelAll}>{t('solver.comparison.cancelAll')}</button>}
          </div>

          {entries.length > 0 && (
            <div className="card">
              <section className="solution-comparison" aria-labelledby="solution-comparison-title">
                <h2 id="solution-comparison-title">{t('solver.comparison.title')}</h2>
                <p>{t('solver.comparison.intro')}</p>
                <p className="muted small">{t('solver.comparison.metric')}</p>
                {endEnabled && <p className="notice">{t('solver.endState.comparisonNote')}</p>}
                <p className="notice">{t('solver.comparison.longSearch')}</p>
                {entries.map((entry) => {
                  const counts = entry.solution ? measureSolution(entry.solution.moves) : null
                  return (
                    <article key={entry.method} className="solution-method">
                      <h3>{t(`solver.comparison.methods.${entry.method}.name`)}</h3>
                      <p>{t(`solver.comparison.methods.${entry.method}.description`)}</p>
                      {entry.status === 'running' && (
                        <>
                          <p role="status">{entry.progress
                            ? t('solver.comparison.progress', { depth: entry.progress.depth, nodes: entry.progress.nodes })
                            : t('solver.comparison.searching')}</p>
                          {entry.progress?.stage && <p className="muted small">{t(`solver.comparison.stages.${entry.progress.stage}`)}</p>}
                          <button type="button" onClick={() => cancelMethod(entry.method)}>{t('solver.comparison.cancel')}</button>
                        </>
                      )}
                      {entry.status === 'cancelled' && <p className="notice">{t('solver.comparison.cancelled')}</p>}
                      {entry.status === 'error' && <p className="notice error" role="alert">{t('solver.errors.unexpected')} {entry.error}</p>}
                      {entry.status === 'ready' && counts && entry.solution && (
                        <>
                          <p className="muted">{t('solver.comparison.counts', counts)}</p>
                          {entry.method !== 'optimal' && optimalCount !== undefined && (
                            <p>{t('solver.comparison.difference', { count: counts.faceTurns - optimalCount })}</p>
                          )}
                          <p className="muted small">{t('solver.comparison.elapsed', { seconds: ((entry.elapsedMs ?? 0) / 1000).toFixed(1) })}</p>
                          {entry.method === 'optimal' && <p className="notice success">{t('solver.comparison.optimalProven')}</p>}
                          {entry.goalMode === 'constructed' && <p className="notice">{t('solver.endState.constructedNote')}</p>}
                          <p className="algorithm">{entry.solution.moves.map(formatMove).join(' ') || t(endEnabled ? 'solver.endState.alreadyMatches' : 'solver.solvedAlready')}</p>
                          <button type="button" aria-pressed={selectedMethod === entry.method} onClick={() => selectSolution(entry)}>
                            {t('solver.comparison.view')}
                          </button>
                        </>
                      )}
                    </article>
                  )
                })}
              </section>
            </div>
          )}

        </div>

        <div className="solution-output">
          <div className="card solution-viewer">
            <div ref={solutionView}>
              {input.includes('?')
                ? <p className="notice error">{t('solver.endState.incompleteStart')}</p>
                : <CubeView ref={playback.viewRef} facelets={playback.state} />}
            </div>

            {selectedEntry && (
              <div className="solution">
                <h2>{t(`solver.comparison.methods.${selectedEntry.method}.name`)}</h2>
                <p className="muted">{t('solver.moveCount', { count: playback.moves.length })}</p>
                <p className="algorithm">{playback.moves.map(formatMove).join(' ')}</p>
                <p className="muted" aria-live="polite">
                  {t('solver.stepIndex', { current: playback.index, total: playback.moves.length })}
                </p>
                <PlaybackControls playback={playback} />
                {selectedEntry.solution?.stages.map((stage, index) => (
                  <section key={`${index}-${stage.id}`} className="solution-stage">
                    <h3>{t(`solver.comparison.stages.${stage.id}`)}</h3>
                    <p>{t(`solver.comparison.stageNotes.${stage.id}`)}</p>
                    <p className="algorithm">{stage.moves.map(formatMove).join(' ') || t('solver.comparison.alreadyComplete')}</p>
                  </section>
                ))}
              </div>
            )}
          <p className="muted small">{t('solver.note')}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
