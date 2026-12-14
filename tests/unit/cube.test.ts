import Cube from 'cubejs'
import { describe, expect, it } from 'vitest'
import { SOLVED_FACELETS, FACES } from '../../src/core/cube/facelets'
import {
  applyAlgorithm,
  formatAlgorithm,
  invertAlgorithm,
  parseAlgorithm,
  AlgorithmParseError,
} from '../../src/core/cube/moves'

const MOVES = FACES.flatMap((f) => [f, `${f}'`, `${f}2`])

function randomAlgorithm(length: number, seed: number): string {
  let s = seed
  const next = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff
    return s
  }
  const out: string[] = []
  while (out.length < length) {
    const m = MOVES[next() % MOVES.length]
    if (out.length && out[out.length - 1][0] === m[0]) continue
    out.push(m)
  }
  return out.join(' ')
}

describe('cube engine', () => {
  it('matches cubejs for random algorithms', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const alg = randomAlgorithm(30, seed)
      const expected = Cube.fromString(SOLVED_FACELETS).move(alg).asString()
      const actual = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm(alg))
      expect(actual).toBe(expected)
    }
  })

  it('an algorithm followed by its inverse restores the solved state', () => {
    const moves = parseAlgorithm(randomAlgorithm(40, 99))
    const state = applyAlgorithm(SOLVED_FACELETS, [...moves, ...invertAlgorithm(moves)])
    expect(state).toBe(SOLVED_FACELETS)
  })

  it('six sexy moves return to the start', () => {
    const state = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm(Array(6).fill("R U R' U'").join(' ')))
    expect(state).toBe(SOLVED_FACELETS)
  })

  it('parses and formats algorithms', () => {
    const moves = parseAlgorithm("R U2 R' U'")
    expect(formatAlgorithm(moves)).toBe("R U2 R' U'")
  })

  it('rejects invalid tokens with their position', () => {
    expect(() => parseAlgorithm('R X U')).toThrow(AlgorithmParseError)
    try {
      parseAlgorithm('R U3')
    } catch (e) {
      expect((e as AlgorithmParseError).position).toBe(1)
    }
  })
})
