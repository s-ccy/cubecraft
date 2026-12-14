import { describe, expect, it } from 'vitest'
import { SOLVED_FACELETS } from '../../src/core/cube/facelets'
import { applyAlgorithm, parseAlgorithm } from '../../src/core/cube/moves'
import { solveBeginner, solveCfop, solveStagedGoals } from '../../src/core/solver/humanSolvers'

const edges = [
  [5, 10], [7, 19], [3, 37], [1, 46],
  [32, 16], [28, 25], [30, 43], [34, 52],
  [23, 12], [21, 41], [50, 39], [48, 14],
]
const corners = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
]

function expectPiecesSolved(state: string, slots: number[][]): void {
  for (const slot of slots) {
    for (const index of slot) expect(state[index]).toBe(SOLVED_FACELETS[index])
  }
}

describe('human stage solvers', () => {
  it.each([
    ['beginner', solveBeginner, ['cross', 'first-layer', 'middle-layer', 'last-layer-orientation', 'last-layer-permutation']],
    ['CFOP', solveCfop, ['cross', 'f2l', 'oll', 'pll']],
  ] as const)('%s solves short scrambles and reaches every stage goal', (_name, solve, expectedStages) => {
    const scrambled = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm("R U F'"))
    const progress: { stage?: string; depth: number; nodes: number }[] = []
    const solution = solve(scrambled, (update) => progress.push(update))
    expect(solution.stages.map((stage) => stage.id)).toEqual(expectedStages)
    expect(applyAlgorithm(scrambled, solution.moves)).toBe(SOLVED_FACELETS)
    expect(solution.stages.flatMap((stage) => stage.moves)).toEqual(solution.moves)
    expect(solution.moves.every((move) => 'URFDLB'.includes(move.face))).toBe(true)
    expect(new Set(progress.map((update) => update.stage))).toEqual(new Set(expectedStages))

    let state = scrambled
    for (const stage of solution.stages) {
      state = applyAlgorithm(state, stage.moves)
      if (stage.id === 'cross') expectPiecesSolved(state, edges.slice(4, 8))
      if (stage.id === 'first-layer') expectPiecesSolved(state, [...edges.slice(4, 8), ...corners.slice(4, 8)])
      if (stage.id === 'middle-layer' || stage.id === 'f2l') {
        expectPiecesSolved(state, [...edges.slice(4), ...corners.slice(4, 8)])
      }
      if (stage.id === 'last-layer-orientation' || stage.id === 'oll') {
        expectPiecesSolved(state, [...edges.slice(4), ...corners.slice(4, 8)])
        expect(state.slice(0, 9)).toBe('U'.repeat(9))
      }
      if (stage.id === 'last-layer-permutation' || stage.id === 'pll') expect(state).toBe(SOLVED_FACELETS)
    }
  })

  it('returns empty stages for a solved cube', () => {
    expect(solveBeginner(SOLVED_FACELETS).moves).toEqual([])
    expect(solveCfop(SOLVED_FACELETS).moves).toEqual([])
  })

  it('supports custom slice-and-U stages with a configurable move set', () => {
    const scrambled = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm("M U M'"))
    const solution = solveStagedGoals(scrambled, [
      { id: 'first-block', solvedPieces: [], moveFaces: ['U', 'R', 'F', 'D', 'L', 'B'] },
      { id: 'lse', solvedPieces: [], solved: true, moveFaces: ['M', 'U'] },
    ], { moveFaces: ['R'] })
    expect(applyAlgorithm(scrambled, solution.moves)).toBe(SOLVED_FACELETS)
    expect(solution.stages[0].moves).toEqual([])
    expect(solution.stages[1].moves.every((move) => move.face === 'M' || move.face === 'U')).toBe(true)
  })
})
