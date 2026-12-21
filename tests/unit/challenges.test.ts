// @vitest-environment jsdom

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { SOLVED_FACELETS } from '../../src/core/cube/facelets'
import { applyAlgorithm, invertAlgorithm, parseAlgorithm } from '../../src/core/cube/moves'
import { parseChallengeData, type Challenge } from '../../src/features/challenges/catalog'
import { loadChallenges } from '../../src/features/challenges/catalogClient'
import { encodeCubeCode } from '../../src/core/cube/code'
import { readCustomChallenges, writeCustomChallenges } from '../../src/features/challenges/customChallenges'
import { clearRecord, readRecord, saveCompletion } from '../../src/features/challenges/records'

describe('challenge catalogue', () => {
  let challenges: Challenge[]
  beforeAll(() => { challenges = loadChallenges() })

  it('creates at least 100 stable, distinct, unsolved states with verified PAR solutions in difficulty order', () => {
    expect(challenges.length).toBeGreaterThanOrEqual(100)
    expect(loadChallenges()).toEqual(challenges)
    expect(new Set(challenges.map((challenge) => challenge.facelets)).size).toBe(challenges.length)
    expect(new Set(challenges.map((challenge) => challenge.id)).size).toBe(challenges.length)
    for (const [index, challenge] of challenges.entries()) {
      expect(challenge.facelets).not.toBe(SOLVED_FACELETS)
      expect(challenge.number).toBe(index + 1)
      expect(challenge.solution.length).toBeGreaterThan(0)
      expect(applyAlgorithm(challenge.facelets, challenge.solution)).toBe(SOLVED_FACELETS)
      if (index) expect(challenge.solution.length).toBeGreaterThanOrEqual(challenges[index - 1].solution.length)
    }
  })

  it('rejects authored data with illegal states or incorrect PAR solutions', () => {
    const data = { id: 109, code: encodeCubeCode(applyAlgorithm(SOLVED_FACELETS, parseAlgorithm('R'))), solution: "R'" }
    expect(parseChallengeData(data).solution).toEqual(parseAlgorithm("R'"))
    expect(() => parseChallengeData({ ...data, solution: 'U' })).toThrow('Invalid PAR')
    expect(() => parseChallengeData({ ...data, code: encodeCubeCode(SOLVED_FACELETS) })).toThrow('Invalid starting state')
  })
})

describe('custom challenge persistence', () => {
  const first: Challenge = {
    id: 'custom-first', number: 1, custom: true,
    facelets: applyAlgorithm(SOLVED_FACELETS, parseAlgorithm('R')), solution: parseAlgorithm("R'"),
  }
  const second: Challenge = {
    id: 'custom-second', number: 2, custom: true,
    facelets: applyAlgorithm(SOLVED_FACELETS, parseAlgorithm('U')), solution: parseAlgorithm("U'"),
  }
  beforeEach(() => localStorage.clear())

  it('restores saved states, PAR and user order without solving again, keeping records attached to stable IDs', () => {
    writeCustomChallenges([first, second])
    saveCompletion(first, 123, first.solution)
    writeCustomChallenges([second, first])
    const restored = readCustomChallenges()
    expect(restored.map((challenge) => challenge.id)).toEqual([second.id, first.id])
    expect(restored[1]).toEqual({ ...first, number: 2 })
    expect(readRecord(restored[1]).bestTimeMs).toBe(123)
    writeCustomChallenges([first])
    expect(readCustomChallenges()).toEqual([first])
  })

  it('does not silently replace malformed storage or duplicate IDs', () => {
    localStorage.setItem('cubecraft-custom-challenges-v1', '{')
    expect(() => readCustomChallenges()).toThrow()
    expect(localStorage.getItem('cubecraft-custom-challenges-v1')).toBe('{')
    expect(() => writeCustomChallenges([first, first])).toThrow('Duplicate custom challenge IDs')
  })

  it('preserves reassigned centre identities when sharing, restoring and recording custom challenges', () => {
    const facelets = first.facelets.replace(/[UR]/g, (face) => face === 'U' ? 'R' : 'U')
    const reassigned = parseChallengeData({
      id: 'custom-reassigned', code: encodeCubeCode(facelets), solution: "R'",
    }, true)
    writeCustomChallenges([reassigned])
    const [restored] = readCustomChallenges()
    expect(restored.facelets).toBe(facelets)
    saveCompletion(restored, 500, restored.solution)
    expect(readRecord(restored)).toEqual({ bestTimeMs: 500, bestMoves: parseAlgorithm("R'") })
  })
})

describe('challenge records', () => {
  const solution = parseAlgorithm("R'")
  const challenge: Challenge = {
    id: 1, number: 1, facelets: applyAlgorithm(SOLVED_FACELETS, invertAlgorithm(solution)), solution,
  }
  const longer = parseAlgorithm("U U' R'")

  beforeEach(() => localStorage.clear())

  it('persists time and shortest actual solution independently, retaining the earlier solution on ties', () => {
    saveCompletion(challenge, 1000, solution)
    saveCompletion(challenge, 500, longer)
    expect(readRecord(challenge)).toEqual({ bestTimeMs: 500, bestMoves: solution })
    clearRecord(challenge)
    saveCompletion(challenge, 500, longer)
    saveCompletion(challenge, 1000, solution)
    expect(readRecord(challenge)).toEqual({ bestTimeMs: 500, bestMoves: solution })
    saveCompletion(challenge, 2000, solution)
    expect(readRecord(challenge)).toEqual({ bestTimeMs: 500, bestMoves: solution })
  })

  it('clears only the selected challenge and rejects invalid stored solutions', () => {
    const other = { ...challenge, id: 2 }
    saveCompletion(challenge, 1000, solution)
    saveCompletion(other, 2000, solution)
    clearRecord(challenge)
    expect(readRecord(challenge)).toEqual({})
    expect(readRecord(other).bestTimeMs).toBe(2000)
    localStorage.setItem('cubecraft-challenge-v1-1', JSON.stringify({ bestMoves: parseAlgorithm('F') }))
    expect(() => readRecord(challenge)).toThrow('Invalid challenge solution')
    expect(() => saveCompletion(challenge, 1, parseAlgorithm('F'))).toThrow('Invalid challenge completion')
  })

  it('surfaces storage failures rather than reporting a saved result', () => {
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage full') })
    try {
      expect(() => saveCompletion(challenge, 100, solution)).toThrow('Storage full')
    } finally {
      write.mockRestore()
    }
  })
})
