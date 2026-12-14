/// <reference lib="webworker" />
import { solveWithMethod, type ComparisonResult } from './compareMethods'
import type { SearchProgress, SolverMethod } from './methodTypes'

export interface ComparisonRequest {
  facelets: string
  method: SolverMethod
  target?: string
}

export type ComparisonResponse =
  | { type: 'progress'; progress: SearchProgress }
  | { type: 'result'; result: ComparisonResult }
  | { type: 'error'; error: string }

self.onmessage = (event: MessageEvent<ComparisonRequest>) => {
  try {
    const { facelets, method, target } = event.data
    const result = solveWithMethod(facelets, method, (progress) => {
      self.postMessage({ type: 'progress', progress } satisfies ComparisonResponse)
    }, target)
    self.postMessage({ type: 'result', result } satisfies ComparisonResponse)
  } catch (error) {
    self.postMessage({
      type: 'error',
      error: error instanceof Error ? error.message : String(error),
    } satisfies ComparisonResponse)
  }
}
