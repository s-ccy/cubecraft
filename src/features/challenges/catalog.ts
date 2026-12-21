import { FACES } from '../../core/cube/facelets'
import { decodeCubeCode } from '../../core/cube/code'
import { applyAlgorithm, parseAlgorithm, type Move } from '../../core/cube/moves'

export interface Challenge {
  id: number | string
  number: number
  facelets: string
  solution: Move[]
  custom?: boolean
}

export function challengeGoal(challenge: Pick<Challenge, 'facelets'>): string {
  return FACES.map((_, index) => challenge.facelets[index * 9 + 4].repeat(9)).join('')
}

export function parseChallengeData(data: unknown, custom = false): Challenge {
  if (!data || typeof data !== 'object' || !('id' in data) || !('code' in data)
    || !('solution' in data) || typeof data.code !== 'string' || typeof data.solution !== 'string') {
    throw new Error('Invalid challenge data')
  }
  const id = data.id
  if (typeof id !== 'string' && typeof id !== 'number') throw new Error('Invalid challenge ID')
  if (custom
    ? typeof id !== 'string' || !/^custom-[a-zA-Z0-9-]+$/.test(id)
    : typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1) {
    throw new Error('Invalid challenge ID')
  }
  const decoded = decodeCubeCode(data.code)
  if (!decoded.ok || (!custom && decoded.facelets !== decoded.normalized)) {
    throw new Error(`Invalid starting state for challenge ${id}`)
  }
  const goal = challengeGoal(decoded)
  if (decoded.facelets === goal) throw new Error(`Invalid starting state for challenge ${id}`)
  const solution = parseAlgorithm(data.solution)
  if (!solution.length || solution.some((move) => !/^[URFDLB]$/.test(move.face))
    || applyAlgorithm(decoded.facelets, solution) !== goal) {
    throw new Error(`Invalid PAR solution for challenge ${id}`)
  }
  return { id, number: 0, facelets: decoded.facelets, solution, custom }
}
