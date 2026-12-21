import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { decodeCubeCode, encodeCubeCode } from '../../core/cube/code'
import { SOLVED_FACELETS } from '../../core/cube/facelets'
import { formatAlgorithm } from '../../core/cube/moves'
import { solveMethodInWorker, type ComparisonJob } from '../../core/solver/comparisonClient'
import { parseChallengeData, type Challenge } from './catalog'
import { readCustomChallenges, writeCustomChallenges } from './customChallenges'
import { clearRecord, type ChallengeRecord } from './records'

const PAGE_SIZE = 12

interface Props {
  records: Record<string, ChallengeRecord>
  storageErrors: Record<string, string>
  onSelect: (challenge: Challenge) => void
  onRecordsChanged: (challenges: Challenge[]) => void
  formatTime: (ms: number | undefined) => string
}

export function CustomChallengesPanel({ records, storageErrors, onSelect, onRecordsChanged, formatTime }: Props) {
  const { t } = useTranslation()
  const [{ challenges, error }, setStored] = useState<{ challenges?: Challenge[]; error?: string }>(() => {
    try {
      return { challenges: readCustomChallenges() }
    } catch (cause) {
      return { error: t('challenges.customError', { message: cause instanceof Error ? cause.message : String(cause) }) }
    }
  })
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [page, setPage] = useState(0)
  const [deleting, setDeleting] = useState<Challenge>()
  const [cleanupRecord, setCleanupRecord] = useState<Challenge>()
  const jobRef = useRef<ComparisonJob | null>(null)

  function setError(message: string | undefined) {
    setStored((previous) => ({ ...previous, error: message }))
  }

  function reportError(cause: unknown) {
    setError(t('challenges.customError', { message: cause instanceof Error ? cause.message : String(cause) }))
  }

  function load() {
    try {
      setStored({ challenges: readCustomChallenges() })
    } catch (cause) {
      reportError(cause)
    }
  }

  useEffect(() => {
    if (challenges) onRecordsChanged(challenges)
  }, [challenges, onRecordsChanged])
  useEffect(() => () => {
    const job = jobRef.current
    jobRef.current = null
    job?.cancel()
  }, [])

  function persist(next: Challenge[]) {
    writeCustomChallenges(next)
    const numbered = next.map((challenge, index) => ({ ...challenge, number: index + 1 }))
    setStored({ challenges: numbered })
    setPage((current) => Math.min(current, Math.max(0, Math.ceil(next.length / PAGE_SIZE) - 1)))
  }

  function add() {
    if (!challenges || jobRef.current) return
    const decoded = decodeCubeCode(code)
    if (!decoded.ok) {
      setError(t(`cubeCode.${decoded.reason === 'format' ? 'invalidFormat' : 'invalidState'}`))
      return
    }
    if (decoded.normalized === SOLVED_FACELETS) {
      setError(t('challenges.alreadySolved'))
      return
    }
    setError(undefined)
    setBusy(true)
    const job = solveMethodInWorker(decoded.facelets, 'two-phase', () => {})
    jobRef.current = job
    void job.promise.then((result) => {
      if (jobRef.current !== job) return
      if (!result.ok) throw new Error('Custom challenge could not be solved')
      const challenge = parseChallengeData({
        id: `custom-${crypto.randomUUID()}`,
        code: encodeCubeCode(decoded.facelets),
        solution: formatAlgorithm(result.solution.moves),
      }, true)
      persist([...challenges, challenge])
      setCode('')
      setPage(Math.floor(challenges.length / PAGE_SIZE))
    }).catch((cause: unknown) => {
      if (jobRef.current === job) reportError(cause)
    }).finally(() => {
      if (jobRef.current !== job) return
      jobRef.current = null
      setBusy(false)
    })
  }

  function move(index: number, offset: number) {
    if (!challenges || busy || index + offset < 0 || index + offset >= challenges.length) return
    const next = [...challenges]
    ;[next[index], next[index + offset]] = [next[index + offset], next[index]]
    try {
      persist(next)
      setPage(Math.floor((index + offset) / PAGE_SIZE))
    } catch (cause) {
      reportError(cause)
    }
  }

  function removeRecords(challenge: Challenge) {
    try {
      clearRecord(challenge)
      setCleanupRecord(undefined)
      setError(undefined)
      onRecordsChanged([challenge])
    } catch (cause) {
      setCleanupRecord(challenge)
      reportError(cause)
    }
  }

  function remove() {
    if (!challenges || !deleting || busy) return
    try {
      persist(challenges.filter((challenge) => challenge.id !== deleting.id))
      setDeleting(undefined)
      removeRecords(deleting)
    } catch (cause) {
      reportError(cause)
    }
  }

  const pages = Math.ceil((challenges?.length ?? 0) / PAGE_SIZE)
  return (
    <section className="card custom-challenges" aria-labelledby="custom-challenges-title">
      <h2 id="custom-challenges-title">{t('challenges.customTitle')}</h2>
      <p>{t('challenges.customIntro')}</p>
      <form onSubmit={(event) => { event.preventDefault(); add() }}>
        <label>{t('cubeCode.enter')}
          <input type="text" value={code} dir="ltr" spellCheck={false} disabled={busy}
            onChange={(event) => setCode(event.target.value)} />
        </label>
        <div className="button-row">
          <button type="submit" disabled={!challenges || busy || !code.trim()}>{t('challenges.addCustom')}</button>
          {busy && <span role="status">{t('challenges.preparingCustom')}</span>}
        </div>
      </form>
      {error && <p role="alert">{error}</p>}
      {!challenges && <button type="button" onClick={load}>{t('challenges.retry')}</button>}
      {cleanupRecord && <button type="button" onClick={() => removeRecords(cleanupRecord)}>{t('challenges.retryDeleteRecords')}</button>}
      {challenges?.length === 0 && <p className="muted">{t('challenges.noCustom')}</p>}
      {!!challenges?.length && <>
        <div className="challenge-table-wrap">
          <table className="challenge-table">
            <thead><tr>
              <th scope="col">{t('challenges.challengeColumn')}</th>
              <th scope="col">{t('challenges.par')}</th>
              <th scope="col">{t('challenges.bestMoves')}</th>
              <th scope="col">{t('challenges.bestTime')}</th>
              <th scope="col">{t('challenges.manage')}</th>
            </tr></thead>
            <tbody>{challenges.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((challenge, offset) => {
              const index = page * PAGE_SIZE + offset
              return <tr key={challenge.id}>
                <th scope="row"><button type="button" disabled={busy} onClick={() => onSelect(challenge)}>
                  {t('challenges.customChallenge', { number: challenge.number })}
                </button></th>
                <td>{challenge.solution.length}</td>
                <td>{storageErrors[challenge.id] ? '!' : records[challenge.id]?.bestMoves?.length ?? '—'}</td>
                <td>{storageErrors[challenge.id] ? '!' : formatTime(records[challenge.id]?.bestTimeMs)}</td>
                <td><div className="button-row">
                  <button type="button" disabled={busy || index === 0} onClick={() => move(index, -1)}
                    aria-label={t('challenges.moveUp', { number: challenge.number })}>↑</button>
                  <button type="button" disabled={busy || index === challenges.length - 1} onClick={() => move(index, 1)}
                    aria-label={t('challenges.moveDown', { number: challenge.number })}>↓</button>
                  <button type="button" disabled={busy || !!cleanupRecord} onClick={() => setDeleting(challenge)}>
                    {t('challenges.deleteCustom', { number: challenge.number })}
                  </button>
                </div></td>
              </tr>
            })}</tbody>
          </table>
        </div>
        {pages > 1 && <nav className="button-row" aria-label={t('challenges.customPagination')}>
          <button type="button" disabled={busy || page === 0} onClick={() => setPage(page - 1)}>{t('challenges.previous')}</button>
          <span>{t('challenges.page', { page: page + 1, total: pages })}</span>
          <button type="button" disabled={busy || page + 1 === pages} onClick={() => setPage(page + 1)}>{t('challenges.next')}</button>
        </nav>}
      </>}
      {deleting && <div role="group" aria-label={t('challenges.deleteCustom', { number: deleting.number })}>
        <p>{t('challenges.confirmDelete')}</p>
        <button type="button" disabled={busy} onClick={remove}>{t('challenges.confirmDeleteButton')}</button>{' '}
        <button type="button" onClick={() => setDeleting(undefined)}>{t('challenges.cancel')}</button>
      </div>}
    </section>
  )
}
