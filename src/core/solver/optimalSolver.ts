import Cube from 'cubejs'
import { FACES, SOLVED_FACELETS } from '../cube/facelets'
import type { Move } from '../cube/moves'
import type { MethodSolution, ReportProgress } from './methodTypes'
import { matchesTarget, targetPlacements } from './targetState'

interface Cubies {
  cp: number[]
  co: number[]
  ep: number[]
  eo: number[]
}

interface Pattern {
  pieces: readonly number[]
  distance: Uint8Array
}

interface Coordinates {
  count: number
  orientations: number
  positions: Uint32Array
  deltas: Uint16Array
  addition?: Uint16Array
}

interface Tables {
  corners: Coordinates
  edges: Coordinates
  cornerPatterns: Pattern[]
  edgePatterns: Pattern[]
}

const CORNER_GROUPS = [[0, 1, 2, 3, 4, 5], [2, 3, 4, 5, 6, 7]] as const
const EDGE_GROUPS = [[0, 1, 2, 3, 4], [5, 6, 7, 8, 9], [7, 8, 9, 10, 11]] as const
const MOVE_COUNT = 18
const moves: Move[] = FACES.flatMap((face) =>
  ([1, 2, 3] as const).map((amount) => ({ face, amount })),
)

let tables: Tables | undefined
let coordinates: { corners: Coordinates; edges: Coordinates } | undefined

function cubies(cube: Cube): Cubies {
  return cube
}

// Rank a tuple of distinct positions as a partial permutation.
function rank(positions: readonly number[], size: number): number {
  let used = 0
  let result = 0
  for (let i = 0; i < positions.length; i++) {
    const position = positions[i]
    let less = 0
    for (let p = 0; p < position; p++) less += (used >>> p) & 1
    result = result * (size - i) + position - less
    used |= 1 << position
  }
  return result
}

function unrank(value: number, size: number, length: number): number[] {
  const digits = new Array<number>(length)
  for (let i = length - 1; i >= 0; i--) {
    digits[i] = value % (size - i)
    value = Math.floor(value / (size - i))
  }
  const result = new Array<number>(length)
  let used = 0
  for (let i = 0; i < length; i++) {
    let digit = digits[i]
    for (let p = 0; p < size; p++) {
      if ((used & (1 << p)) === 0 && digit-- === 0) {
        result[i] = p
        used |= 1 << p
        break
      }
    }
  }
  return result
}

function makeCoordinates(size: number, length: number, base: 2 | 3, turns: Cubies[]): Coordinates {
  let count = 1
  for (let i = 0; i < length; i++) count *= size - i
  const orientations = base ** length
  const positions = new Uint32Array(count * MOVE_COUNT)
  const deltas = new Uint16Array(count * MOVE_COUNT)
  const destinations: number[][] = []
  const twists: number[][] = []
  for (const turn of turns) {
    const permutation = base === 3 ? turn.cp : turn.ep
    const orientation = base === 3 ? turn.co : turn.eo
    const dest = new Array<number>(size)
    const twist = new Array<number>(size)
    for (let p = 0; p < size; p++) {
      dest[permutation[p]] = p
      twist[permutation[p]] = orientation[p]
    }
    destinations.push(dest)
    twists.push(twist)
  }

  for (let state = 0; state < count; state++) {
    const tuple = unrank(state, size, length)
    const next = new Array<number>(length)
    for (let move = 0; move < MOVE_COUNT; move++) {
      let delta = 0
      for (let i = 0; i < length; i++) {
        next[i] = destinations[move][tuple[i]]
        delta = delta * base + twists[move][tuple[i]]
      }
      const index = state * MOVE_COUNT + move
      positions[index] = rank(next, size) * orientations
      deltas[index] = delta
    }
  }

  let addition: Uint16Array | undefined
  if (base === 3) {
    addition = new Uint16Array(orientations * orientations)
    for (let a = 0; a < orientations; a++) {
      for (let b = 0; b < orientations; b++) {
        let x = a
        let y = b
        let place = 1
        let sum = 0
        for (let i = 0; i < length; i++) {
          sum += ((x % 3 + y % 3) % 3) * place
          x = Math.floor(x / 3)
          y = Math.floor(y / 3)
          place *= 3
        }
        addition[a * orientations + b] = sum
      }
    }
  }
  return { count, orientations, positions, deltas, addition }
}

