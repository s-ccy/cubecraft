import { SOLVED_FACELETS } from '../cube/facelets'
import { movePermutation, type Move, type MoveFace } from '../cube/moves'
import type { MethodSolution, ReportProgress, SolverStage, SolverStageId } from './methodTypes'

// Cubie sticker order follows the standard U, R, F, D, L, B facelet layout.
const CORNER_SLOTS = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
]
const EDGE_SLOTS = [
  [5, 10], [7, 19], [3, 37], [1, 46],
  [32, 16], [28, 25], [30, 43], [34, 52],
  [23, 12], [21, 41], [50, 39], [48, 14],
]

const FACES = ['U', 'R', 'F', 'D', 'L', 'B'] as const
const DEFAULT_MOVE_FACES: MoveFace[] = [...FACES]
const OPPOSITE: Record<string, string> = { U: 'D', D: 'U', R: 'L', L: 'R', F: 'B', B: 'F' }
const faceOrder = new Map<string, number>(FACES.map((face, index) => [face, index]))

interface SearchContext {
  moves: Move[]
  destinations: number[][]
  costs: number[]
  patternTables: Map<string, Uint8Array>
  pieceCoordinates: WeakMap<Cubie, PieceCoordinate>
}

interface Cubie {
  key: string
  home: number[]
  kind: 'corner' | 'edge'
}

function cubies(slots: number[][], kind: Cubie['kind']): Cubie[] {
  return slots.map((slot) => {
    const colors = slot.map((index) => SOLVED_FACELETS[index]).sort()
    return {
      key: colors.join(''),
      home: colors.map((color) => slot.find((index) => SOLVED_FACELETS[index] === color)!),
      kind,
    }
  })
}

const CORNERS = cubies(CORNER_SLOTS, 'corner')
const EDGES = cubies(EDGE_SLOTS, 'edge')

function positionKey(positions: number[]): string {
  return positions.join(',')
}

interface PieceCoordinate {
  states: number[][]
  stateIds: Map<string, number>
  transitions: number[][]
}

function makeSearchContext(moveFaces: readonly MoveFace[]): SearchContext {
  const faces = [...new Set(moveFaces)]
  if (faces.length === 0) throw new Error('A staged search requires at least one move face')
  if (faces.includes('x')) throw new Error('Cube rotations are not supported in staged search move sets')
  const moves = faces.flatMap((face) => [1, 2, 3].map((amount) => ({
    face, amount: amount as Move['amount'],
  })))
  const destinations = moves.map((move) => {
    const permutation = movePermutation(move)
    const result = Array<number>(54)
    for (let dest = 0; dest < 54; dest++) result[permutation[dest]] = dest
    return result
  })
  return {
    moves,
    destinations,
    costs: moves.map((move) => move.face === 'M' ? 2 : 1),
    patternTables: new Map(),
    pieceCoordinates: new WeakMap(),
  }
}

const searchContexts = new Map<string, SearchContext>()

function getSearchContext(moveFaces: readonly MoveFace[] = DEFAULT_MOVE_FACES): SearchContext {
  const orderedFaces = [...new Set(moveFaces)].sort()
  const key = orderedFaces.join('')
  let context = searchContexts.get(key)
  if (!context) {
    context = makeSearchContext(orderedFaces)
    searchContexts.set(key, context)
  }
  return context
}

function singlePieceStates(piece: Cubie, context: SearchContext): PieceCoordinate {
  const cached = context.pieceCoordinates.get(piece)
  if (cached) return cached
  const states = [piece.home]
  const stateIds = new Map([[positionKey(piece.home), 0]])
  for (let head = 0; head < states.length; head++) {
    for (const destinations of context.destinations) {
      const next = states[head].map((position) => destinations[position])
      const key = positionKey(next)
      if (stateIds.has(key)) continue
      stateIds.set(key, states.length)
      states.push(next)
    }
  }
  const transitions = context.destinations.map((destinations) =>
    states.map((positions) => stateIds.get(positionKey(positions.map((position) => destinations[position])))!))
  const coordinate = { states, stateIds, transitions }
  context.pieceCoordinates.set(piece, coordinate)
  return coordinate
}

