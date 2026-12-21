import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ANIMATION_MS, useSettings } from '../../app/settingsStore'
import { applyMove, formatAlgorithm, type Move } from '../../core/cube/moves'
import { CubeView, type CubeViewHandle } from '../../three/CubeView'
import { CubeCodeField } from '../../shared/CubeCodeField'
import { CubeMoveControls } from '../../shared/CubeMoveControls'
import { challengeGoal, type Challenge } from './catalog'
import { loadChallenges } from './catalogClient'
import { CustomChallengesPanel } from './CustomChallengesPanel'
import { clearRecord, readRecord, saveCompletion, type ChallengeRecord } from './records'

const PAGE_SIZE = 12

function formatTime(ms: number | undefined): string {
  if (ms === undefined) return '—'
  const hundredths = Math.floor(ms / 10)
  return `${Math.floor(hundredths / 6000)}:${String(Math.floor(hundredths / 100) % 60).padStart(2, '0')}.${String(hundredths % 100).padStart(2, '0')}`
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

interface Attempt {
  status: 'ready' | 'running' | 'paused' | 'completed'
  facelets: string
  moves: Move[]
  elapsedMs: number
  startedAt: number
  busy: boolean
  generation: number
}

function elapsed(attempt: Attempt): number {
  return attempt.elapsedMs + (attempt.status === 'running' ? performance.now() - attempt.startedAt : 0)
}

interface ChallengeDetailProps {
  challenge: Challenge
  record: ChallengeRecord
  storageError?: string
  onBack: () => void
  onSave: (timeMs: number, moves: Move[]) => boolean
  onClear: () => void
}

function ChallengeDetail({ challenge, record, storageError, onBack, onSave, onClear }: ChallengeDetailProps) {
  const { t } = useTranslation()
  const speed = useSettings((state) => state.animationSpeed)
  const codeFeatureEnabled = useSettings((state) => state.codeFeatureEnabled)
  const viewRef = useRef<CubeViewHandle>(null)
  const initial = (generation: number): Attempt => ({
    status: 'ready', facelets: challenge.facelets, moves: [], elapsedMs: 0, startedAt: 0, busy: false, generation,
  })
  const [attempt, setAttempt] = useState<Attempt>(() => initial(0))
  const current = useRef(attempt)
  const [clock, setClock] = useState(0)
  const [showPar, setShowPar] = useState(false)
  const [showBest, setShowBest] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const [animationError, setAnimationError] = useState<string>()
  const goal = challengeGoal(challenge)

  function commit(next: Attempt) {
    current.current = next
    setAttempt(next)
    setClock(elapsed(next))
  }

  useEffect(() => {
    if (attempt.status !== 'running') return
    const timer = window.setInterval(() => setClock(elapsed(current.current)), 50)
    return () => window.clearInterval(timer)
  }, [attempt.status])

  useEffect(() => () => {
    current.current = { ...current.current, generation: current.current.generation + 1 }
  }, [])

  function finish(next: Attempt) {
    const completed: Attempt = { ...next, elapsedMs: elapsed(next), startedAt: 0, status: 'completed', busy: false }
    commit(completed)
    setSaveFailed(!onSave(completed.elapsedMs, completed.moves))
  }

  async function turn(move: Move) {
    const before = current.current
    if (before.status !== 'running' || before.busy) return
    const next = { ...before, facelets: applyMove(before.facelets, move), moves: [...before.moves, move], busy: true }
    commit(next)
    try {
      await viewRef.current?.animateMove(move, ANIMATION_MS[speed])
      if (current.current.generation !== before.generation) return
      const after = { ...current.current, busy: false }
      if (after.facelets === goal && after.status === 'running') finish(after)
      else commit(after)
    } catch (error) {
      if (current.current.generation !== before.generation) return
      setAnimationError(errorMessage(error))
      commit(initial(before.generation + 1))
    }
  }

  function togglePause() {
    const now = current.current
    if (now.status === 'running') {
      commit({ ...now, status: 'paused', elapsedMs: elapsed(now), startedAt: 0 })
    } else if (now.status === 'paused') {
      const next = { ...now, status: 'running' as const, startedAt: performance.now() }
      if (!next.busy && next.facelets === goal) finish(next)
      else commit(next)
    }
  }

  const active = attempt.status === 'running' || attempt.status === 'paused'
  return (
    <section className="challenge-detail">
      <button type="button" onClick={onBack} disabled={active}>{t('challenges.back')}</button>
      <h2>{t(challenge.custom ? 'challenges.customChallenge' : 'challenges.challenge', { number: challenge.number })}</h2>
      <p className="muted">{t('challenges.inspection')}</p>
      {codeFeatureEnabled && <CubeCodeField facelets={challenge.facelets} />}
      <div className="challenge-stats">
        <span>{t('challenges.par')}: <strong>{challenge.solution.length}</strong></span>
        <span>{t('challenges.bestMoves')}: <strong>{record.bestMoves?.length ?? '—'}</strong></span>
        <span>{t('challenges.bestTime')}: <strong>{formatTime(record.bestTimeMs)}</strong></span>
      </div>
      {storageError && <p role="alert" className="notice">{t('challenges.storageError', { message: storageError })}</p>}
      {animationError && <p role="alert" className="notice">{t('challenges.animationError', { message: animationError })}</p>}
      <div className="challenge-play">
        <CubeView key={attempt.generation} ref={viewRef} facelets={attempt.facelets}
          controlsDisabled={attempt.status !== 'running'} masked={attempt.status === 'paused'} />
        <div className="card">
          <div className="challenge-stats">
            <span>{t('challenges.time')}: <strong role="timer">{formatTime(clock)}</strong></span>
            <span>{t('challenges.moves')}: <strong>{attempt.moves.length}</strong></span>
          </div>
          {attempt.status === 'completed' && <p role="status">{t('challenges.completed')}</p>}
          <div className="button-row">
            {!active && <button type="button" className="primary" onClick={() => {
              setAnimationError(undefined)
              setSaveFailed(false)
              commit({ ...initial(current.current.generation + 1), status: 'running', startedAt: performance.now() })
            }}>{t(attempt.status === 'completed' ? 'challenges.tryAgain' : 'challenges.start')}</button>}
            {active && <>
              <button type="button" onClick={togglePause}>{t(attempt.status === 'paused' ? 'challenges.unpause' : 'challenges.pause')}</button>
              <button type="button" onClick={() => commit(initial(current.current.generation + 1))}>{t('challenges.giveUp')}</button>
            </>}
          </div>
          <CubeMoveControls disabled={attempt.status !== 'running' || attempt.busy} onMove={(move) => void turn(move)} />
          <p className="small muted">{t('challenges.metric')}</p>
        </div>
      </div>
      {saveFailed && <button type="button" onClick={() => setSaveFailed(!onSave(attempt.elapsedMs, attempt.moves))}>{t('challenges.retrySave')}</button>}
      <div className="card">
        <div className="button-row">
          <button type="button" aria-expanded={showBest} disabled={!record.bestMoves}
            onClick={() => setShowBest(!showBest)}>{t(showBest ? 'challenges.hideBest' : 'challenges.revealBest')}</button>
          <button type="button" aria-expanded={showPar}
            onClick={() => setShowPar(!showPar)}>{t(showPar ? 'challenges.hidePar' : 'challenges.revealPar')}</button>
          <button type="button" onClick={() => setConfirmClear(true)}>{t('challenges.clear')}</button>
        </div>
        {showBest && record.bestMoves && <p><strong>{t('challenges.bestSolution')}: </strong><code dir="ltr">{formatAlgorithm(record.bestMoves)}</code></p>}
        {showPar && <p><strong>{t('challenges.parSolution')}: </strong><code dir="ltr">{formatAlgorithm(challenge.solution)}</code></p>}
        {confirmClear && <div role="group" aria-label={t('challenges.clear')}>
          <p>{t('challenges.confirmClear')}</p>
          <button type="button" onClick={() => {
            onClear()
            setConfirmClear(false)
            setShowBest(false)
            setSaveFailed(false)
          }}>{t('challenges.confirm')}</button>{' '}
          <button type="button" onClick={() => setConfirmClear(false)}>{t('challenges.cancel')}</button>
        </div>}
      </div>
    </section>
  )
}

export function ChallengesPage() {
  const { t } = useTranslation()
  const codeFeatureEnabled = useSettings((state) => state.codeFeatureEnabled)
  const [challenges, setChallenges] = useState<Challenge[]>()
  const [loadError, setLoadError] = useState<string>()
  const [records, setRecords] = useState<Record<string, ChallengeRecord>>({})
  const [storageErrors, setStorageErrors] = useState<Record<string, string>>({})
  const [selected, setSelected] = useState<Challenge>()
  const [page, setPage] = useState(0)
  const [retry, setRetry] = useState(0)
  const knownChallenges = useRef(new Map<Challenge['id'], Challenge>())

  useEffect(() => {
    if (!codeFeatureEnabled) setSelected((current) => current?.custom ? undefined : current)
  }, [codeFeatureEnabled])

  const refreshRecords = useCallback((catalog: Challenge[] = [...knownChallenges.current.values()]) => {
    const next: Record<string, ChallengeRecord> = {}
    const errors: Record<string, string> = {}
    for (const challenge of catalog) {
      knownChallenges.current.set(challenge.id, challenge)
      try {
        next[challenge.id] = readRecord(challenge)
      } catch (error) {
        errors[challenge.id] = errorMessage(error)
      }
    }
    setRecords((previous) => ({ ...previous, ...next }))
    setStorageErrors((previous) => {
      const merged = { ...previous }
      for (const challenge of catalog) delete merged[challenge.id]
      return { ...merged, ...errors }
    })
  }, [])

  useEffect(() => {
    setLoadError(undefined)
    try {
      const catalog = loadChallenges()
      setChallenges(catalog)
      refreshRecords(catalog)
    } catch (error) {
      setLoadError(errorMessage(error))
    }
  }, [retry, refreshRecords])

  function updateRecord(challenge: Challenge, action: () => ChallengeRecord): boolean {
    try {
      const record = action()
      setRecords((previous) => ({ ...previous, [challenge.id]: record }))
      setStorageErrors((previous) => {
        const next = { ...previous }
        delete next[challenge.id]
        return next
      })
      return true
    } catch (error) {
      setStorageErrors((previous) => ({ ...previous, [challenge.id]: errorMessage(error) }))
      return false
    }
  }

  const pages = Math.ceil((challenges?.length ?? 0) / PAGE_SIZE)
  const visibleSelected = selected?.custom && !codeFeatureEnabled ? undefined : selected
  return (
    <div className="page challenges-page">
      <h1>{t('challenges.title')}</h1>
      <p>{t('challenges.description')}</p>
      {!challenges && !loadError && <p role="status">{t('challenges.loading')}</p>}
      {loadError && <div role="alert">
        <p>{t('challenges.loadError', { message: loadError })}</p>
        <button type="button" onClick={() => setRetry(retry + 1)}>{t('challenges.retry')}</button>
      </div>}
      {codeFeatureEnabled && <div hidden={!!visibleSelected}>
        <CustomChallengesPanel records={records} storageErrors={storageErrors} onSelect={setSelected}
          onRecordsChanged={refreshRecords} formatTime={formatTime} />
      </div>}
      {visibleSelected ? <ChallengeDetail key={visibleSelected.id} challenge={visibleSelected} record={records[visibleSelected.id] ?? {}}
        storageError={storageErrors[visibleSelected.id]} onBack={() => setSelected(undefined)}
        onSave={(timeMs, moves) => updateRecord(visibleSelected, () => saveCompletion(visibleSelected, timeMs, moves))}
        onClear={() => updateRecord(visibleSelected, () => { clearRecord(visibleSelected); return {} })} />
        : <>
          {Object.keys(storageErrors).length > 0 && <div role="alert">
            <p>{t('challenges.storageError', { message: Object.values(storageErrors)[0] })}</p>
            <button type="button" onClick={() => refreshRecords()}>{t('challenges.retry')}</button>
          </div>}
          {challenges && <>
          <h2>{t('challenges.builtInTitle')}</h2>
          <p className="muted">{t('challenges.order', { count: challenges.length })}</p>
          <div className="challenge-table-wrap">
            <table className="challenge-table">
              <thead><tr>
                <th scope="col">{t('challenges.challengeColumn')}</th>
                <th scope="col">{t('challenges.par')}</th>
                <th scope="col">{t('challenges.bestMoves')}</th>
                <th scope="col">{t('challenges.bestTime')}</th>
              </tr></thead>
              <tbody>{challenges.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((challenge) => (
                <tr key={challenge.id}>
                  <th scope="row"><button type="button" onClick={() => setSelected(challenge)}>{t('challenges.challenge', { number: challenge.number })}</button></th>
                  <td>{challenge.solution.length}</td>
                  <td>{storageErrors[challenge.id] ? '!' : records[challenge.id]?.bestMoves?.length ?? '—'}</td>
                  <td>{storageErrors[challenge.id] ? '!' : formatTime(records[challenge.id]?.bestTimeMs)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <nav className="button-row challenge-pagination" aria-label={t('challenges.pagination')}>
            <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>{t('challenges.previous')}</button>
            <span aria-live="polite">{t('challenges.page', { page: page + 1, total: pages })}</span>
            <button type="button" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>{t('challenges.next')}</button>
          </nav>
          </>}
        </>}
    </div>
  )
}
