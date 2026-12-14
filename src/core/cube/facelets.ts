export const FACES = ['U', 'R', 'F', 'D', 'L', 'B'] as const
export type FaceLetter = (typeof FACES)[number]
export type Vec3 = readonly [number, number, number]

export const SOLVED_FACELETS =
  'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'

export const FACELET_COUNT = 54

// Sticker geometry: for each face, the outward normal, the direction of
// increasing column, and the direction of decreasing row (up on the face).
interface FaceGeometry {
  normal: Vec3
  right: Vec3
  up: Vec3
}

export const FACE_GEOMETRY: Record<FaceLetter, FaceGeometry> = {
  U: { normal: [0, 1, 0], right: [1, 0, 0], up: [0, 0, -1] },
  R: { normal: [1, 0, 0], right: [0, 0, -1], up: [0, 1, 0] },
  F: { normal: [0, 0, 1], right: [1, 0, 0], up: [0, 1, 0] },
  D: { normal: [0, -1, 0], right: [1, 0, 0], up: [0, 0, 1] },
  L: { normal: [-1, 0, 0], right: [0, 0, 1], up: [0, 1, 0] },
  B: { normal: [0, 0, -1], right: [-1, 0, 0], up: [0, 1, 0] },
}

/** Sticker position (cubie centre + normal offset) for a face, row and column (0-based). */
export function stickerPosition(face: FaceLetter, row: number, col: number): Vec3 {
  const g = FACE_GEOMETRY[face]
  // Column 0 is the left-most in the face's viewing direction, so the offset is (col - 1).
  const c = col - 1
  const r = 1 - row
  return [
    g.normal[0] + c * g.right[0] + r * g.up[0],
    g.normal[1] + c * g.right[1] + r * g.up[1],
    g.normal[2] + c * g.right[2] + r * g.up[2],
  ]
}

export function facelet(faceIndex: number, row: number, col: number): number {
  return faceIndex * 9 + row * 3 + col
}

export function faceOfFacelet(index: number): FaceLetter {
  return FACES[Math.floor(index / 9)]
}
