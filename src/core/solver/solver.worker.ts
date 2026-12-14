/// <reference lib="webworker" />
import { solveFacelets, type SolveResult } from './solver'

export interface SolveRequest {
  id: number
  facelets: string
}

export interface SolveResponse {
  id: number
  result?: SolveResult
  error?: string
}

self.onmessage = (event: MessageEvent<SolveRequest>) => {
  const { id, facelets } = event.data
  try {
    const response: SolveResponse = { id, result: solveFacelets(facelets) }
    self.postMessage(response)
  } catch (error) {
    const response: SolveResponse = { id, error: error instanceof Error ? error.message : String(error) }
    self.postMessage(response)
  }
}