function coordinate(cube: Cubies, pieces: readonly number[], corners: boolean): number {
  const permutation = corners ? cube.cp : cube.ep
  const orientation = corners ? cube.co : cube.eo
  const base = corners ? 3 : 2
  const tuple = new Array<number>(pieces.length)
  let twist = 0
  for (let i = 0; i < pieces.length; i++) {
    const position = permutation.indexOf(pieces[i])
    tuple[i] = position
    twist = twist * base + orientation[position]
  }
  return rank(tuple, permutation.length) * base ** pieces.length + twist
}

function makePattern(
  coords: Coordinates,
  pieces: readonly number[],
  size: number,
  queue: Uint32Array,
  report: ReportProgress | undefined,
  target?: string,
): Pattern {
  const distance = new Uint8Array(coords.count * coords.orientations)
  distance.fill(255)
  let tail = 0
  if (target === undefined) {
    const goal = rank(pieces, size) * coords.orientations
    distance[goal] = 0
    queue[tail++] = goal
  } else {
    const base = size === 8 ? 3 : 2
    const options = targetPlacements(target, size === 8)
    if (options.every((placements) => placements.length === size * base)) {
      distance.fill(0)
      return { pieces, distance }
    }
    const byPiece = pieces.map((piece) => options.flatMap((placements, position) =>
      placements.filter((placement) => placement.piece === piece)
        .map((placement) => ({ position, orientation: placement.orientation })),
    ))
    const tuple = new Array<number>(pieces.length)
    function seed(index: number, used: number, orientation: number): void {
      if (index === pieces.length) {
        const goal = rank(tuple, size) * coords.orientations + orientation
        distance[goal] = 0
        queue[tail++] = goal
        return
      }
      for (const option of byPiece[index]) {
        const bit = 1 << option.position
        if (used & bit) continue
        tuple[index] = option.position
        seed(index + 1, used | bit, orientation * base + option.orientation)
      }
    }
    seed(0, 0, 0)
    if (!tail) throw new Error('Target has no compatible abstract states')
  }
  for (let head = 0; head < tail; head++) {
    if ((head & 0xfffff) === 0) report?.({ stage: 'tables', depth: 0, nodes: head })
    const current = queue[head]
    const position = Math.floor(current / coords.orientations)
    const orientation = current % coords.orientations
    const offset = position * MOVE_COUNT
    const nextDistance = distance[current] + 1
    for (let m = 0; m < MOVE_COUNT; m++) {
      const index = offset + m
      const delta = coords.deltas[index]
      const nextOrientation = coords.addition
        ? coords.addition[orientation * coords.orientations + delta]
        : orientation ^ delta
      const next = coords.positions[index] + nextOrientation
      if (distance[next] === 255) {
        distance[next] = nextDistance
        queue[tail++] = next
      }
    }
  }
  return { pieces, distance }
}

function getCoordinates(report?: ReportProgress): { corners: Coordinates; edges: Coordinates } {
  if (coordinates) return coordinates
  report?.({ stage: 'tables', depth: 0, nodes: 0 })
  const turns = moves.map((move) => {
    const suffix = move.amount === 1 ? '' : move.amount === 2 ? '2' : "'"
    return cubies(new Cube().move(move.face + suffix))
  })
  const corners = makeCoordinates(8, 6, 3, turns)
  const edges = makeCoordinates(12, 5, 2, turns)
  coordinates = { corners, edges }
  return coordinates
}

function getTables(report?: ReportProgress, target?: string): Tables {
  if (target === undefined && tables) return tables
  const { corners, edges } = getCoordinates(report)
  const queue = new Uint32Array(corners.count * corners.orientations)
  const cornerPatterns = CORNER_GROUPS.map((pieces) => makePattern(corners, pieces, 8, queue, report, target))
  const edgePatterns = EDGE_GROUPS.map((pieces) => makePattern(edges, pieces, 12, queue, report, target))
  const result = { corners, edges, cornerPatterns, edgePatterns }
  if (target === undefined) tables = result
  return result
}

