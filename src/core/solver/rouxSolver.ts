import { SOLVED_FACELETS } from '../cube/facelets'
import { applyAlgorithm } from '../cube/moves'
import type { MethodSolution, ReportProgress, SolverStage } from './methodTypes'
import { solveStagedGoals, type HumanMoveFace, type HumanStageGoal } from './humanSolvers'

const FIRST_BLOCK = ['DLF', 'DBL', 'DL', 'FL', 'BL'] as const
const SECOND_BLOCK = ['DFR', 'DRB', 'DR', 'FR', 'BR'] as const
const BLOCK_EDGES = ['DL', 'FL', 'BL', 'DR', 'FR', 'BR'] as const
const CORNERS = ['UFR', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'] as const
const ALL_CUBIES = [
  'UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB',
  'FR', 'FL', 'BL', 'BR',
  ...CORNERS,
] as const

const STAGES: Array<{ goal: HumanStageGoal; moveFaces?: readonly HumanMoveFace[] }> = [
  {
    goal: { id: 'first-block', solvedPieces: FIRST_BLOCK },
  },
  {
    goal: { id: 'second-block', solvedPieces: [...FIRST_BLOCK, ...SECOND_BLOCK] },
  },
  {
    goal: { id: 'cmll', solvedPieces: [...CORNERS, ...BLOCK_EDGES] },
  },
  {
    goal: { id: 'lse', solvedPieces: ALL_CUBIES, solved: true },
    moveFaces: ['M', 'U'],
  },
]

/**
 * Search for Roux's blocks and CMLL explicitly, carrying each completed cubie
 * constraint into the next stage. LSE is solved in the M/U subgroup only.
 */
export function solveRoux(normalized: string, reportProgress?: ReportProgress): MethodSolution {
  if (normalized.length !== 54) throw new Error('Expected a normalized 54-facelet cube state')

  let state = normalized
  const stages: SolverStage[] = []
  for (const { goal, moveFaces } of STAGES) {
    const result = solveStagedGoals(state, [goal], { moveFaces, reportProgress })
    const stage = result.stages[0]
    state = applyAlgorithm(state, stage.moves)
    stages.push(stage)
  }
  if (state !== SOLVED_FACELETS) throw new Error('Roux solver returned a non-solved cube')
  return { moves: stages.flatMap((stage) => stage.moves), stages }
}
