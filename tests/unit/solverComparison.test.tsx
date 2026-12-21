// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { SOLVED_FACELETS } from '../../src/core/cube/facelets'
import { applyAlgorithm, parseAlgorithm } from '../../src/core/cube/moves'
import { solveMethodInWorker } from '../../src/core/solver/comparisonClient'
import type { ComparisonResult } from '../../src/core/solver/compareMethods'
import type { ReportProgress, SolverMethod } from '../../src/core/solver/methodTypes'
import { SolverPage } from '../../src/features/solver/SolverPage'
import { encodeCubeCode } from '../../src/core/cube/code'
import { useSettings } from '../../src/app/settingsStore'

const { load } = vi.hoisted(() => ({ load: vi.fn() }))

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
vi.mock('../../src/core/solver/comparisonClient', () => ({ solveMethodInWorker: vi.fn() }))
vi.mock('../../src/three/CubeView', () => ({ CubeView: () => null }))
vi.mock('../../src/features/playback/PlaybackControls', () => ({ PlaybackControls: () => null }))
vi.mock('../../src/app/useCubePlayback', () => ({
  useCubePlayback: () => ({ state: SOLVED_FACELETS, moves: [], index: 0, load, viewRef: { current: null } }),
}))
vi.mock('../../src/features/solver/FaceletPainter', () => ({
  FaceletPainter: ({ input, onChange, allowUnspecified }: { input: string; onChange: (state: string) => void; allowUnspecified?: boolean }) => (
    <div data-testid={allowUnspecified ? 'end-painter' : 'start-painter'} data-input={input}>
      <button onClick={() => onChange(SOLVED_FACELETS)}>Reset test state</button>
      <button onClick={() => onChange(allowUnspecified
        ? applyAlgorithm(SOLVED_FACELETS, parseAlgorithm('U'))
        : SOLVED_FACELETS)}>{allowUnspecified ? 'Edit end state' : 'Edit state'}</button>
      {!allowUnspecified && <>
        <button onClick={() => onChange(applyAlgorithm(SOLVED_FACELETS, parseAlgorithm('R')))}>Test scramble</button>
        <button onClick={() => onChange([...SOLVED_FACELETS].map((face) => face === 'U' ? 'R' : face === 'R' ? 'U' : face).join(''))}>Test colour scheme</button>
      </>}
      {allowUnspecified && <>
        <button onClick={() => onChange('?' + SOLVED_FACELETS.slice(1))}>Wildcard end</button>
        <button onClick={() => onChange('R' + SOLVED_FACELETS.slice(1))}>Invalid end</button>
      </>}
    </div>
  ),
}))

const searches = new Map<SolverMethod, {
  resolve: (result: ComparisonResult) => void
  progress: ReportProgress
  cancel: ReturnType<typeof vi.fn>
}>()

beforeEach(() => {
  useSettings.getState().setCodeFeatureEnabled(true)
  searches.clear()
  load.mockClear()
  vi.mocked(solveMethodInWorker).mockReset()
  vi.mocked(solveMethodInWorker).mockImplementation((_state, method, progress) => {
    let resolve!: (result: ComparisonResult) => void
    const promise = new Promise<ComparisonResult>((done) => { resolve = done })
    const cancel = vi.fn()
    searches.set(method, { resolve, progress, cancel })
    return { promise, cancel }
  })
})

afterEach(cleanup)

