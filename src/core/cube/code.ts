import { validateTargetFacelets } from '../solver/targetState'

const STATE = /^[URFDLB?]{54}$/
const CODE = /^CC1[URFDLBX]{54}$/

/** CC1 followed by 54 URFDLB facelets; X preserves an unknown painted sticker. */
export function encodeCubeCode(facelets: string): string {
  if (!STATE.test(facelets)) throw new Error('Cannot encode an unsupported cube state')
  return `CC1${facelets.replace(/\?/g, 'X')}`
}

export type CubeCodeResult =
  | { ok: true; facelets: string; normalized: string }
  | { ok: false; reason: 'format' | 'state' }

export function decodeCubeCode(input: string): CubeCodeResult {
  const code = input.trim().toUpperCase()
  if (!CODE.test(code)) return { ok: false, reason: 'format' }
  const facelets = code.slice(3).replace(/X/g, '?')
  // Exact target validation also rejects mirrored corners, unlike colour-set checks alone.
  const validation = validateTargetFacelets(facelets, facelets)
  if (!validation.valid || !validation.normalized) return { ok: false, reason: 'state' }
  return { ok: true, facelets, normalized: validation.normalized }
}
