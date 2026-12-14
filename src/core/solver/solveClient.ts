import type { SolveRequest, SolveResponse } from './solver.worker'
import type { SolveResult } from './solver'

interface Pending {
  resolve: (result: SolveResult) => void
  reject: (error: Error) => void
}

let worker: Worker | null = null
let nextId = 1
const pending = new Map<number, Pending>()

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./solver.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (event: MessageEvent<SolveResponse>) => {
      const entry = pending.get(event.data.id)
      if (!entry) return
      pending.delete(event.data.id)
      if (event.data.error !== undefined) entry.reject(new Error(event.data.error))
      else if (event.data.result) entry.resolve(event.data.result)
    }
    worker.onerror = (event) => {
      const error = new Error(event.message || 'Solver worker failed')
      for (const entry of pending.values()) entry.reject(error)
      pending.clear()
      worker?.terminate()
      worker = null
    }
  }
  return worker
}

/** Runs the solver off the main thread so the UI stays responsive during table setup. */
export function solveInWorker(facelets: string): Promise<SolveResult> {
  const id = nextId++
  return new Promise<SolveResult>((resolve, reject) => {
    pending.set(id, { resolve, reject })
    const request: SolveRequest = { id, facelets }
    getWorker().postMessage(request)
  })
}
