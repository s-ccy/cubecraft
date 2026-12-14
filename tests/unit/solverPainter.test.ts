import { describe, expect, it } from 'vitest'
import { SOLVED_FACELETS } from '../../src/core/cube/facelets'
import { paintFacelet } from '../../src/features/solver/paintFacelet'

describe('solver facelet painter', () => {
  it('allows painting the centre facelet', () => {
    const updated = paintFacelet(SOLVED_FACELETS, 4, 'R')
    expect(updated[4]).toBe('R')
    expect(updated.slice(0, 4) + updated.slice(5)).toBe(
      SOLVED_FACELETS.slice(0, 4) + SOLVED_FACELETS.slice(5),
    )
  })

  it('rejects indices outside the cube state', () => {
    expect(() => paintFacelet(SOLVED_FACELETS, SOLVED_FACELETS.length, 'U')).toThrow(RangeError)
  })
})
