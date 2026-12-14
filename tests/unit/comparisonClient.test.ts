import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SOLVED_FACELETS } from '../../src/core/cube/facelets'
import { solveMethodInWorker } from '../../src/core/solver/comparisonClient'
import type { ComparisonResponse } from '../../src/core/solver/comparison.worker'
import type { ComparisonResult } from '../../src/core/solver/compareMethods'

class FakeWorker {
  static instances: FakeWorker[] = []
  onmessage: ((event: { data: ComparisonResponse }) => void) | null = null
  onerror: ((event: { message: string; preventDefault: () => void }) => void) | null = null
  postMessage = vi.fn()
  terminate = vi.fn()

  constructor() {
    FakeWorker.instances.push(this)
  }

  emit(data: ComparisonResponse) {
    this.onmessage?.({ data })
  }
}

beforeEach(() => {
  FakeWorker.instances = []
  vi.stubGlobal('Worker', FakeWorker)
})

afterEach(() => vi.unstubAllGlobals())

describe('comparison worker client', () => {
  it('passes wildcard targets to the worker unchanged', async () => {
    const target = '?' + SOLVED_FACELETS.slice(1)
    const job = solveMethodInWorker(SOLVED_FACELETS, 'optimal', vi.fn(), target)
    const worker = FakeWorker.instances[0]
    expect(worker.postMessage).toHaveBeenCalledWith({ facelets: SOLVED_FACELETS, method: 'optimal', target })
    worker.emit({ type: 'result', result: { ok: true, normalized: SOLVED_FACELETS, solution: { moves: [], stages: [] } } })
    await expect(job.promise).resolves.toMatchObject({ ok: true })
    expect(worker.terminate).toHaveBeenCalledOnce()
  })

  it('reports progress and terminates the worker after a completed solution', async () => {
    const progress = vi.fn()
    const job = solveMethodInWorker(SOLVED_FACELETS, 'optimal', progress)
    const worker = FakeWorker.instances[0]
    const result: ComparisonResult = { ok: true, normalized: SOLVED_FACELETS, solution: { moves: [], stages: [] } }

    expect(worker.postMessage).toHaveBeenCalledWith({ facelets: SOLVED_FACELETS, method: 'optimal' })
    worker.emit({ type: 'progress', progress: { depth: 3, nodes: 150 } })
    worker.emit({ type: 'result', result })

    await expect(job.promise).resolves.toEqual(result)
    expect(progress).toHaveBeenCalledWith({ depth: 3, nodes: 150 })
    expect(worker.terminate).toHaveBeenCalledOnce()
    job.cancel()
    expect(worker.terminate).toHaveBeenCalledOnce()
  })

  it('terminates and rejects a cancelled long-running search', async () => {
    const progress = vi.fn()
    const job = solveMethodInWorker(SOLVED_FACELETS, 'optimal', progress)
    const rejection = expect(job.promise).rejects.toThrow('cancelled')
    const worker = FakeWorker.instances[0]

    job.cancel()
    worker.emit({ type: 'progress', progress: { depth: 15, nodes: 1_000_000 } })

    await rejection
    expect(worker.terminate).toHaveBeenCalledOnce()
    expect(progress).not.toHaveBeenCalled()
  })

  it('surfaces worker startup and search errors', async () => {
    const job = solveMethodInWorker(SOLVED_FACELETS, 'cfop', vi.fn())
    FakeWorker.instances[0].emit({ type: 'error', error: 'Stage search failed' })
    await expect(job.promise).rejects.toThrow('Stage search failed')
    expect(FakeWorker.instances[0].terminate).toHaveBeenCalledOnce()

    vi.stubGlobal('Worker', class {
      constructor() {
        throw new Error('Worker unavailable')
      }
    })
    await expect(solveMethodInWorker(SOLVED_FACELETS, 'optimal', vi.fn()).promise)
      .rejects.toThrow('Worker unavailable')
  })
})
