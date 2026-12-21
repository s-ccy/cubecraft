import { parseChallengeData, type Challenge } from './catalog'

const files = import.meta.glob<unknown>('../../data/challenges/*.json', { eager: true, import: 'default' })

export function loadChallenges(): Challenge[] {
  const challenges = Object.values(files).map((data) => parseChallengeData(data))
  if (!challenges.length || new Set(challenges.map((challenge) => challenge.id)).size !== challenges.length) {
    throw new Error('Empty catalogue or duplicate challenge IDs')
  }
  return challenges.sort((a, b) => a.solution.length - b.solution.length || Number(a.id) - Number(b.id))
    .map((challenge, index) => ({ ...challenge, number: index + 1 }))
}