function patternPlaceValues(radices: number[]): number[] {
  const placeValues = Array<number>(radices.length)
  let value = 1
  for (let index = radices.length - 1; index >= 0; index--) {
    placeValues[index] = value
    value *= radices[index]
  }
  return placeValues
}

function applyIndexedMove(state: string, moveIndex: number, context: SearchContext): string {
  const destinations = context.destinations[moveIndex]
  const result = Array<string>(54)
  for (let source = 0; source < 54; source++) result[destinations[source]] = state[source]
  return result.join('')
}

function positionsFor(state: string, piece: Cubie): number[] {
  const wanted = new Set(piece.key)
  const slots = piece.kind === 'edge' ? EDGE_SLOTS : CORNER_SLOTS
  for (const slot of slots) {
    const values = slot.map((index) => state[index])
    if (values.length !== wanted.size || values.some((value) => !wanted.has(value))) continue
    return [...piece.key].map((color) => slot.find((index) => state[index] === color)!)
  }
  throw new Error(`Invalid normalized cube: cubie ${piece.key} is missing`)
}

function patternTable(pieces: Cubie[], context: SearchContext): Uint8Array {
  const identity = pieces.map((piece) => `${piece.kind}:${piece.key}`).join('|')
  let distances = context.patternTables.get(identity)
  if (distances) return distances

  const pieceStates = pieces.map((piece) => singlePieceStates(piece, context))
  const radices = pieceStates.map((coordinate) => coordinate.states.length)
  const placeValues = patternPlaceValues(radices)
  const stateCount = radices.reduce((count, radix) => count * radix, 1)
  distances = new Uint8Array(stateCount)
  distances.fill(255)
  const queue = new Uint32Array(stateCount)
  let tail = 1
  distances[0] = 0
  queue[0] = 0

  for (let head = 0; head < tail; head++) {
    const current = queue[head]
    const nextDistance = distances[current] + 1
    for (let move = 0; move < context.destinations.length; move++) {
      let next = 0
      for (let index = 0; index < pieceStates.length; index++) {
        const digit = Math.floor(current / placeValues[index]) % radices[index]
        next += pieceStates[index].transitions[move][digit] * placeValues[index]
      }
      if (distances[next] !== 255) continue
      distances[next] = nextDistance
      queue[tail++] = next
    }
  }
  context.patternTables.set(identity, distances)
  return distances
}

function patternHeuristic(state: string, pieces: Cubie[], context: SearchContext): number {
  let distance = 0
  for (const kind of ['edge', 'corner'] as const) {
    const matching = pieces.filter((piece) => piece.kind === kind)
    for (let offset = 0; offset < matching.length; offset += 4) {
      const group = matching.slice(offset, offset + 4)
      const coordinates = group.map((piece) => singlePieceStates(piece, context))
      const radices = coordinates.map((coordinate) => coordinate.states.length)
      const placeValues = patternPlaceValues(radices)
      const table = patternTable(group, context)
      let code = 0
      for (let index = 0; index < group.length; index++) {
        const piece = group[index]
        const pieceState = coordinates[index].stateIds.get(positionKey(positionsFor(state, piece)))
        if (pieceState === undefined) throw new Error(`Invalid normalized cube: cubie ${piece.key} has an invalid orientation`)
        code += pieceState * placeValues[index]
      }
      distance = Math.max(distance, table[code])
    }
  }
  return distance
}

function isPieceSolved(state: string, piece: Cubie): boolean {
  const positions = positionsFor(state, piece)
  return positions.every((position, index) => position === piece.home[index])
}

interface StageGoal {
  id: SolverStageId
  pieces: Cubie[]
  moveFaces?: readonly HumanMoveFace[]
  orientedTop?: boolean
  solved?: boolean
}

function goalReached(state: string, goal: StageGoal): boolean {
  if (goal.solved) return state === SOLVED_FACELETS
  if (goal.pieces.some((piece) => !isPieceSolved(state, piece))) return false
  return !goal.orientedTop || state.slice(0, 9) === 'U'.repeat(9)
}