function advance(coords: Coordinates, state: number, move: number): number {
  const position = Math.floor(state / coords.orientations)
  const orientation = state % coords.orientations
  const index = position * MOVE_COUNT + move
  const delta = coords.deltas[index]
  return coords.positions[index] + (coords.addition
    ? coords.addition[orientation * coords.orientations + delta]
    : orientation ^ delta)
}

/**
 * Solve a VALID, centre-normalized URFDLB facelet string in the half-turn metric.
 * The caller must validate and normalize first. No depth or time limit is used.
 *
 * Each pattern database contains exact distances after forgetting other pieces,
 * so their maximum is an admissible lower bound. IDA* explores increasing
 * bounds. Adjacent turns of one face combine; opposite faces commute, so
 * canonicalizing those pairs removes no shortest solution.
 */
export function solveOptimal(normalized: string, reportProgress?: ReportProgress, target?: string): MethodSolution {
  const goal = target ?? SOLVED_FACELETS
  if (matchesTarget(normalized, goal)) return { moves: [], stages: [] }
  const partial = goal.includes('?')
  let searchState = normalized
  if (!partial && goal !== SOLVED_FACELETS) {
    const targetCube = Cube.fromString(goal)
    const inverse = new Cube()
    for (let i = 0; i < 8; i++) {
      const piece = targetCube.cp[i]
      inverse.cp[piece] = i
      inverse.co[piece] = (3 - targetCube.co[i]) % 3
    }
    for (let i = 0; i < 12; i++) {
      const piece = targetCube.ep[i]
      inverse.ep[piece] = i
      inverse.eo[piece] = targetCube.eo[i]
    }
    searchState = inverse.multiply(Cube.fromString(normalized)).asString()
  }
  const { corners, edges, cornerPatterns, edgePatterns } = getTables(reportProgress, partial ? goal : undefined)
  const cube = cubies(Cube.fromString(searchState))
  const initial = [
    ...cornerPatterns.map((p) => coordinate(cube, p.pieces, true)),
    ...edgePatterns.map((p) => coordinate(cube, p.pieces, false)),
  ]
  const patterns = [...cornerPatterns, ...edgePatterns]
  const path: number[] = []
  let nodes = 0
  let bound = 0

  function search(c0: number, c1: number, e0: number, e1: number, e2: number, remaining: number, lastFace: number): boolean {
    if (remaining === 0) {
      return patterns[0].distance[c0] === 0 && patterns[1].distance[c1] === 0
        && patterns[2].distance[e0] === 0 && patterns[3].distance[e1] === 0 && patterns[4].distance[e2] === 0
    }
    const nextRemaining = remaining - 1
    for (let face = 0; face < FACES.length; face++) {
      if (face === lastFace || (lastFace >= 0 && face + 3 === lastFace)) continue
      for (let amount = 0; amount < 3; amount++) {
        const move = face * 3 + amount
        nodes++
        if ((nodes & 0x3ffff) === 0) reportProgress?.({ stage: 'optimal', depth: bound, nodes })
        const n0 = advance(corners, c0, move)
        if (patterns[0].distance[n0] > nextRemaining) continue
        const n1 = advance(corners, c1, move)
        if (patterns[1].distance[n1] > nextRemaining) continue
        const n2 = advance(edges, e0, move)
        if (patterns[2].distance[n2] > nextRemaining) continue
        const n3 = advance(edges, e1, move)
        if (patterns[3].distance[n3] > nextRemaining) continue
        const n4 = advance(edges, e2, move)
        if (patterns[4].distance[n4] > nextRemaining) continue
        path.push(move)
        if (search(n0, n1, n2, n3, n4, nextRemaining, face)) return true
        path.pop()
      }
    }
    return false
  }

  bound = Math.max(...initial.map((state, i) => patterns[i].distance[state]))
  for (;; bound++) {
    reportProgress?.({ stage: 'optimal', depth: bound, nodes })
    if (search(initial[0], initial[1], initial[2], initial[3], initial[4], bound, -1)) {
      const solution = path.map((index) => ({ ...moves[index] }))
      return { moves: solution, stages: [{ id: 'optimal', moves: solution }] }
    }
  }
}
