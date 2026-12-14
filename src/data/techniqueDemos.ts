import { SOLVED_FACELETS } from '../core/cube/facelets'
import {
  applyAlgorithm,
  invertAlgorithm,
  parseAlgorithm,
  type Move,
  type MoveFace,
} from '../core/cube/moves'

export type TechniqueDemoVariant = 'standard' | 'inverse' | 'mirrored' | 'upsideDown'

export interface TechniqueDemo {
  id: TechniqueDemoVariant
  moves: Move[]
  startState: string
}

const MIRROR_FACE: Record<MoveFace, MoveFace> = {
  U: 'U',
  R: 'L',
  F: 'F',
  D: 'D',
  L: 'R',
  B: 'B',
  M: 'M',
  x: 'x',
}

const UPSIDE_DOWN_FACE: Record<MoveFace, MoveFace> = {
  U: 'D',
  R: 'L',
  F: 'F',
  D: 'U',
  L: 'R',
  B: 'B',
  M: 'M',
  x: 'x',
}

function reverseTurn(move: Move): Move {
  return { face: move.face, amount: move.amount === 1 ? 3 : move.amount === 3 ? 1 : 2 }
}

function mirroredAlgorithm(moves: Move[]): Move[] {
  return moves.map((move) => reverseTurn({ ...move, face: MIRROR_FACE[move.face] }))
}

function upsideDownAlgorithm(moves: Move[]): Move[] {
  return moves.map((move) => {
    const flipped = { ...move, face: UPSIDE_DOWN_FACE[move.face] }
    return move.face === 'M' || move.face === 'x' ? reverseTurn(flipped) : flipped
  })
}

export function createTechniqueDemos(algorithm: string): TechniqueDemo[] {
  const moves = parseAlgorithm(algorithm)
  const variants: Array<[TechniqueDemoVariant, Move[]]> = [
    ['standard', moves],
    ['inverse', invertAlgorithm(moves)],
    ['mirrored', mirroredAlgorithm(moves)],
    ['upsideDown', upsideDownAlgorithm(moves)],
  ]

  return variants.map(([id, sequence]) => ({
    id,
    moves: sequence,
    startState: applyAlgorithm(SOLVED_FACELETS, invertAlgorithm(sequence)),
  }))
}
