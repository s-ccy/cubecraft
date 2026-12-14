import Cube from 'cubejs'
import { describe, expect, it } from 'vitest'
import { SOLVED_FACELETS } from '../../src/core/cube/facelets'
import {
  applyAlgorithm,
  formatAlgorithm,
  parseAlgorithm,
} from '../../src/core/cube/moves'
import { solveRoux } from '../../src/core/solver/rouxSolver'
import { measureSolution } from '../../src/core/solver/methodTypes'

const CORNERS = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
]
const EDGES = [
  [5, 10], [7, 19], [3, 37], [1, 46],
  [32, 16], [28, 25], [30, 43], [34, 52],
  [23, 12], [21, 41], [50, 39], [48, 14],
]

describe('Roux move support', () => {
  const scrambled = Cube.fromString(SOLVED_FACELETS).move("R U F2 D' L B2").asString()

  it.each(['M', "M'", 'M2', 'x', "x'", 'x2'])('matches cubejs for %s', (notation) => {
    const moves = parseAlgorithm(notation)
    expect(formatAlgorithm(moves)).toBe(notation)
    expect(applyAlgorithm(scrambled, moves)).toBe(Cube.fromString(scrambled).move(notation).asString())
  })

  it('supports M and U as the Roux last-six-edges move set', () => {
    const algorithm = "M U M' U2 M"
    expect(applyAlgorithm(SOLVED_FACELETS, parseAlgorithm(algorithm))).toBe(
      Cube.fromString(SOLVED_FACELETS).move(algorithm).asString(),
    )
  })

  it('counts M/M2 as two HTM and whole-cube x as a free rotation', () => {
    expect(measureSolution(parseAlgorithm('M M2 x U2'))).toEqual({
      faceTurns: 5,
      turns: 3,
      rotations: 1,
    })
  })
})

describe('Roux staged search', () => {
  it('preserves the first block while solving the second block and CMLL', () => {
    const start = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm('R'))
    const reports: string[] = []
    const solution = solveRoux(start, (progress) => {
      if (progress.stage) reports.push(progress.stage)
    })
    const checkpoints: string[] = []
    let state = start

    for (const stage of solution.stages) {
      state = applyAlgorithm(state, stage.moves)
      checkpoints.push(state)
    }

    expect(solution.stages.map((stage) => stage.id)).toEqual([
      'first-block', 'second-block', 'cmll', 'lse',
    ])
    expect(solution.moves).toEqual(solution.stages.flatMap((stage) => stage.moves))
    const solvedAt = (checkpoint: string, slots: number[][]) =>
      slots.every((slot) => slot.every((index) => checkpoint[index] === SOLVED_FACELETS[index]))
    expect(solvedAt(checkpoints[0], [...CORNERS.slice(5, 7), ...EDGES.slice(6, 7), ...EDGES.slice(9, 11)])).toBe(true)
    expect(solvedAt(checkpoints[1], [
      ...CORNERS.slice(4, 8),
      ...EDGES.slice(4, 5), ...EDGES.slice(6, 7), ...EDGES.slice(8, 12),
    ])).toBe(true)
    expect(solvedAt(checkpoints[2], [...CORNERS, ...EDGES.slice(4, 5), ...EDGES.slice(6, 7), ...EDGES.slice(8, 12)])).toBe(true)
    expect(checkpoints[3]).toBe(SOLVED_FACELETS)
    expect(reports).toContain('second-block')
  })

  it('solves LSE with only M/U while restoring the exact solved state', () => {
    const start = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm('M'))
    const solution = solveRoux(start)
    const lse = solution.stages.find((stage) => stage.id === 'lse')!
    expect(lse.moves.length).toBeGreaterThan(0)
    expect(lse.moves.every((move) => move.face === 'M' || move.face === 'U')).toBe(true)
    expect(measureSolution(lse.moves)).toEqual({ faceTurns: 2, turns: 1, rotations: 0 })
    expect(applyAlgorithm(start, solution.moves)).toBe(SOLVED_FACELETS)
  })
})
