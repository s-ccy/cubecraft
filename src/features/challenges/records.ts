import { applyAlgorithm, type Move } from '../../core/cube/moves'
import { challengeGoal, type Challenge } from './catalog'

export interface ChallengeRecord {
  bestTimeMs?: number
  bestMoves?: Move[]
}

function key(challenge: Challenge) {
  return `cubecraft-challenge-v1-${challenge.id}`
}

function isMove(value: unknown): value is Move {
  if (!value || typeof value !== 'object') return false
  return 'face' in value && typeof value.face === 'string' && /^[URFDLB]$/.test(value.face)
    && 'amount' in value && (value.amount === 1 || value.amount === 2 || value.amount === 3)
}

export function readRecord(challenge: Challenge): ChallengeRecord {
  const raw = localStorage.getItem(key(challenge))
  if (raw === null) return {}
  const value: unknown = JSON.parse(raw)
  if (!value || typeof value !== 'object') throw new Error('Invalid challenge record')
  const bestTimeMs = 'bestTimeMs' in value ? value.bestTimeMs : undefined
  const bestMoves = 'bestMoves' in value ? value.bestMoves : undefined
  if (bestTimeMs !== undefined && (typeof bestTimeMs !== 'number' || !Number.isFinite(bestTimeMs) || bestTimeMs < 0)) {
    throw new Error('Invalid challenge time')
  }
  let solution: Move[] | undefined
  if (bestMoves !== undefined) {
    if (!Array.isArray(bestMoves) || !bestMoves.length || !bestMoves.every(isMove)
      || applyAlgorithm(challenge.facelets, bestMoves) !== challengeGoal(challenge)) {
      throw new Error('Invalid challenge solution')
    }
    solution = bestMoves
  }
  return { bestTimeMs, bestMoves: solution }
}

export function saveCompletion(challenge: Challenge, timeMs: number, moves: Move[]): ChallengeRecord {
  if (!Number.isFinite(timeMs) || timeMs < 0 || !moves.length
    || applyAlgorithm(challenge.facelets, moves) !== challengeGoal(challenge)) {
    throw new Error('Invalid challenge completion')
  }
  const previous = readRecord(challenge)
  const record: ChallengeRecord = {
    bestTimeMs: Math.min(previous.bestTimeMs ?? Infinity, timeMs),
    bestMoves: !previous.bestMoves || moves.length < previous.bestMoves.length ? moves : previous.bestMoves,
  }
  localStorage.setItem(key(challenge), JSON.stringify(record))
  return record
}

export function clearRecord(challenge: Challenge): void {
  localStorage.removeItem(key(challenge))
}
