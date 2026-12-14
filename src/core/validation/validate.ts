import { FACE_GEOMETRY, FACES, FACELET_COUNT, facelet, stickerPosition, type FaceLetter, type Vec3 } from '../cube/facelets'

export type ValidationIssueCode =
  | 'wrong_length'
  | 'invalid_character'
  | 'color_count'
  | 'centers_not_distinct'
  | 'invalid_piece'
  | 'duplicate_piece'
  | 'edge_orientation'
  | 'corner_orientation'
  | 'permutation_parity'
  | 'target_color_count'
  | 'target_centers'
  | 'target_no_completion'

export interface ValidationIssue {
  code: ValidationIssueCode
  /** Values the UI can interpolate, e.g. the offending colour or count. */
  params?: Record<string, string | number>
  /** Facelet indices (0-53) to highlight. */
  facelets: number[]
}

export interface ValidationResult {
  valid: boolean
  issues: ValidationIssue[]
  /** Facelets with centre colours renamed to standard face letters. Only set when valid. */
  normalized?: string
}

interface StickerRef {
  index: number
  color: FaceLetter
  normal: Vec3
}

interface Cubie {
  pos: Vec3
  stickers: StickerRef[]
}

const isCorner = (pos: Vec3) => pos.every((c) => c !== 0)
const isEdge = (pos: Vec3) => pos.filter((c) => c !== 0).length === 2
const keyOf = (pos: Vec3) => pos.join(',')
const setOf = (cubie: Cubie) => cubie.stickers.map((s) => s.color).sort().join('')

/** Group the 54 facelets by the cubie they sit on. Centres are excluded. */
function groupCubies(colors: readonly string[]): Cubie[] {
  const byKey = new Map<string, Cubie>()
  FACES.forEach((face, faceIndex) => {
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const pos = stickerPosition(face, row, col)
        if (!isCorner(pos) && !isEdge(pos)) continue
        const key = keyOf(pos)
        let cubie = byKey.get(key)
        if (!cubie) {
          cubie = { pos, stickers: [] }
          byKey.set(key, cubie)
        }
        cubie.stickers.push({
          index: facelet(faceIndex, row, col),
          color: colors[facelet(faceIndex, row, col)] as FaceLetter,
          normal: FACE_GEOMETRY[face].normal,
        })
      }
    }
  })
  return [...byKey.values()]
}

/** Kociemba-style edge flip: 0 when the piece's preferred colour is on its location's reference axis. */
function edgeFlip(cubie: Cubie): number {
  const colors = cubie.stickers.map((s) => s.color)
  const preferred = colors.find((c) => c === 'U' || c === 'D') ?? colors.find((c) => c === 'F' || c === 'B')
  const refAxis = cubie.pos[1] !== 0 ? 1 : 2
  const ref = cubie.stickers.find((s) => s.normal[refAxis] !== 0)!
  return ref.color === preferred ? 0 : 1
}

/** Corner twist: position of the U/D-coloured sticker in the location's cyclic order. */
function cornerTwist(cubie: Cubie): number {
  const [sx, sy, sz] = cubie.pos
  const byAxis = (axis: 0 | 1 | 2) => cubie.stickers.find((s) => s.normal[axis] !== 0)!
  const order =
    sx * sy * sz > 0 ? [byAxis(1), byAxis(0), byAxis(2)] : [byAxis(1), byAxis(2), byAxis(0)]
  return order.findIndex((s) => s.color === 'U' || s.color === 'D')
}

function permutationParity(perm: number[]): number {
  const seen = new Array<boolean>(perm.length).fill(false)
  let transpositions = 0
  for (let i = 0; i < perm.length; i++) {
    if (seen[i]) continue
    let length = 0
    for (let j = i; !seen[j]; j = perm[j]) {
      seen[j] = true
      length++
    }
    transpositions += length - 1
  }
  return transpositions % 2
}

const fail = (issues: ValidationIssue[]): ValidationResult => ({ valid: false, issues })

