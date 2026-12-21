// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import App from '../../src/App'
import i18n from '../../src/app/i18n'
import { SOLVED_FACELETS } from '../../src/core/cube/facelets'
import { applyAlgorithm, parseAlgorithm } from '../../src/core/cube/moves'
import { ChallengesPage } from '../../src/features/challenges/ChallengesPage'
import type { Challenge } from '../../src/features/challenges/catalog'
import { readRecord } from '../../src/features/challenges/records'
import { encodeCubeCode } from '../../src/core/cube/code'
import { solveMethodInWorker } from '../../src/core/solver/comparisonClient'
import { readCustomChallenges, writeCustomChallenges } from '../../src/features/challenges/customChallenges'
import { useSettings } from '../../src/app/settingsStore'

const renderer = vi.hoisted(() => ({
  animate: vi.fn<() => Promise<void>>(),
  controls: vi.fn(),
  complete: () => {},
}))

vi.mock('../../src/three/CubeRenderer', () => ({
  CubeRenderer: class {
    setState() {}
    setAppearance() {}
    setHighlight() {}
    setControlsEnabled = renderer.controls
    animateMove = renderer.animate
    dispose() {}
    rotateView() {}
    zoomView() {}
    resetView() {}
  },
}))
vi.mock('../../src/features/solver/SolverPage', () => ({ SolverPage: () => <h1>Solver test page</h1> }))
vi.mock('../../src/core/solver/comparisonClient', () => ({ solveMethodInWorker: vi.fn() }))
vi.mock('../../src/features/challenges/catalogClient', () => ({
  loadChallenges: () => Array.from({ length: 25 }, (_, index) => ({
    id: index + 1, number: index + 1,
    facelets: applyAlgorithm(SOLVED_FACELETS, parseAlgorithm('R')),
    solution: parseAlgorithm("R'"),
  })),
}))

const challenge: Challenge = {
  id: 1, number: 1, facelets: applyAlgorithm(SOLVED_FACELETS, parseAlgorithm('R')), solution: parseAlgorithm("R'"),
}
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name, exact: true })

async function openChallenge() {
  await act(async () => { render(<ChallengesPage />) })
  fireEvent.click(button('Challenge 1'))
}

beforeEach(async () => {
  localStorage.clear()
  useSettings.getState().setCodeFeatureEnabled(true)
  await i18n.changeLanguage('en')
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] })
  renderer.controls.mockClear()
  renderer.animate.mockImplementation(() => new Promise<void>((resolve) => { renderer.complete = resolve }))
  vi.mocked(solveMethodInWorker).mockReset().mockImplementation((facelets) => ({
    promise: Promise.resolve({
      ok: true, normalized: facelets,
      solution: { moves: parseAlgorithm(facelets === challenge.facelets ? "R'" : "U'"), stages: [] },
    }),
    cancel: vi.fn(),
  }))
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  window.location.hash = ''
})

