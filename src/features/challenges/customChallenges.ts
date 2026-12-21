import { encodeCubeCode } from '../../core/cube/code'
import { formatAlgorithm } from '../../core/cube/moves'
import { parseChallengeData, type Challenge } from './catalog'

const STORAGE_KEY = 'cubecraft-custom-challenges-v1'

export function readCustomChallenges(): Challenge[] {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw === null) return []
  const data: unknown = JSON.parse(raw)
  if (!Array.isArray(data)) throw new Error('Invalid custom challenge list')
  const challenges = data.map((entry) => parseChallengeData(entry, true))
  if (new Set(challenges.map((challenge) => challenge.id)).size !== challenges.length) {
    throw new Error('Duplicate custom challenge IDs')
  }
  return challenges.map((challenge, index) => ({ ...challenge, number: index + 1 }))
}

export function writeCustomChallenges(challenges: Challenge[]): void {
  const data = challenges.map((challenge) => ({
    id: challenge.id, code: encodeCubeCode(challenge.facelets), solution: formatAlgorithm(challenge.solution),
  }))
  data.forEach((entry) => parseChallengeData(entry, true))
  if (new Set(data.map((entry) => entry.id)).size !== data.length) throw new Error('Duplicate custom challenge IDs')
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}
