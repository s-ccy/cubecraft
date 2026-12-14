import Cube from 'cubejs'
import { beforeAll, describe, expect, it } from 'vitest'
import { SOLVED_FACELETS } from '../../src/core/cube/facelets'
import { applyAlgorithm, parseAlgorithm } from '../../src/core/cube/moves'
import { ensureSolverReady, solveFacelets } from '../../src/core/solver/solver'
import { validateFacelets } from '../../src/core/validation/validate'

describe('solveFacelets', () => {
  beforeAll(() => {
    ensureSolverReady()
  }, 30_000)

  it('returns no moves for the solved cube', () => {
    const result = solveFacelets(SOLVED_FACELETS)
    expect(result).toEqual({ ok: true, moves: [], normalized: SOLVED_FACELETS })
  })

  it('solves random scrambles and the returned moves really solve them', () => {
    for (let i = 0; i < 5; i++) {
      const scrambled = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm(Cube.scramble()))
      const result = solveFacelets(scrambled)
      expect(result.ok, scrambled).toBe(true)
      if (result.ok) {
        expect(applyAlgorithm(scrambled, result.moves)).toBe(SOLVED_FACELETS)
      }
    }
  })

  it('reports validation issues instead of solving an invalid cube', () => {
    const corrupted = 'U' + SOLVED_FACELETS.slice(1, 53) + 'X'
    const result = solveFacelets(corrupted)
    expect(result.ok).toBe(false)
    expect(validateFacelets(corrupted).valid).toBe(false)
  })
})
