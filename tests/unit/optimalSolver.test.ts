import { describe, expect, it } from 'vitest'
import { FACES, SOLVED_FACELETS } from '../../src/core/cube/facelets'
import { applyAlgorithm, applyMove, parseAlgorithm, type Move } from '../../src/core/cube/moves'
import { solveOptimal } from '../../src/core/solver/optimalSolver'

// Independent facelet BFS certifies the four-move example has no shorter path.
function withinThreeMoves(target: string): boolean {
  const turns: Move[] = FACES.flatMap((face) =>
    ([1, 2, 3] as const).map((amount) => ({ face, amount })),
  )
  let frontier = [SOLVED_FACELETS]
  const seen = new Set(frontier)
  if (seen.has(target)) return true
  for (let depth = 1; depth <= 3; depth++) {
    const next: string[] = []
    for (const state of frontier) {
      for (const move of turns) {
        const result = applyMove(state, move)
        if (result === target) return true
        if (!seen.has(result)) {
          seen.add(result)
          next.push(result)
        }
      }
    }
    frontier = next
  }
  return false
}

describe('solveOptimal', () => {
  it('returns an empty solution for solved normalized facelets', () => {
    expect(solveOptimal(SOLVED_FACELETS)).toEqual({ moves: [], stages: [] })
  })

  it('finds exact half-turn-metric minima and returns solving face turns', () => {
    const examples: [string, number][] = [
      ['R', 1], ['R2', 1], ['R U', 2], ["R U R' U'", 4],
      ["F2 D L' B", 4], ['U D', 2],
    ]
    for (const [scramble, expected] of examples) {
      const state = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm(scramble))
      if (expected === 4) expect(withinThreeMoves(state), scramble).toBe(false)
      const result = solveOptimal(state)
      expect(result.moves.length, scramble).toBe(expected)
      expect(applyAlgorithm(state, result.moves), scramble).toBe(SOLVED_FACELETS)
      expect(result.moves.every((move) => FACES.some((face) => face === move.face)), scramble).toBe(true)
      expect(result.stages.flatMap((stage) => stage.moves)).toEqual(result.moves)
    }
  }, 300_000)

  it('handles longer mixed turns and does not expose mutable move templates', () => {
    const state = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm("B L2 U' F D2 R B'"))
    const result = solveOptimal(state)
    expect(applyAlgorithm(state, result.moves)).toBe(SOLVED_FACELETS)
    result.moves[0].amount = result.moves[0].amount === 1 ? 2 : 1
    const again = solveOptimal(state)
    expect(applyAlgorithm(state, again.moves)).toBe(SOLVED_FACELETS)
  })

  it('reports the search bound and accumulated nodes', () => {
    const progress: { stage?: string; depth: number; nodes: number }[] = []
    const state = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm("R U R' U'"))
    solveOptimal(state, (event) => progress.push(event))
    expect(progress.some((event) => event.stage === 'optimal' && event.depth === 4)).toBe(true)
    expect(progress.every((event) => event.depth >= 0 && event.nodes >= 0)).toBe(true)
  })
})
