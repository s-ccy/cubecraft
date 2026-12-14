import { describe, expect, it } from 'vitest'
import { SOLVED_FACELETS } from '../../src/core/cube/facelets'
import { applyAlgorithm, formatAlgorithm, invertAlgorithm, parseAlgorithm } from '../../src/core/cube/moves'
import { createTechniqueDemos } from '../../src/data/techniqueDemos'
import { TECHNIQUES } from '../../src/data/techniques'

describe('technique library', () => {
  it.each(TECHNIQUES.map((t) => [t.id, t.algorithm] as const))('%s parses and inverts back to solved', (_id, algorithm) => {
    const moves = parseAlgorithm(algorithm)
    expect(moves.length).toBeGreaterThan(0)
    const scrambled = applyAlgorithm(SOLVED_FACELETS, moves)
    expect(scrambled).not.toBe(SOLVED_FACELETS)
    expect(applyAlgorithm(scrambled, invertAlgorithm(moves))).toBe(SOLVED_FACELETS)
  })

  it('sexy move repeated six times returns to solved', () => {
    const sexy = parseAlgorithm(TECHNIQUES.find((t) => t.id === 'sexy')!.algorithm)
    let state = SOLVED_FACELETS
    for (let i = 0; i < 6; i++) state = applyAlgorithm(state, sexy)
    expect(state).toBe(SOLVED_FACELETS)
  })

  it.each(TECHNIQUES.map((technique) => [technique.id, technique.algorithm] as const))(
    '%s demos solve from their generated unsolved states',
    (_id, algorithm) => {
      const demos = createTechniqueDemos(algorithm)
      expect(demos.map((demo) => demo.id)).toEqual(['standard', 'inverse', 'mirrored', 'upsideDown'])
      for (const demo of demos) {
        expect(demo.startState).not.toBe(SOLVED_FACELETS)
        expect(applyAlgorithm(demo.startState, demo.moves)).toBe(SOLVED_FACELETS)
      }
    },
  )

  it('creates inverse, mirrored, and upside-down move sequences', () => {
    const demos = createTechniqueDemos('R U F')
    expect(formatAlgorithm(demos[1].moves)).toBe("F' U' R'")
    expect(formatAlgorithm(demos[2].moves)).toBe("L' U' F'")
    expect(formatAlgorithm(demos[3].moves)).toBe('L D F')
  })
})