export function validateFacelets(input: string): ValidationResult {
  if (input.length !== FACELET_COUNT) {
    return fail([{ code: 'wrong_length', params: { length: input.length }, facelets: [] }])
  }

  const badChars: ValidationIssue[] = []
  const chars = [...input]
  chars.forEach((c, i) => {
    if (!(FACES as readonly string[]).includes(c)) {
      badChars.push({ code: 'invalid_character', params: { character: c }, facelets: [i] })
    }
  })
  if (badChars.length) return fail(badChars)

  const colors = [...input]
  const countIssues: ValidationIssue[] = []
  for (const face of FACES) {
    const indices = colors.flatMap((c, i) => (c === face ? [i] : []))
    if (indices.length !== 9) {
      countIssues.push({ code: 'color_count', params: { color: face, count: indices.length }, facelets: indices })
    }
  }
  if (countIssues.length) return fail(countIssues)

  const centerIndices = FACES.map((_, i) => facelet(i, 1, 1))
  const centerColors = centerIndices.map((i) => colors[i])
  if (new Set(centerColors).size !== 6) {
    return fail([{ code: 'centers_not_distinct', facelets: centerIndices }])
  }

  // Rename each centre's colour to its standard face letter, so rotated cubes normalise.
  const rename = new Map<string, FaceLetter>(centerColors.map((c, i) => [c, FACES[i]]))
  const normalizedColors = colors.map((c) => rename.get(c)!)

  const cubies = groupCubies(normalizedColors)
  const homeCubies = groupCubies([...FACES].flatMap((f) => Array<FaceLetter>(9).fill(f)))

  const issues: ValidationIssue[] = []
  // Home locations per kind, in a fixed order; a permutation is indexed by location.
  const homeOf = {
    corner: homeCubies.filter((c) => isCorner(c.pos)),
    edge: homeCubies.filter((c) => isEdge(c.pos)),
  }
  const pieces = { corner: [] as Cubie[], edge: [] as Cubie[] }
  const perms = { corner: new Array<number>(8).fill(-1), edge: new Array<number>(12).fill(-1) }
  const seen = { corner: new Set<string>(), edge: new Set<string>() }

  for (const cubie of cubies) {
    const kind = isCorner(cubie.pos) ? 'corner' : 'edge'
    const set = setOf(cubie)
    const originalColors = cubie.stickers.map((sticker) => colors[sticker.index]).sort().join('')
    const homeSetIndex = homeOf[kind].findIndex((h) => setOf(h) === set)
    const facelets = cubie.stickers.map((s) => s.index)
    if (homeSetIndex === -1) {
      issues.push({ code: 'invalid_piece', params: { colors: originalColors }, facelets })
      continue
    }
    if (seen[kind].has(set)) {
      issues.push({ code: 'duplicate_piece', params: { colors: originalColors }, facelets })
      continue
    }
    seen[kind].add(set)
    pieces[kind].push(cubie)
    const locationIndex = homeOf[kind].findIndex((h) => keyOf(h.pos) === keyOf(cubie.pos))
    perms[kind][locationIndex] = homeSetIndex
  }
  if (issues.length) return fail(issues)

  const flipped = pieces.edge.filter((c) => edgeFlip(c) === 1)
  const twisted = pieces.corner.filter((c) => cornerTwist(c) !== 0)
  const flipSum = pieces.edge.reduce((sum, c) => sum + edgeFlip(c), 0)
  const twistSum = pieces.corner.reduce((sum, c) => sum + cornerTwist(c), 0)

  if (flipSum % 2 !== 0) {
    issues.push({ code: 'edge_orientation', facelets: flipped.flatMap((c) => c.stickers.map((s) => s.index)) })
  }
  if (twistSum % 3 !== 0) {
    issues.push({ code: 'corner_orientation', facelets: twisted.flatMap((c) => c.stickers.map((s) => s.index)) })
  }
  if (permutationParity(perms.corner) !== permutationParity(perms.edge)) {
    issues.push({ code: 'permutation_parity', facelets: [] })
  }
  if (issues.length) return fail(issues)

  return { valid: true, issues: [], normalized: normalizedColors.join('') }
}
