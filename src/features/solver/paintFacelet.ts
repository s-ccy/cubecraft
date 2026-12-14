import type { FaceLetter } from '../../core/cube/facelets'

export function paintFacelet(input: string, index: number, face: FaceLetter | '?'): string {
  if (!Number.isInteger(index) || index < 0 || index >= input.length) {
    throw new RangeError(`Facelet index ${index} is outside the input state`)
  }
  const chars = [...input]
  chars[index] = face
  return chars.join('')
}
