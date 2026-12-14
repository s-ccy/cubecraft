import type { ComparisonRequest, ComparisonResponse } from './comparison.worker'
import type { ComparisonResult } from './compareMethods'
import type { ReportProgress, SolverMethod } from './methodTypes'

export interface ComparisonJob {
  promise: Promise<ComparisonResult>
  cancel: () => void
}

export function solveMethodInWorker(facelets: string, method: SolverMethod, onProgress: ReportProgress, target?: string): ComparisonJob {
  let worker: Worker | null = null
  let settled = false
  let rejectJob: (error: Error) => void
  const promise = new Promise<ComparisonResult>((resolve, reject) => {
    rejectJob = reject
    function finish() {
      settled = true
      worker?.terminate()
      worker = null
    }
    try {
      worker = new Worker(new URL('./comparison.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = (event: MessageEvent<ComparisonResponse>) => {
        if (settled) return
        switch (event.data.type) {
          case 'progress':
            onProgress(event.data.progress)
            break
          case 'result':
            finish()
            resolve(event.data.result)
            break
          case 'error':
            finish()
            reject(new Error(event.data.error))
            break
          default:
            finish()
            reject(new Error('Solver worker returned an invalid response'))
        }
      }
      worker.onerror = (event) => {
        event.preventDefault()
        finish()
        reject(new Error(event.message || 'Solver worker failed'))
      }
      const request: ComparisonRequest = { facelets, method, ...(target === undefined ? {} : { target }) }
      worker.postMessage(request)
    } catch (error) {
      finish()
      reject(error instanceof Error ? error : new Error(String(error)))
    }
  })
  return {
    promise,
    cancel() {
      if (settled) return
      settled = true
      worker?.terminate()
      worker = null
      rejectJob(new Error('Solver search cancelled'))
    },
  }
}