function heuristic(state: string, goal: StageGoal, context: SearchContext): number {
  if (goal.solved) {
    const edgeCount = EDGES.reduce((count, piece) => count + Number(!isPieceSolved(state, piece)), 0)
    const cornerCount = CORNERS.reduce((count, piece) => count + Number(!isPieceSolved(state, piece)), 0)
    return Math.max(
      patternHeuristic(state, [...EDGES, ...CORNERS], context),
      Math.ceil(edgeCount / 4),
      Math.ceil(cornerCount / 4),
    )
  }

  let misplacedEdges = 0
  let misplacedCorners = 0
  for (const piece of goal.pieces) {
    const positions = positionsFor(state, piece)
    if (positions.some((position, index) => position !== piece.home[index])) {
      if (piece.kind === 'edge') misplacedEdges++
      else misplacedCorners++
    }
  }
  let distance = Math.max(
    patternHeuristic(state, goal.pieces, context),
    Math.ceil(misplacedEdges / 4),
    Math.ceil(misplacedCorners / 4),
  )
  if (goal.orientedTop) {
    let incorrect = 0
    for (let index = 0; index < 9; index++) incorrect += Number(state[index] !== 'U')
    distance = Math.max(distance, Math.ceil(incorrect / 4))
  }
  return distance
}

function searchStage(
  start: string,
  goal: StageGoal,
  context: SearchContext,
  reportProgress?: ReportProgress,
): Move[] {
  if (goalReached(start, goal)) {
    reportProgress?.({ stage: goal.id, depth: 0, nodes: 0 })
    return []
  }

  let nodes = 0
  let nextReport = 10_000
  const path: number[] = []
  let answer: number[] | undefined

  const visit = (
    state: string,
    depth: number,
    bound: number,
    previousMove: number,
    seen: Map<string, number>,
  ): number => {
    nodes++
    if (nodes >= nextReport) {
      reportProgress?.({ stage: goal.id, depth: bound, nodes })
      nextReport += 10_000
    }
    if (goalReached(state, goal)) {
      answer = path.slice()
      return -1
    }

    const estimate = heuristic(state, goal, context)
    if (depth + estimate > bound) return depth + estimate
    const previousFace = previousMove < 0 ? undefined : context.moves[previousMove].face
    const candidates: { index: number; state: string; estimate: number }[] = []
    for (let index = 0; index < context.moves.length; index++) {
      const face = context.moves[index].face
      if (face === previousFace) continue
      if (previousFace && OPPOSITE[face] === previousFace
        && faceOrder.get(previousFace)! > faceOrder.get(face)!) continue
      const next = applyIndexedMove(state, index, context)
      candidates.push({ index, state: next, estimate: heuristic(next, goal, context) })
    }
    candidates.sort((a, b) => a.estimate - b.estimate)

    let nextBound = Number.POSITIVE_INFINITY
    for (const candidate of candidates) {
      const nextDepth = depth + context.costs[candidate.index]
      if (nextDepth + candidate.estimate > bound) {
        nextBound = Math.min(nextBound, nextDepth + candidate.estimate)
        continue
      }
      const stateKey = `${candidate.state}:${context.moves[candidate.index].face}`
      const previousDepth = seen.get(stateKey)
      if (previousDepth !== undefined && previousDepth <= nextDepth) continue
      seen.set(stateKey, nextDepth)
      path.push(candidate.index)
      const result = visit(candidate.state, nextDepth, bound, candidate.index, seen)
      if (result === -1) return -1
      path.pop()
      nextBound = Math.min(nextBound, result)
    }
    return nextBound
  }

  let bound = heuristic(start, goal, context)
  while (true) {
    reportProgress?.({ stage: goal.id, depth: bound, nodes })
    const seen = new Map<string, number>([[`${start}:`, 0]])
    const result = visit(start, 0, bound, -1, seen)
    if (result === -1) {
      return (answer ?? []).map((index) => ({ ...context.moves[index] }))
    }
    bound = result
  }
}

