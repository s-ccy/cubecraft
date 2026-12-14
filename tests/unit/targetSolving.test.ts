import { describe, expect, it } from 'vitest'
import { FACES, SOLVED_FACELETS } from '../../src/core/cube/facelets'
import { applyAlgorithm, applyMove, parseAlgorithm, type Move } from '../../src/core/cube/moves'
import { solveWithMethod } from '../../src/core/solver/compareMethods'
import { matchesTarget, validateTargetFacelets } from '../../src/core/solver/targetState'
import type { SolverMethod } from '../../src/core/solver/methodTypes'

const turns: Move[] = FACES.flatMap((face) => ([1, 2, 3] as const).map((amount) => ({ face, amount })))
const state = (algorithm: string) => applyAlgorithm(SOLVED_FACELETS, parseAlgorithm(algorithm))

function shortest(start: string, target: string, maxDepth: number): number | undefined {
  let frontier = [start]
  const seen = new Set(frontier)
  for (let depth = 0; depth <= maxDepth; depth++) {
    if (frontier.some((cube) => matchesTarget(cube, target))) return depth
    const next: string[] = []
    for (const cube of frontier) for (const move of turns) {
      const result = applyMove(cube, move)
      if (!seen.has(result)) { seen.add(result); next.push(result) }
    }
    frontier = next
  }
  return undefined
}

describe('target solving', () => {
  it('all methods reach a non-perfect target and report reconstructed stages honestly', () => {
    const start = state('R')
    const target = state('U')
    for (const method of ['two-phase', 'optimal', 'beginner', 'cfop', 'roux'] as SolverMethod[]) {
      const result = solveWithMethod(start, method, undefined, target)
      expect(result.ok, method).toBe(true)
      if (!result.ok) throw new Error('target rejected')
      expect(applyAlgorithm(result.normalized, result.solution.moves), method).toBe(target)
      expect(result.target).toBe(target)
      expect(result.goalMode).toBe(method === 'optimal' ? 'standard' : 'constructed')
      if (method !== 'optimal') expect(result.solution.stages.at(-1)?.id).toBe('target')
      if (method === 'optimal') expect(result.solution.moves.length).toBe(2)
    }
  }, 300_000)

  it('returns zero moves for an already matched mask', () => {
    const start = state('R U')
    for (const target of [start, '?'.repeat(54), '?' + start.slice(1)]) {
      for (const method of ['two-phase', 'optimal', 'beginner', 'cfop', 'roux'] as SolverMethod[]) {
        const result = solveWithMethod(start, method, undefined, target)
        expect(result.ok && result.solution.moves).toEqual([])
      }
    }
  })

  it('reconstructs valid partial targets for all staged methods', () => {
    const start = state('R')
    const goal = state('U')
    const target = [...goal].map((c, i) => i % 4 === 0 ? '?' : c).join('')
    for (const method of ['two-phase', 'beginner', 'cfop', 'roux'] as SolverMethod[]) {
      const result = solveWithMethod(start, method, undefined, target)
      expect(result.ok, method).toBe(true)
      if (!result.ok) throw new Error('target rejected')
      expect(matchesTarget(applyAlgorithm(start, result.solution.moves), target)).toBe(true)
      expect(result.goalMode).toBe('constructed')
      expect(result.solution.stages.at(-1)?.id).toBe('target')
    }
  }, 300_000)

  it('finds shortest paths between noncommuting fully specified states', () => {
    const start = state('R U')
    const goal = state('F')
    const expected = shortest(start, goal, 3)
    expect(expected).toBe(3)
    const result = solveWithMethod(start, 'optimal', undefined, goal)
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('target rejected')
    expect(result.solution.moves).toHaveLength(expected!)
    expect(applyAlgorithm(start, result.solution.moves)).toBe(goal)
  }, 300_000)

  it('finds shortest paths to partial goals against independent breadth-first search', () => {
    const start = state('R U')
    const goal = state('F')
    for (const indices of [[0], [0, 5, 9, 20, 33, 50]]) {
      const target = [...goal].map((c, i) => indices.includes(i) ? '?' : c).join('')
      const expected = shortest(start, target, 3)
      expect(expected).toBeDefined()
      const result = solveWithMethod(start, 'optimal', undefined, target)
      expect(result.ok).toBe(true)
      if (!result.ok) throw new Error('target rejected')
      expect(result.solution.moves.length).toBe(expected)
      expect(matchesTarget(applyAlgorithm(start, result.solution.moves), target)).toBe(true)
    }
  }, 300_000)

  it('optimizes over all completions rather than only the preferred completion', () => {
    const target = 'UUUUUU???URR?RR?RR?F?FFFFFF???DDDDDDLL?LL?LL?BBBBBBBBB'
    const validation = validateTargetFacelets(SOLVED_FACELETS, target)
    expect(validation.valid).toBe(true)
    expect(shortest(SOLVED_FACELETS, validation.completion!, 1)).toBeUndefined()
    expect(shortest(SOLVED_FACELETS, target, 1)).toBe(1)
    const result = solveWithMethod(SOLVED_FACELETS, 'optimal', undefined, target)
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('target rejected')
    expect(result.solution.moves).toHaveLength(1)
    expect(matchesTarget(applyAlgorithm(SOLVED_FACELETS, result.solution.moves), target)).toBe(true)
  }, 300_000)

  it('validates targets and preserves nonstandard start-centre colour mappings', () => {
    const recolor = (cube: string) => cube.replace(/[URFDLB]/g, (c) => 'RFLDBU'['URFDLB'.indexOf(c)])
    const start = recolor(state('R'))
    const target = recolor(state('U'))
    const result = solveWithMethod(start, 'two-phase', undefined, target)
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('target rejected')
    expect(applyAlgorithm(result.normalized, result.solution.moves)).toBe(state('U'))
    const bad = target.slice(0, 4) + start[13] + target.slice(5)
    expect(validateTargetFacelets(start, bad).valid).toBe(false)
    expect(solveWithMethod(start, 'optimal', undefined, bad).ok).toBe(false)
  }, 300_000)
})
