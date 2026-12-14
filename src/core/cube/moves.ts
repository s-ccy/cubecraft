import { FACE_GEOMETRY, FACES, stickerPosition, facelet, type FaceLetter, type Vec3 } from './facelets'

export interface Move {
  face: MoveFace
  /** 1 = clockwise quarter turn, 2 = half turn, 3 = counter-clockwise quarter turn */
  amount: 1 | 2 | 3
}

export type MoveFace = FaceLetter | 'M' | 'x'

export class AlgorithmParseError extends Error {
  readonly token: string
  readonly position: number

  constructor(token: string, position: number) {
    super(`Invalid move "${token}" at position ${position}`)
    this.token = token
    this.position = position
    this.name = 'AlgorithmParseError'
  }
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}

function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

/** Rotate v by -90 degrees around unit axis n (a clockwise quarter turn seen from n). */
function clockwise(n: Vec3, v: Vec3): Vec3 {
  const c = cross(n, v)
  const along = dot(n, v)
  return [
    -c[0] + n[0] * along,
    -c[1] + n[1] * along,
    -c[2] + n[2] * along,
  ]
}

const sameVec = (a: Vec3, b: Vec3) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2]

interface Sticker {
  index: number
  pos: Vec3
  normal: Vec3
}

function allStickers(): Sticker[] {
  const out: Sticker[] = []
  FACES.forEach((face, faceIndex) => {
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        out.push({
          index: facelet(faceIndex, row, col),
          pos: stickerPosition(face, row, col),
          normal: FACE_GEOMETRY[face].normal,
        })
      }
    }
  })
  return out
}

/**
 * Permutation for a clockwise quarter turn of `face`.
 * `perm[j]` is the source facelet index whose colour ends up at facelet j.
 */
function quarterTurnPermutation(face: MoveFace): number[] {
  const axis = face === 'M' ? FACE_GEOMETRY.L.normal : face === 'x' ? FACE_GEOMETRY.R.normal : FACE_GEOMETRY[face].normal
  const perm = Array.from({ length: 54 }, (_, i) => i)
  const stickers = allStickers()
  const layer = stickers.filter((s) => {
    if (face === 'x') return true
    if (face === 'M') return dot(s.pos, axis) === 0
    return dot(s.pos, axis) === 1
  })
  for (const s of layer) {
    const newPos = clockwise(axis, s.pos)
    const newNormal = clockwise(axis, s.normal)
    const dest = stickers.find((t) => sameVec(t.pos, newPos) && sameVec(t.normal, newNormal))
    if (!dest) throw new Error(`No destination sticker for ${face} turn`)
    perm[dest.index] = s.index
  }
  return perm
}

const quarterTables = new Map<MoveFace, number[]>()

function quarterTable(face: MoveFace): number[] {
  let table = quarterTables.get(face)
  if (!table) {
    table = quarterTurnPermutation(face)
    quarterTables.set(face, table)
  }
  return table
}

/** Compose permutation `perm` with itself `times` times. */
function composePerm(perm: number[], times: number): number[] {
  let result = Array.from({ length: 54 }, (_, i) => i)
  for (let t = 0; t < times; t++) {
    result = result.map((src) => perm[src])
  }
  return result
}

const moveTables = new Map<string, number[]>()

export function movePermutation(move: Move): number[] {
  const key = `${move.face}${move.amount}`
  let table = moveTables.get(key)
  if (!table) {
    table = composePerm(quarterTable(move.face), move.amount)
    moveTables.set(key, table)
  }
  return table
}

/** Apply one move to a 54-character facelet string. Returns a new string. */
export function applyMove(facelets: string, move: Move): string {
  const perm = movePermutation(move)
  let out = ''
  for (let j = 0; j < 54; j++) out += facelets[perm[j]]
  return out
}

const TOKEN = /^([URFDLBMx])('|2)?$/

/** Parse a face-turn algorithm such as "R U R' U'". Whitespace separated. */
export function parseAlgorithm(text: string): Move[] {
  const tokens = text.trim().split(/\s+/).filter(Boolean)
  let position = 0
  const moves: Move[] = []
  for (const token of tokens) {
    const match = TOKEN.exec(token)
    if (!match) throw new AlgorithmParseError(token, position)
    const amount = match[2] === '2' ? 2 : match[2] === "'" ? 3 : 1
    moves.push({ face: match[1] as MoveFace, amount })
    position++
  }
  return moves
}

export function formatMove(move: Move): string {
  return move.amount === 1 ? move.face : move.amount === 2 ? `${move.face}2` : `${move.face}'`
}

export function formatAlgorithm(moves: Move[]): string {
  return moves.map(formatMove).join(' ')
}

export function invertAlgorithm(moves: Move[]): Move[] {
  return moves
    .slice()
    .reverse()
    .map((m) => ({ face: m.face, amount: m.amount === 2 ? 2 : m.amount === 1 ? 3 : 1 }) as Move)
}

export function applyAlgorithm(facelets: string, moves: Move[]): string {
  return moves.reduce((state, move) => applyMove(state, move), facelets)
}
