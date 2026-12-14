import Cube from 'cubejs'
import { FACES } from '../cube/facelets'
import { validateFacelets, type ValidationIssue } from '../validation/validate'

// cubejs's position and orientation order (URF, UFL, ... and UR, UF, ...).
const CORNERS = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
]
const EDGES = [
  [5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25],
  [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14],
]
const CORNER_COLORS = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB']
const EDGE_COLORS = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR']

export interface Placement { piece: number; orientation: number; cost: number }

/** Legal individual piece placements compatible with the specified stickers. */
export function targetPlacements(target: string, corners: boolean, start?: string): Placement[][] {
  const slots = corners ? CORNERS : EDGES
  const colors = corners ? CORNER_COLORS : EDGE_COLORS
  const base = corners ? 3 : 2
  return slots.map((indices) => {
    const options: Placement[] = []
    for (let piece = 0; piece < colors.length; piece++) {
      for (let orientation = 0; orientation < base; orientation++) {
        let valid = true
        let cost = 0
        for (let n = 0; n < base; n++) {
          const index = indices[(n + orientation) % base]
          const color = colors[piece][n]
          if (target[index] !== '?' && target[index] !== color) valid = false
          if (start && start[index] !== color) cost++
        }
        if (valid) options.push({ piece, orientation, cost })
      }
    }
    return options
  })
}

export function matchesTarget(state: string, target: string): boolean {
  if (state.length !== 54 || target.length !== 54) return false
  for (let i = 0; i < 54; i++) {
    if (target[i] !== '?' && state[i] !== target[i]) return false
  }
  return true
}

interface Assignment { pieces: number[]; orientations: number[]; cost: number }

// Dynamic programming over used pieces, orientation sum and permutation parity.
// The inversion contribution of each appended piece determines parity.
function complete(options: Placement[][], base: number, desiredParity: number): Assignment | undefined {
  const count = options.length
  const full = (1 << count) - 1
  const memo = new Map<number, number>()
  const choices = new Map<number, Placement>()
  function search(mask: number, sum: number, parity: number, pos: number): number {
    if (mask === full) return sum === 0 && parity === desiredParity ? 0 : Infinity
    const key = (mask * base + sum) * 2 + parity
    const cached = memo.get(key)
    if (cached !== undefined) return cached
    let best = Infinity
    for (const option of options[pos]) {
      const bit = 1 << option.piece
      if (mask & bit) continue
      let higher = mask >>> (option.piece + 1)
      let inversions = 0
      while (higher) { inversions ^= 1; higher &= higher - 1 }
      const value = option.cost + search(mask | bit, (sum + option.orientation) % base, parity ^ inversions, pos + 1)
      if (value < best) {
        best = value
        choices.set(key, option)
      }
    }
    memo.set(key, best)
    return best
  }
  const cost = search(0, 0, 0, 0)
  if (!Number.isFinite(cost)) return undefined
  const pieces: number[] = []
  const orientations: number[] = []
  let mask = 0
  let sum = 0
  let parity = 0
  for (let pos = 0; pos < count; pos++) {
    const option = choices.get((mask * base + sum) * 2 + parity)!
    pieces.push(option.piece)
    orientations.push(option.orientation)
    let higher = mask >>> (option.piece + 1)
    while (higher) { parity ^= 1; higher &= higher - 1 }
    mask |= 1 << option.piece
    sum = (sum + option.orientation) % base
  }
  return { pieces, orientations, cost }
}

export function validateTargetFacelets(start: string, target: string): {
  valid: boolean; issues: ValidationIssue[]; normalized?: string; completion?: string
} {
  const validation = validateFacelets(start)
  if (!validation.valid || !validation.normalized) return { valid: false, issues: validation.issues }
  const normalizedStart = validation.normalized
  // The general validator checks corner colour sets but not their chirality.
  // A mirrored corner cannot be represented by cubejs or reached by face turns.
  const parsedStart = Cube.fromString(normalizedStart).asString()
  if (parsedStart !== normalizedStart) {
    const facelets = CORNERS.find((slot) => slot.some((i) => parsedStart[i] !== normalizedStart[i])) ?? []
    return { valid: false, issues: [{ code: 'invalid_piece', params: { colors: facelets.map((i) => start[i]).join('') }, facelets }] }
  }
  if (target.length !== 54) {
    return { valid: false, issues: [{ code: 'wrong_length', params: { length: target.length }, facelets: [] }] }
  }
  const issues: ValidationIssue[] = []
  for (let i = 0; i < 54; i++) {
    const c = target[i]
    if (c !== '?' && !(FACES as readonly string[]).includes(c)) {
      issues.push({ code: 'invalid_character', params: { character: c }, facelets: [i] })
    }
  }
  if (issues.length) return { valid: false, issues }
  for (const color of FACES) {
    const facelets = [...target].flatMap((c, i) => c === color ? [i] : [])
    if (facelets.length > 9) issues.push({ code: 'target_color_count', params: { color, count: facelets.length }, facelets })
  }
  const centers = FACES.map((_, i) => i * 9 + 4)
    .filter((i) => target[i] !== '?' && target[i] !== start[i])
  if (centers.length) issues.push({ code: 'target_centers', facelets: centers })
  if (issues.length) return { valid: false, issues }
  const rename = new Map(FACES.map((face, i) => [start[i * 9 + 4], face]))
  const normalized = [...target].map((c) => c === '?' ? c : rename.get(c)!).join('')
  if (matchesTarget(normalizedStart, normalized)) {
    return { valid: true, issues: [], normalized, completion: normalizedStart }
  }
  const cornerOptions = targetPlacements(normalized, true, normalizedStart)
  const edgeOptions = targetPlacements(normalized, false, normalizedStart)
  let best: { corners: Assignment; edges: Assignment } | undefined
  for (const parity of [0, 1]) {
    const corners = complete(cornerOptions, 3, parity)
    const edges = complete(edgeOptions, 2, parity)
    if (corners && edges && (!best || corners.cost + edges.cost < best.corners.cost + best.edges.cost)) {
      best = { corners, edges }
    }
  }
  if (!best) return { valid: false, issues: [{ code: 'target_no_completion', facelets: [] }] }
  const cube = new Cube()
  cube.cp = best.corners.pieces
  cube.co = best.corners.orientations
  cube.ep = best.edges.pieces
  cube.eo = best.edges.orientations
  const completion = cube.asString()
  return { valid: true, issues: [], normalized, completion }
}