function solveStages(
  normalized: string,
  goals: StageGoal[],
  context: SearchContext,
  reportProgress?: ReportProgress,
): MethodSolution {
  if (normalized.length !== 54) throw new Error('Expected a normalized 54-facelet cube state')
  let state = normalized
  const stages: SolverStage[] = []
  for (const goal of goals) {
    const stageContext = goal.moveFaces ? getSearchContext(goal.moveFaces) : context
    const moves = searchStage(state, goal, stageContext, reportProgress)
    state = moves.reduce((current, move) => applyIndexedMove(current, stageContext.moves.findIndex(
      (candidate) => candidate.face === move.face && candidate.amount === move.amount,
    ), stageContext), state)
    if (!goalReached(state, goal)) throw new Error(`Solver failed to reach stage ${goal.id}`)
    stages.push({ id: goal.id, moves })
  }
  return { moves: stages.flatMap((stage) => stage.moves), stages }
}

export type HumanMoveFace = Exclude<MoveFace, 'x'>

export interface HumanStageGoal {
  id: SolverStageId
  /** Cubies named by their sticker colors, for example "DF" or "DFR". */
  solvedPieces: readonly string[]
  /** Overrides the solver-wide move set for this stage. */
  moveFaces?: readonly HumanMoveFace[]
  orientedTop?: boolean
  solved?: boolean
}

export interface HumanSolverOptions {
  /** Each selected face gets quarter-, half-, and inverse-quarter-turn choices. */
  moveFaces?: readonly HumanMoveFace[]
  reportProgress?: ReportProgress
}

/**
 * Solve caller-defined cubie stages. Repeat earlier cubie keys in later goals
 * when they must remain solved at each boundary. Keys are sticker-color sets,
 * case-insensitive and order-independent (for example, "RDF" names "DFR").
 * Slices such as M are supported; they count as two HTM units in the search
 * depth. Whole-cube rotations are deliberately excluded.
 */
export function solveStagedGoals(
  normalized: string,
  goals: readonly HumanStageGoal[],
  options: HumanSolverOptions = {},
): MethodSolution {
  const allCubies = [...EDGES, ...CORNERS]
  const lookup = new Map(allCubies.map((piece) => [piece.key, piece]))
  const internalGoals = goals.map((goal): StageGoal => ({
    id: goal.id,
    pieces: [...new Set(goal.solvedPieces.map((name) => {
      const key = [...name.toUpperCase()].sort().join('')
      const piece = lookup.get(key)
      if (!piece) throw new Error(`Unknown cubie color key "${name}"`)
      return piece
    }))],
    moveFaces: goal.moveFaces,
    orientedTop: goal.orientedTop,
    solved: goal.solved,
  }))
  const context = getSearchContext(options.moveFaces ?? DEFAULT_MOVE_FACES)
  return solveStages(normalized, internalGoals, context, options.reportProgress)
}

const crossEdges = EDGES.slice(4, 8)
const firstLayerCorners = CORNERS.slice(4, 8)
const middleEdges = EDGES.slice(8, 12)
const f2lPieces = [...crossEdges, ...firstLayerCorners, ...middleEdges]

/**
 * Searches for each layer goal explicitly; completed layers are exact cubie
 * constraints at the next boundary, rather than slices of a full-cube solution.
 */
export function solveBeginner(normalized: string, reportProgress?: ReportProgress): MethodSolution {
  return solveStages(normalized, [
    { id: 'cross', pieces: crossEdges },
    { id: 'first-layer', pieces: [...crossEdges, ...firstLayerCorners] },
    { id: 'middle-layer', pieces: f2lPieces },
    { id: 'last-layer-orientation', pieces: f2lPieces, orientedTop: true },
    { id: 'last-layer-permutation', pieces: [], solved: true },
  ], getSearchContext(), reportProgress)
}

/**
 * CFOP uses a combined F2L goal, then orientation and permutation goals for
 * the last layer. The search objective changes at each named stage.
 */
export function solveCfop(normalized: string, reportProgress?: ReportProgress): MethodSolution {
  return solveStages(normalized, [
    { id: 'cross', pieces: crossEdges },
    { id: 'f2l', pieces: f2lPieces },
    { id: 'oll', pieces: f2lPieces, orientedTop: true },
    { id: 'pll', pieces: [], solved: true },
  ], getSearchContext(), reportProgress)
}
