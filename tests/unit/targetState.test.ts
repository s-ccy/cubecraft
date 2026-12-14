import { describe, expect, it } from 'vitest'
import { SOLVED_FACELETS } from '../../src/core/cube/facelets'
import { applyAlgorithm, parseAlgorithm } from '../../src/core/cube/moves'
import { validateFacelets } from '../../src/core/validation/validate'
import { matchesTarget, validateTargetFacelets } from '../../src/core/solver/targetState'

function replace(state: string, changes: Record<number, string>): string {
  return [...state].map((c, i) => changes[i] ?? c).join('')
}

describe('target facelet validation', () => {
  it('retains the start centre colour scheme for target and completion', () => {
    const recolor = (state: string) => state.replace(/[URFDLB]/g, (c) => 'RFLDBU'['URFDLB'.indexOf(c)])
    const start = recolor(applyAlgorithm(SOLVED_FACELETS, parseAlgorithm('R U')))
    const goal = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm('F2'))
    const target = replace(recolor(goal), { 0: '?', 4: '?' })
    const result = validateTargetFacelets(start, target)
    expect(result.valid).toBe(true)
    expect(result.normalized).toBe(replace(goal, { 0: '?', 4: '?' }))
    expect(matchesTarget(result.completion!, result.normalized!)).toBe(true)
    expect(validateFacelets(result.completion!).valid).toBe(true)
  })

  it('prefers the starting cube when it already matches, including all wildcards', () => {
    const start = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm("R U'"))
    for (const target of ['?'.repeat(54), replace(start, { 0: '?', 4: '?', 20: '?' }), start]) {
      expect(validateTargetFacelets(start, target).completion).toBe(start)
    }
    expect(matchesTarget(start, '?'.repeat(53))).toBe(false)
  })

  it('completes partially specified reachable cubes into valid states', () => {
    const start = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm('R U'))
    for (const [algorithm, stride] of [['F R', 2], ["U L' F", 3], ['B D2', 4]] as const) {
      const goal = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm(algorithm))
      const target = [...goal].map((c, i) => i % stride === 0 ? '?' : c).join('')
      const result = validateTargetFacelets(start, target)
      expect(result.valid).toBe(true)
      expect(matchesTarget(result.completion!, target)).toBe(true)
      expect(validateFacelets(result.completion!).valid).toBe(true)
    }
  })

  it('rejects invalid starts, lengths, characters, excess colors and changed centres', () => {
    expect(validateTargetFacelets('bad', '?'.repeat(54)).issues[0].code).toBe('wrong_length')
    const mirrored = replace(SOLVED_FACELETS, { 9: 'F', 20: 'R' })
    expect(validateTargetFacelets(mirrored, '?'.repeat(54)).issues[0].code).toBe('invalid_piece')
    expect(validateTargetFacelets(SOLVED_FACELETS, '?').issues[0].code).toBe('wrong_length')
    expect(validateTargetFacelets(SOLVED_FACELETS, replace('?'.repeat(54), { 0: 'X' })).issues[0].code).toBe('invalid_character')
    expect(validateTargetFacelets(SOLVED_FACELETS, 'U'.repeat(10) + '?'.repeat(44)).issues.some((i) => i.code === 'target_color_count')).toBe(true)
    expect(validateTargetFacelets(SOLVED_FACELETS, replace('?'.repeat(54), { 4: 'R' })).issues[0].code).toBe('target_centers')
  })

  it('rejects partial targets with impossible pieces, twists, flips, or parity', () => {
    const solved = SOLVED_FACELETS
    const flipped = replace(solved, { 5: solved[10], 10: solved[5], 4: '?' })
    const twisted = replace(solved, { 8: solved[9], 9: solved[20], 20: solved[8], 4: '?' })
    const oddSwap = replace(solved, { 10: solved[19], 19: solved[10], 4: '?' })
    const duplicateEdge = replace('?'.repeat(54), { 5: 'U', 10: 'R', 7: 'U', 19: 'R' })
    for (const target of [flipped, twisted, oddSwap, duplicateEdge]) {
      expect(validateTargetFacelets(solved, target)).toEqual({
        valid: false, issues: [{ code: 'target_no_completion', facelets: [] }],
      })
    }
  })
})
