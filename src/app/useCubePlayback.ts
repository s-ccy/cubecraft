import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import type { CubeViewHandle } from '../three/CubeView'
import type { Move } from '../core/cube/moves'
import { applyMove, invertAlgorithm } from '../core/cube/moves'
import { useSettings, ANIMATION_MS } from './settingsStore'

export type PlayDirection = 'forward' | 'backward'

/** True if a move exists in the given direction from the current index. */
function canStep(direction: PlayDirection, index: number, length: number): boolean {
  return direction === 'forward' ? index < length : index > 0
}

export interface CubePlayback {
  viewRef: RefObject<CubeViewHandle | null>
  /** Facelets shown in the view. */
  state: string
  moves: Move[]
  /** Number of moves applied so far, from 0 to moves.length. */
  index: number
  /** True while the automatic sequence is running in either direction. */
  playing: boolean
  /** True while a single move animation is running. */
  busy: boolean
  load: (start: string, moves?: Move[]) => void
  play: () => void
  reverse: () => void
  pause: () => void
  stepForward: () => void
  stepBack: () => void
  rewind: () => void
}

/**
 * Plays a move sequence on a CubeView. The displayed state always matches the number of
 * moves applied, so Play, Pause, and the step buttons can be enabled from the current index.
 */
export function useCubePlayback(initial: string): CubePlayback {
  const viewRef = useRef<CubeViewHandle>(null)
  const speed = useSettings((s) => s.animationSpeed)
  const durationRef = useRef(ANIMATION_MS[speed])
  useEffect(() => {
    durationRef.current = ANIMATION_MS[speed]
  }, [speed])

  const [moves, setMoves] = useState<Move[]>([])
  const [index, setIndex] = useState(0)
  const [state, setState] = useState(initial)
  const [playing, setPlaying] = useState(false)
  const [busy, setBusy] = useState(false)

  // Refs mirror the state above so the async loops always read current values.
  const startRef = useRef(initial)
  const movesRef = useRef<Move[]>([])
  const indexRef = useRef(0)
  const stateRef = useRef(initial)
  const playingRef = useRef(false)
  const animatingRef = useRef(false)
  // Incremented whenever the sequence is replaced, so older loops stop without applying moves.
  const sessionRef = useRef(0)

  const commit = useCallback((nextIndex: number, nextState: string) => {
    indexRef.current = nextIndex
    stateRef.current = nextState
    setIndex(nextIndex)
    setState(nextState)
  }, [])

  const load = useCallback(
    (start: string, sequence: Move[] = []) => {
      sessionRef.current++
      startRef.current = start
      movesRef.current = sequence
      playingRef.current = false
      setPlaying(false)
      setMoves(sequence)
      commit(0, start)
    },
    [commit],
  )

  /** Animates one move. The flag is cleared even if the sequence was replaced meanwhile. */
  const animate = useCallback(async (move: Move) => {
    animatingRef.current = true
    setBusy(true)
    try {
      await viewRef.current?.animateMove(move, durationRef.current)
    } finally {
      animatingRef.current = false
      setBusy(false)
    }
  }, [])

  /**
   * Applies one move in the given direction. The state is committed before the animation starts,
   * so the view receives the colours for this turn while the stickers are still in place.
   * Returns false if there is no move in that direction or the sequence was replaced.
   */
  const stepOne = useCallback(
    async (direction: PlayDirection, session: number): Promise<boolean> => {
      const current = indexRef.current
      if (!canStep(direction, current, movesRef.current.length)) return false
      if (direction === 'forward') {
        const move = movesRef.current[current]
        commit(current + 1, applyMove(stateRef.current, move))
        await animate(move)
      } else {
        const [inverse] = invertAlgorithm([movesRef.current[current - 1]])
        commit(current - 1, applyMove(stateRef.current, inverse))
        await animate(inverse)
      }
      return session === sessionRef.current
    },
    [animate, commit],
  )

  /** Runs moves in one direction until the end, the start, a pause, or a replacement. */
  const run = useCallback(
    (direction: PlayDirection) => {
      if (animatingRef.current || playingRef.current) return
      if (!canStep(direction, indexRef.current, movesRef.current.length)) return
      const session = sessionRef.current
      playingRef.current = true
      setPlaying(true)
      void (async () => {
        try {
          while (playingRef.current && canStep(direction, indexRef.current, movesRef.current.length)) {
            if (!(await stepOne(direction, session))) break
          }
        } finally {
          if (session === sessionRef.current) {
            playingRef.current = false
            setPlaying(false)
          }
        }
      })()
    },
    [stepOne],
  )

  const play = useCallback(() => run('forward'), [run])
  const reverse = useCallback(() => run('backward'), [run])

  /** Stops after the move in progress finishes. */
  const pause = useCallback(() => {
    playingRef.current = false
    setPlaying(false)
  }, [])

  const stepForward = useCallback(() => {
    if (animatingRef.current || playingRef.current) return
    void stepOne('forward', sessionRef.current)
  }, [stepOne])

  const stepBack = useCallback(() => {
    if (animatingRef.current || playingRef.current) return
    void stepOne('backward', sessionRef.current)
  }, [stepOne])

  /** Returns to the starting state with the same sequence, without animating. */
  const rewind = useCallback(() => {
    load(startRef.current, movesRef.current)
  }, [load])

  return {
    viewRef,
    state,
    moves,
    index,
    playing,
    busy,
    load,
    play,
    reverse,
    pause,
    stepForward,
    stepBack,
    rewind,
  }
}
