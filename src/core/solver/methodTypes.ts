import type { Move } from '../cube/moves'
import { FACES } from '../cube/facelets'

export type SolverMethod = 'two-phase' | 'optimal' | 'beginner' | 'cfop' | 'roux'
export type SolverStageId = 'tables' | 'optimal' | 'cross' | 'first-layer' | 'middle-layer'
  | 'last-layer-orientation' | 'last-layer-permutation' | 'f2l' | 'oll' | 'pll'
  | 'first-block' | 'second-block' | 'cmll' | 'lse' | 'target'

export interface SolverStage {
  id: SolverStageId
  moves: Move[]
}

export interface MethodSolution {
  moves: Move[]
  stages: SolverStage[]
}

export interface SearchProgress {
  stage?: SolverStageId
  depth: number
  nodes: number
}

export type ReportProgress = (progress: SearchProgress) => void

export function measureSolution(moves: readonly Move[]): { faceTurns: number; turns: number; rotations: number } {
  let faceTurns = 0
  let turns = 0
  let rotations = 0
  for (const move of moves) {
    if (FACES.some((face) => face === move.face)) {
      faceTurns++
      turns++
    } else if (move.face === 'M') {
      faceTurns += 2
      turns++
    } else if (move.face === 'x') {
      rotations++
    } else {
      throw new Error(`Unsupported comparison move: ${move.face}`)
    }
  }
  return { faceTurns, turns, rotations }
}