describe('solver comparison UI', () => {
  it('hides code display and import controls while the code feature is disabled', () => {
    useSettings.getState().setCodeFeatureEnabled(false)
    render(<SolverPage />)
    expect(screen.queryByRole('textbox', { name: 'cubeCode.current' })).toBeNull()
    expect(screen.queryByRole('textbox', { name: 'cubeCode.enter' })).toBeNull()

    act(() => useSettings.getState().setCodeFeatureEnabled(true))
    expect(screen.getByRole('textbox', { name: 'cubeCode.current' })).toBeTruthy()
    expect(screen.getByRole('textbox', { name: 'cubeCode.enter' })).toBeTruthy()
  })

  it('imports codes into the exact starting painter, cancels searches and rejects invalid imports without changing paint', () => {
    render(<SolverPage />)
    const state = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm('R'))
    fireEvent.click(screen.getByText('solver.solve'))
    fireEvent.change(screen.getByRole('textbox', { name: 'cubeCode.enter' }), { target: { value: encodeCubeCode(state) } })
    fireEvent.click(screen.getByText('cubeCode.import'))
    for (const search of searches.values()) expect(search.cancel).toHaveBeenCalledOnce()
    expect(screen.getByTestId('start-painter').dataset.input).toBe(state)
    const currentCode = screen.getByRole<HTMLInputElement>('textbox', { name: 'cubeCode.current' })
    expect(currentCode.readOnly).toBe(true)
    expect(currentCode.value).toBe(encodeCubeCode(state))
    fireEvent.change(screen.getByRole('textbox', { name: 'cubeCode.enter' }), { target: { value: 'invalid' } })
    fireEvent.click(screen.getByText('cubeCode.import'))
    expect(screen.getByRole('alert').textContent).toBe('cubeCode.invalidFormat')
    expect(screen.getByTestId('start-painter').dataset.input).toBe(state)
    fireEvent.click(screen.getByText('solver.clear'))
    expect(currentCode.value).toBe(encodeCubeCode(SOLVED_FACELETS))
  })

  it('places solving below the optional target and passes the desired state to all searches', () => {
    render(<SolverPage />)
    expect(screen.queryByTestId('end-painter')).toBeNull()
    fireEvent.click(screen.getByRole('checkbox', { name: 'solver.endState.enable' }))
    fireEvent.click(screen.getByText('Edit end state'))
    fireEvent.click(screen.getByText('solver.endState.check'))
    expect(screen.getByText('solver.endState.valid')).toBeTruthy()
    const endSection = screen.getByText('solver.endState.title').closest('section')!
    const solve = screen.getByText('solver.solve')
    expect(endSection.compareDocumentPosition(solve) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0)
    fireEvent.click(solve)
    expect(solveMethodInWorker).toHaveBeenCalledTimes(5)
    for (const call of vi.mocked(solveMethodInWorker).mock.calls) {
      expect(call[3]).toBe(applyAlgorithm(SOLVED_FACELETS, parseAlgorithm('U')))
    }
    expect(screen.getByText('solver.endState.comparisonNote')).toBeTruthy()
  })

  it('copies, clears and exactly reverses starting and ending inputs', () => {
    render(<SolverPage />)
    fireEvent.click(screen.getByText('Test scramble'))
    fireEvent.click(screen.getByRole('checkbox', { name: 'solver.endState.enable' }))
    fireEvent.click(screen.getByText('solver.endState.copy'))
    const start = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm('R'))
    expect(screen.getByTestId('end-painter').dataset.input).toBe(start)
    fireEvent.click(screen.getByText('Edit end state'))
    const end = applyAlgorithm(SOLVED_FACELETS, parseAlgorithm('U'))
    fireEvent.click(screen.getByText('solver.endState.reverse'))
    expect(screen.getByTestId('start-painter').dataset.input).toBe(end)
    expect(screen.getByTestId('end-painter').dataset.input).toBe(start)
    fireEvent.click(screen.getByText('solver.endState.clear'))
    expect(screen.getByTestId('end-painter').dataset.input).toBe(SOLVED_FACELETS)
    fireEvent.click(screen.getByText('Test colour scheme'))
    fireEvent.click(screen.getByText('solver.endState.clear'))
    expect(screen.getByTestId('end-painter').dataset.input).toBe(screen.getByTestId('start-painter').dataset.input)
  })

  it('rejects invalid end states separately and does not launch searches', () => {
    render(<SolverPage />)
    fireEvent.click(screen.getByRole('checkbox', { name: 'solver.endState.enable' }))
    fireEvent.click(screen.getByText('Invalid end'))
    fireEvent.click(screen.getByText('solver.solve'))
    expect(screen.getByText('solver.valid')).toBeTruthy()
    expect(screen.getByText('solver.endState.invalid')).toBeTruthy()
    expect(screen.getByText('solver.issues.target_color_count')).toBeTruthy()
    expect(solveMethodInWorker).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('solver.endState.clear'))
    fireEvent.click(screen.getByText('solver.endState.check'))
    expect(screen.queryByText('solver.endState.invalid')).toBeNull()
    expect(screen.getByText('solver.endState.valid')).toBeTruthy()
  })

  it('requires painting wildcard stickers moved into the starting input before solving', () => {
    render(<SolverPage />)
    fireEvent.click(screen.getByRole('checkbox', { name: 'solver.endState.enable' }))
    fireEvent.click(screen.getByText('Wildcard end'))
    fireEvent.click(screen.getByText('solver.endState.reverse'))
    expect(screen.getByTestId('start-painter').dataset.input).toBe('?' + SOLVED_FACELETS.slice(1))
    expect(screen.getByTestId('end-painter').dataset.input).toBe(SOLVED_FACELETS)
    expect(screen.getByText('solver.endState.incompleteStart')).toBeTruthy()
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'cubeCode.current' }).value).toBe('CC1X' + SOLVED_FACELETS.slice(1))
    expect(screen.getByText('cubeCode.invalid')).toBeTruthy()
    fireEvent.click(screen.getByText('solver.solve'))
    expect(screen.getByText('solver.invalid')).toBeTruthy()
    expect(solveMethodInWorker).not.toHaveBeenCalled()
  })

  it.each(['edit', 'disable'])('cancels searches and rejects stale results when the target changes: %s', async (action) => {
    const { container } = render(<SolverPage />)
    fireEvent.click(screen.getByRole('checkbox', { name: 'solver.endState.enable' }))
    fireEvent.click(screen.getByText('solver.solve'))
    if (action === 'edit') fireEvent.click(screen.getByText('Wildcard end'))
    else fireEvent.click(screen.getByRole('checkbox', { name: 'solver.endState.enable' }))
    await act(async () => {
      searches.get('optimal')?.resolve({ ok: true, normalized: SOLVED_FACELETS, solution: { moves: [], stages: [] } })
    })
    for (const search of searches.values()) expect(search.cancel).toHaveBeenCalledOnce()
    expect(container.querySelector('.solution-comparison')).toBeNull()
  })

  it('starts five methods and lets the user play a completed method with stage comments', async () => {
    const { container } = render(<SolverPage />)
    fireEvent.click(screen.getByText('solver.solve'))

    expect(searches.size).toBe(5)
    expect(container.querySelectorAll('.solution-method')).toHaveLength(5)
    expect(screen.getByText('solver.comparison.methods.optimal.description')).toBeTruthy()
    await act(async () => {
      searches.get('cfop')?.resolve({
        ok: true,
        normalized: SOLVED_FACELETS,
        solution: { moves: [], stages: [{ id: 'cross', moves: [] }] },
      })

    })
    fireEvent.click(screen.getByText('solver.comparison.view'))

    expect(load).toHaveBeenLastCalledWith(SOLVED_FACELETS, [])
    expect(screen.getByText('solver.comparison.stageNotes.cross')).toBeTruthy()
    expect(screen.getByText('solver.comparison.view').getAttribute('aria-pressed')).toBe('true')
    expect(screen.queryByText('solver.comparison.difference')).toBeNull()

    await act(async () => {
      searches.get('optimal')?.resolve({
        ok: true, normalized: SOLVED_FACELETS, solution: { moves: [], stages: [] },
      })
    })

    expect(screen.getByText('solver.comparison.difference')).toBeTruthy()
    expect(screen.getByText('solver.comparison.optimalProven')).toBeTruthy()
    expect(load).toHaveBeenLastCalledWith(SOLVED_FACELETS, [])
  })

  it('plays the original paint identities when the centres were reassigned', async () => {
    render(<SolverPage />)
    fireEvent.click(screen.getByText('Test colour scheme'))
    const input = screen.getByTestId('start-painter').dataset.input
    fireEvent.click(screen.getByText('solver.solve'))
    await act(async () => {
      searches.get('two-phase')?.resolve({
        ok: true, normalized: SOLVED_FACELETS, solution: { moves: [], stages: [] },
      })
    })
    expect(load).toHaveBeenLastCalledWith(input, [])
    fireEvent.click(screen.getByText('solver.comparison.view'))
    expect(load).toHaveBeenLastCalledWith(input, [])
  })

  it('cancels an individual search without discarding completed results', async () => {
    render(<SolverPage />)
    fireEvent.click(screen.getByText('solver.solve'))
    await act(async () => {
      searches.get('two-phase')?.resolve({
        ok: true, normalized: SOLVED_FACELETS, solution: { moves: [], stages: [] },
      })
    })
    const optimalCard = screen.getByText('solver.comparison.methods.optimal.name').closest('article')
    const cancel = optimalCard?.querySelector('button')
    expect(cancel).toBeTruthy()
    if (cancel) fireEvent.click(cancel)

    expect(searches.get('optimal')?.cancel).toHaveBeenCalledOnce()
    expect(screen.getByText('solver.comparison.cancelled')).toBeTruthy()
    expect(screen.getByText('solver.comparison.view')).toBeTruthy()
  })

  it('cancels all workers and ignores stale completions after the input is edited', async () => {
    const { container } = render(<SolverPage />)
    fireEvent.click(screen.getByText('solver.solve'))
    fireEvent.click(screen.getByText('Edit state'))
    await act(async () => {
      searches.get('optimal')?.resolve({
        ok: true, normalized: SOLVED_FACELETS, solution: { moves: [], stages: [] },
      })
    })

    for (const search of searches.values()) expect(search.cancel).toHaveBeenCalledOnce()
    expect(container.querySelector('.solution-comparison')).toBeNull()
    expect(load).toHaveBeenLastCalledWith(SOLVED_FACELETS)
  })
})
