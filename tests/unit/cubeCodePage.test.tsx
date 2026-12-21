// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import App from '../../src/App'
import i18n from '../../src/app/i18n'
import { encodeCubeCode } from '../../src/core/cube/code'
import { SOLVED_FACELETS } from '../../src/core/cube/facelets'
import { applyMove } from '../../src/core/cube/moves'
import { CubeCodePage } from '../../src/features/code/CubeCodePage'
import { useSettings } from '../../src/app/settingsStore'

const renderer = vi.hoisted(() => ({
  animate: vi.fn<() => Promise<void>>(),
  complete: () => {},
}))

vi.mock('../../src/three/CubeRenderer', () => ({
  CubeRenderer: class {
    setState() {}
    setAppearance() {}
    setHighlight() {}
    setControlsEnabled() {}
    animateMove = renderer.animate
    dispose() {}
  },
}))
vi.mock('../../src/features/solver/SolverPage', () => ({ SolverPage: () => null }))
vi.mock('../../src/features/challenges/ChallengesPage', () => ({ ChallengesPage: () => null }))

const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name, exact: true })
const codeField = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Current cube code', exact: true })
const painter = () => screen.getByRole('region', { name: 'Input painter', exact: true })

beforeEach(async () => {
  useSettings.getState().setCodeFeatureEnabled(false)
  await i18n.changeLanguage('en')
  renderer.animate.mockReset().mockImplementation(() => new Promise<void>((resolve) => { renderer.complete = resolve }))
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  window.location.hash = ''
})

describe('Cube Code developer utility', () => {
  it('keeps painting separate, validates on demand, and maps and copies even an invalid painted state', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    render(<CubeCodePage />)
    expect(screen.queryByText(i18n.t('solver.valid'))).toBeNull()
    fireEvent.click(button('Validate painted state'))
    expect(screen.getByText(i18n.t('solver.valid'))).toBeTruthy()
    fireEvent.click(within(painter()).getByRole('group', { name: 'Face Right' }).querySelector('button')!)
    expect(screen.queryByText(i18n.t('solver.valid'))).toBeNull()
    expect(codeField().value).toBe(encodeCubeCode(SOLVED_FACELETS))
    fireEvent.click(button('Validate painted state'))
    expect(screen.getByRole('alert').textContent).toBe(i18n.t('solver.invalid'))
    fireEvent.click(button('Map painter to renderer'))
    const painted = SOLVED_FACELETS.slice(0, 9) + 'U' + SOLVED_FACELETS.slice(10)
    expect(codeField().readOnly).toBe(true)
    expect(codeField().value).toBe(encodeCubeCode(painted))
    expect(screen.getByText('Invalid cube state')).toBeTruthy()
    await act(async () => { fireEvent.click(button('Copy cube code')) })
    expect(writeText).toHaveBeenCalledWith(encodeCubeCode(painted))
    fireEvent.click(button('Clear'))
    expect(codeField().value).toBe(encodeCubeCode(painted))
    fireEvent.click(button('Map painter to renderer'))
    expect(codeField().value).toBe(encodeCubeCode(SOLVED_FACELETS))
  })

  it('animates renderer turns without repainting input and blocks mapping and overlapping moves until completion', async () => {
    render(<CubeCodePage />)
    fireEvent.click(button('R'))
    expect(codeField().value).toBe(encodeCubeCode(applyMove(SOLVED_FACELETS, { face: 'R', amount: 1 })))
    expect(button('U').disabled).toBe(true)
    expect(button('Map painter to renderer').disabled).toBe(true)
    expect(within(painter()).getByRole('group', { name: 'Face Up' }).querySelectorAll('[aria-label="White face sticker"]')).toHaveLength(9)
    fireEvent.click(button('U'))
    expect(renderer.animate).toHaveBeenCalledTimes(1)
    await act(async () => renderer.complete())
    expect(button('U').disabled).toBe(false)
    expect(button('Map painter to renderer').disabled).toBe(false)
  })

  it('restores the previous state and reports animation failure, allowing a subsequent move', async () => {
    renderer.animate.mockRejectedValueOnce(new Error('Animation failed'))
    render(<CubeCodePage />)
    await act(async () => { fireEvent.click(button('R')) })
    expect(codeField().value).toBe(encodeCubeCode(SOLVED_FACELETS))
    expect(screen.getByRole('alert').textContent).toContain('Animation failed')
    expect(button('R').disabled).toBe(false)
    fireEvent.click(button('U2'))
    await act(async () => renderer.complete())
    expect(screen.queryByRole('alert')).toBeNull()
    expect(codeField().value).toBe(encodeCubeCode(applyMove(SOLVED_FACELETS, { face: 'U', amount: 2 })))
  })

  it('opens only by its direct hash route and is not linked in navigation or the dashboard', async () => {
    useSettings.getState().setCodeFeatureEnabled(true)
    window.location.hash = '/code'
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Cube Code', level: 1 })).toBeTruthy()
    expect(screen.getAllByRole('link').some((link) => link.getAttribute('href') === '#/code')).toBe(false)
    await act(async () => { fireEvent.click(screen.getByRole('link', { name: 'Dashboard', exact: true })) })
    expect(screen.queryByRole('heading', { name: 'Cube Code', level: 1 })).toBeNull()
    expect(screen.getAllByRole('link').some((link) => link.getAttribute('href') === '#/code')).toBe(false)
  })

  it('redirects away from the direct code route while the feature is disabled', async () => {
    window.location.hash = '/code'
    render(<App />)
    expect(screen.queryByRole('heading', { name: 'Cube Code', level: 1 })).toBeNull()
  })
})
