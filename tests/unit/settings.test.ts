import { describe, expect, it } from 'vitest'
import {
  assignFacePattern,
  DEFAULT_CUBE_APPEARANCE,
  FACE_NUMBERS,
  FACE_PATTERNS,
} from '../../src/app/settingsStore'
import { FACES } from '../../src/core/cube/facelets'
import { FACE_COLOR_HEX } from '../../src/shared/faceColors'

describe('cube appearance settings', () => {
  it('keeps the existing face colours as the default display mode', () => {
    expect(DEFAULT_CUBE_APPEARANCE.mode).toBe('colors')
    expect(DEFAULT_CUBE_APPEARANCE.faceColors).toEqual(FACE_COLOR_HEX)
  })

  it('starts with one unique pattern assigned to every face', () => {
    const assigned = FACES.map((face) => DEFAULT_CUBE_APPEARANCE.facePatterns[face])
    expect(new Set(assigned).size).toBe(FACES.length)
    expect(assigned.every((pattern) => FACE_PATTERNS.includes(pattern))).toBe(true)
  })

  it('swaps an already-used pattern to keep every face pattern distinct', () => {
    const updated = assignFacePattern(DEFAULT_CUBE_APPEARANCE.facePatterns, 'U', 'dots')
    expect(updated.U).toBe('dots')
    expect(updated.R).toBe('stripes')
    expect(new Set(FACES.map((face) => updated[face])).size).toBe(FACES.length)
  })

  it('uses stable numbers and directional labels for each face', () => {
    expect(FACES.map((face) => FACE_NUMBERS[face])).toEqual([1, 2, 3, 4, 5, 6])
    expect(FACES.map((face) => DEFAULT_CUBE_APPEARANCE.faceLabels[face])).toEqual([
      'Top',
      'Right',
      'Front',
      'Bottom',
      'Left',
      'Back',
    ])
  })
})
