import { describe, expect, it } from 'vitest'
import { decodeCubeCode, encodeCubeCode } from '../../src/core/cube/code'
import { SOLVED_FACELETS } from '../../src/core/cube/facelets'
import { applyAlgorithm, parseAlgorithm } from '../../src/core/cube/moves'

describe('cube state codes', () => {
  it('losslessly round-trips solved, scrambled and reassigned-centre states as alphanumeric codes', () => {
    const scrambled = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm("R U2 F' L"))
    const reassigned = scrambled.replace(/[UR]/g, (face) => face === 'U' ? 'R' : 'U')
    for (const facelets of [SOLVED_FACELETS, scrambled, reassigned]) {
      const code = encodeCubeCode(facelets)
      expect(code).toMatch(/^[a-zA-Z0-9]+$/)
      const result = decodeCubeCode(`  ${code.toLowerCase()}  `)
      expect(result.ok).toBe(true)
      if (result.ok) expect(result.facelets).toBe(facelets)
    }
    const result = decodeCubeCode(encodeCubeCode(reassigned))
    if (result.ok) expect(result.normalized).toBe(scrambled)
  })

  it('represents invalid or incomplete painted states, but does not permit importing them', () => {
    const impossible = [...SOLVED_FACELETS]
    ;[impossible[7], impossible[19]] = [impossible[19], impossible[7]]
    const mirrored = [...SOLVED_FACELETS]
    ;[mirrored[9], mirrored[20]] = [mirrored[20], mirrored[9]]
    for (const facelets of ['R' + SOLVED_FACELETS.slice(1), '?' + SOLVED_FACELETS.slice(1), impossible.join(''), mirrored.join('')]) {
      const code = encodeCubeCode(facelets)
      expect(code).toMatch(/^[a-zA-Z0-9]+$/)
      expect(decodeCubeCode(code)).toEqual({ ok: false, reason: 'state' })
    }
    expect(encodeCubeCode('?' + SOLVED_FACELETS.slice(1))[3]).toBe('X')
  })

  it.each(['', 'CC2' + SOLVED_FACELETS, 'CC1' + SOLVED_FACELETS.slice(1), 'CC1?' + SOLVED_FACELETS.slice(1)])(
    'rejects malformed or unknown-version codes: %s', (code) => {
      expect(decodeCubeCode(code)).toEqual({ ok: false, reason: 'format' })
    },
  )
})
