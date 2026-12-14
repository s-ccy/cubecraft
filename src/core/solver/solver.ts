import Cube from 'cubejs'
import { SOLVED_FACELETS } from '../cube/facelets'
import { applyAlgorithm, parseAlgorithm, type Move } from '../cube/moves'
import { validateFacelets, type ValidationIssue } from '../validation/validate'

export type SolveResult =
  | { ok: true; moves: Move[]; normalized: string }
  | { ok: false; issues: ValidationIssue[] }

let solverReady = false

/** cubejs builds its lookup tables once (about 3 seconds); later calls are no-ops. */
export function ensureSolverReady(): void {
  if (!solverReady) {
    Cube.initSolver()
    solverReady = true
  }
}

/**
 * Validates a facelet string, solves it with cubejs (two-phase, not move-optimal),
 * and checks the answer with the local move engine before returning it.
 */
export function solveFacelets(input: string): SolveResult {
  const validation = validateFacelets(input)
  if (!validation.valid || !validation.normalized) {
    return { ok: false, issues: validation.issues }
  }
  const normalized = validation.normalized
  if (normalized === SOLVED_FACELETS) {
    return { ok: true, moves: [], normalized }
  }

  ensureSolverReady()
  const solution = Cube.fromString(normalized).solve()
  const moves = parseAlgorithm(solution)
  if (applyAlgorithm(normalized, moves) !== SOLVED_FACELETS) {
    throw new Error('Solver returned a solution that does not solve the cube')
  }
  return { ok: true, moves, normalized }
}