describe('challenge interaction', () => {
  it('hides custom challenges and challenge state codes while the code feature is disabled', async () => {
    useSettings.getState().setCodeFeatureEnabled(false)
    await openChallenge()
    expect(screen.queryByRole('region', { name: 'Custom challenges' })).toBeNull()
    expect(screen.queryByRole('textbox', { name: 'Current cube code' })).toBeNull()

    act(() => useSettings.getState().setCodeFeatureEnabled(true))
    expect(screen.getByRole('textbox', { name: 'Current cube code' })).toBeTruthy()
    fireEvent.click(button('Back to challenges'))
    expect(screen.getByRole('region', { name: 'Custom challenges' })).toBeTruthy()
  })

  it('immediately hides an open custom challenge when the feature is disabled', async () => {
    writeCustomChallenges([{ ...challenge, id: 'custom-open', custom: true }])
    await act(async () => { render(<ChallengesPage />) })
    fireEvent.click(button('Custom challenge 1'))
    expect(screen.getByRole('heading', { name: 'Custom challenge 1' })).toBeTruthy()

    act(() => useSettings.getState().setCodeFeatureEnabled(false))
    expect(screen.queryByRole('heading', { name: 'Custom challenge 1' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Custom challenges' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Built-in challenges' })).toBeTruthy()
  })

  it('copies the starting-state code, not the current in-progress state', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    await openChallenge()
    fireEvent.click(button('Start'))
    fireEvent.click(button('U'))
    await act(async () => { fireEvent.click(button('Copy cube code')) })
    expect(writeText).toHaveBeenCalledWith(encodeCubeCode(challenge.facelets))
    await act(async () => renderer.complete())
  })

  it('adds, persists, reorders and deletes custom challenges without changing built-in order', async () => {
    await act(async () => { render(<ChallengesPage />) })
    const input = screen.getByRole('textbox', { name: 'Enter a cube code' })
    fireEvent.change(input, { target: { value: 'bad' } })
    fireEvent.click(button('Add custom challenge'))
    expect(screen.getByRole('alert').textContent).toMatch(/Invalid code format/)
    for (const facelets of [challenge.facelets, applyAlgorithm(SOLVED_FACELETS, parseAlgorithm('U'))]) {
      fireEvent.change(input, { target: { value: encodeCubeCode(facelets) } })
      await act(async () => { fireEvent.click(button('Add custom challenge')) })
    }
    const original = readCustomChallenges()
    expect(original).toHaveLength(2)
    fireEvent.click(button('Move custom challenge 2 up'))
    expect(readCustomChallenges().map((entry) => entry.id)).toEqual([original[1].id, original[0].id])
    expect(button('Challenge 1')).toBeTruthy()
    fireEvent.click(button('Custom challenge 2'))
    fireEvent.click(button('Start'))
    fireEvent.click(button("R'"))
    await act(async () => renderer.complete())
    expect(readRecord(original[0]).bestMoves).toEqual(parseAlgorithm("R'"))
    fireEvent.click(button('Back to challenges'))
    fireEvent.click(button('Delete custom challenge 2'))
    fireEvent.click(button('Yes, delete challenge'))
    expect(readCustomChallenges().map((entry) => entry.id)).toEqual([original[1].id])
    expect(readRecord(original[0])).toEqual({})
    cleanup()
    await act(async () => { render(<ChallengesPage />) })
    expect(readCustomChallenges()[0].facelets).toBe(original[1].facelets)
    expect(button('Custom challenge 1')).toBeTruthy()
    expect(solveMethodInWorker).toHaveBeenCalledTimes(2)
  })

  it('moves custom challenges across pagination boundaries and keeps storage unchanged on failed writes', async () => {
    const custom = Array.from({ length: 13 }, (_, index) => ({
      ...challenge, id: `custom-${index}`, custom: true, number: index + 1,
    }))
    writeCustomChallenges(custom)
    await act(async () => { render(<ChallengesPage />) })
    const panel = screen.getByRole('region', { name: 'Custom challenges' })
    fireEvent.click(within(panel).getByRole('button', { name: 'Next', exact: true }))
    fireEvent.click(button('Move custom challenge 13 up'))
    expect(button('Custom challenge 12')).toBeTruthy()
    expect(readCustomChallenges()[11].id).toBe('custom-12')
    const before = localStorage.getItem('cubecraft-custom-challenges-v1')
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage full') })
    fireEvent.click(button('Move custom challenge 12 up'))
    expect(screen.getByRole('alert').textContent).toContain('Storage full')
    expect(localStorage.getItem('cubecraft-custom-challenges-v1')).toBe(before)
    write.mockRestore()
  })

  it('does not overwrite unreadable custom data when creating a challenge', async () => {
    localStorage.setItem('cubecraft-custom-challenges-v1', '{')
    await act(async () => { render(<ChallengesPage />) })
    fireEvent.change(screen.getByRole('textbox', { name: 'Enter a cube code' }), {
      target: { value: encodeCubeCode(challenge.facelets) },
    })
    expect(button('Add custom challenge').disabled).toBe(true)
    expect(screen.getByRole('alert').textContent).toMatch(/Could not load or change custom challenges/)
    expect(localStorage.getItem('cubecraft-custom-challenges-v1')).toBe('{')
    expect(button('Challenge 1')).toBeTruthy()
  })

  it('recognises custom completion against reassigned centres rather than the default colours', async () => {
    const custom: Challenge = {
      ...challenge, id: 'custom-reassigned', custom: true,
      facelets: challenge.facelets.replace(/[UR]/g, (face) => face === 'U' ? 'R' : 'U'),
    }
    writeCustomChallenges([custom])
    await act(async () => { render(<ChallengesPage />) })
    fireEvent.click(button('Custom challenge 1'))
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Current cube code' }).value).toBe(encodeCubeCode(custom.facelets))
    fireEvent.click(button('Start'))
    fireEvent.click(button("R'"))
    await act(async () => renderer.complete())
    expect(screen.getByText(/Solved!/)).toBeTruthy()
    expect(readRecord(custom).bestMoves).toEqual(parseAlgorithm("R'"))
  })
  it('paginates, allows independent solution reveals and locks inspection controls until Start', async () => {
    await act(async () => { render(<ChallengesPage />) })
    expect(screen.getAllByRole('row')).toHaveLength(13)
    fireEvent.click(button('Next'))
    expect(button('Challenge 13')).toBeTruthy()
    fireEvent.click(button('Next'))
    expect(button('Challenge 25')).toBeTruthy()
    expect(button('Next').disabled).toBe(true)
    fireEvent.click(button('Previous'))
    fireEvent.click(button('Previous'))
    fireEvent.click(button('Challenge 1'))
    expect(button('R').disabled).toBe(true)
    expect(button('Rotate view left').disabled).toBe(true)
    expect(renderer.controls).toHaveBeenLastCalledWith(false)
    fireEvent.click(button('Reveal PAR solution'))
    expect(screen.getByText('PAR solution:')).toBeTruthy()
    expect(button('Reveal my shortest solution').disabled).toBe(true)
    fireEvent.click(button('Start'))
    expect(button('R').disabled).toBe(false)
    expect(button('Rotate view left').disabled).toBe(false)
    expect(renderer.controls).toHaveBeenLastCalledWith(true)
  })

  it('blocks overlapping turns, masks pause immediately and excludes paused time including during the last animation', async () => {
    await openChallenge()
    fireEvent.click(button('Start'))
    act(() => vi.advanceTimersByTime(1200))
    fireEvent.click(button("R'"))
    expect(button('U').disabled).toBe(true)
    fireEvent.click(button('Pause'))
    expect(screen.getByText('Paused')).toBeTruthy()
    expect(button('Zoom in').disabled).toBe(true)
    expect(renderer.controls).toHaveBeenLastCalledWith(false)
    expect(screen.queryByRole('img')).toBeNull()
    const pausedTime = screen.getByRole('timer').textContent
    act(() => vi.advanceTimersByTime(10000))
    await act(async () => renderer.complete())
    expect(screen.getByRole('timer').textContent).toBe(pausedTime)
    expect(readRecord(challenge)).toEqual({})
    fireEvent.click(button('Unpause'))
    expect(screen.getByText(/Solved!/)).toBeTruthy()
    expect(readRecord(challenge)).toEqual({ bestTimeMs: 1200, bestMoves: parseAlgorithm("R'") })
    expect(button('R').disabled).toBe(true)
  })

  it('discards an in-flight turn on give up and preserves existing records', async () => {
    await openChallenge()
    fireEvent.click(button('Start'))
    fireEvent.click(button("R'"))
    fireEvent.click(button('Give up'))
    expect(button('Start')).toBeTruthy()
    expect(screen.getByRole('timer').textContent).toBe('0:00.00')
    await act(async () => renderer.complete())
    expect(screen.queryByText(/Solved!/)).toBeNull()
    expect(readRecord(challenge)).toEqual({})
  })

  it('persists completion across remounts, reveals the best sequence, and clears records only after confirmation', async () => {
    await openChallenge()
    fireEvent.click(button('Start'))
    act(() => vi.advanceTimersByTime(500))
    fireEvent.click(button("R'"))
    await act(async () => renderer.complete())
    fireEvent.click(button('Back to challenges'))
    const row = button('Challenge 1').closest('tr')!
    expect(within(row).getByText('0:00.50')).toBeTruthy()
    cleanup()
    await openChallenge()
    fireEvent.click(button('Reveal my shortest solution'))
    fireEvent.click(button('Reveal PAR solution'))
    expect(screen.getAllByText("R'", { selector: 'code' })).toHaveLength(2)
    fireEvent.click(button("Clear this challenge's records"))
    fireEvent.click(button('Cancel'))
    expect(readRecord(challenge).bestTimeMs).toBe(500)
    fireEvent.click(button("Clear this challenge's records"))
    fireEvent.click(button('Yes, clear records'))
    expect(readRecord(challenge)).toEqual({})
    expect(button('Reveal my shortest solution').disabled).toBe(true)
  })

  it('reports a storage failure and lets the user retry saving the actual completed attempt', async () => {
    await openChallenge()
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage full') })
    fireEvent.click(button('Start'))
    fireEvent.click(button("R'"))
    await act(async () => renderer.complete())
    expect(screen.getByRole('alert').textContent).toContain('Storage full')
    expect(readRecord(challenge)).toEqual({})
    write.mockRestore()
    fireEvent.click(button('Retry saving completion'))
    expect(readRecord(challenge).bestMoves).toEqual(parseAlgorithm("R'"))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('keeps an active attempt and clock running across app navigation, while a paused clock stays stopped', async () => {
    window.location.hash = '/challenges'
    await act(async () => { render(<App />) })
    fireEvent.click(button('Challenge 1'))
    fireEvent.click(button('Start'))
    act(() => vi.advanceTimersByTime(1000))
    await act(async () => { fireEvent.click(screen.getByRole('link', { name: 'Solver' })) })
    act(() => vi.advanceTimersByTime(3000))
    await act(async () => { fireEvent.click(screen.getByRole('link', { name: 'Challenges' })) })
    expect(screen.getByRole('timer').textContent).toBe('0:04.00')
    fireEvent.click(button('Pause'))
    await act(async () => { fireEvent.click(screen.getByRole('link', { name: 'Solver' })) })
    act(() => vi.advanceTimersByTime(5000))
    await act(async () => { fireEvent.click(screen.getByRole('link', { name: 'Challenges' })) })
    expect(screen.getByRole('timer').textContent).toBe('0:04.00')
    expect(screen.getByText('Paused')).toBeTruthy()
  })
})
