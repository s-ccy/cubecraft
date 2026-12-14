import { SOLVED_FACELETS } from '../cube/facelets'
import { applyAlgorithm, invertAlgorithm } from '../cube/moves'
import { validateFacelets, type ValidationIssue } from '../validation/validate'
import { solveFacelets } from './solver'
import { solveOptimal } from './optimalSolver'
import { solveBeginner, solveCfop } from './humanSolvers'
import { solveRoux } from './rouxSolver'
import type { MethodSolution, ReportProgress, SolverMethod } from './methodTypes'
import { matchesTarget, validateTargetFacelets } from './targetState'

export type ComparisonResult =
  | { ok: true; normalized: string; solution: MethodSolution; target?: string; goalMode?: 'standard' | 'constructed' }
  | { ok: false; issues: ValidationIssue[] }

export function solveWithMethod(input: string, method: SolverMethod, reportProgress?: ReportProgress, target?: string): ComparisonResult {
  const validation = validateFacelets(input)
  if (!validation.valid || !validation.normalized) return { ok: false, issues: validation.issues }
  const normalized = validation.normalized
  if (!(['two-phase', 'optimal', 'beginner', 'cfop', 'roux'] as readonly string[]).includes(method)) {
    throw new Error(`Unsupported solver method: ${method}`)
  }
  const targetValidation = target === undefined ? undefined : validateTargetFacelets(input, target)
  if (targetValidation && !targetValidation.valid) return { ok: false, issues: targetValidation.issues }
  const normalizedTarget = targetValidation?.normalized
  if (normalizedTarget && matchesTarget(normalized, normalizedTarget)) {
    return { ok: true, normalized, target: normalizedTarget, goalMode: 'standard', solution: { moves: [], stages: [] } }
  }
  let solution: MethodSolution
  switch (method) {
    case 'two-phase': {
      const result = solveFacelets(normalized)
      if (!result.ok) return result
      solution = { moves: result.moves, stages: [] }
      break
    }
    case 'optimal':
      solution = solveOptimal(normalized, reportProgress, normalizedTarget)
      break
    case 'beginner':
      solution = solveBeginner(normalized, reportProgress)
      break
    case 'cfop':
      solution = solveCfop(normalized, reportProgress)
      break
    case 'roux':
      solution = solveRoux(normalized, reportProgress)
      break
    default:
      throw new Error(`Unsupported solver method: ${method}`)
  }
  if (normalizedTarget && method !== 'optimal') {
    const completion = targetValidation?.completion
    if (!completion) throw new Error('Target validation did not provide a completion')
    const reconstruction = solveFacelets(completion)
    if (!reconstruction.ok) throw new Error('Target completion is not a valid cube')
    const moves = invertAlgorithm(reconstruction.moves)
    solution = {
      moves: [...solution.moves, ...moves],
      stages: [...solution.stages, { id: 'target', moves }],
    }
  }
  if (!matchesTarget(applyAlgorithm(normalized, solution.moves), normalizedTarget ?? SOLVED_FACELETS)) {
    throw new Error(`${method} returned a sequence that does not solve the cube`)
  }
  if (normalizedTarget) {
    return { ok: true, normalized, solution, target: normalizedTarget, goalMode: method === 'optimal' ? 'standard' : 'constructed' }
  }
  return { ok: true, normalized, solution }
}
