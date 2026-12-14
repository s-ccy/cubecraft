// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import i18n from '../../src/app/i18n'
import { createDefaultCubeAppearance, useSettings } from '../../src/app/settingsStore'
import { SolverPage } from '../../src/features/solver/SolverPage'

vi.mock('../../src/three/CubeView', () => ({ CubeView: () => null }))

afterEach(() => {
  cleanup()
  useSettings.getState().resetCubeAppearance()
})

describe('display names in validation', () => {
  it.each(['colors', 'drawings', 'images'] as const)('reports the selected %s name', async (mode) => {
    await i18n.changeLanguage('en')
    const defaults = createDefaultCubeAppearance()
    useSettings.getState().setCubeAppearance({
      ...defaults,
      mode,
      faceColorNames: { ...defaults.faceColorNames, R: 'Ruby' },
      faceDrawingNames: { ...defaults.faceDrawingNames, R: 'Sketch' },
      faceImageNames: { ...defaults.faceImageNames, R: 'Photo' },
    })
    const name = mode === 'colors' ? 'Ruby' : mode === 'drawings' ? 'Sketch' : 'Photo'
    const { container } = render(<SolverPage />)
    fireEvent.click(screen.getByRole('radio', { name }))
    fireEvent.click(container.querySelector('[data-sticker-index="0"]')!, { detail: 0 })
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByText(`${name} appears 10 times; it must appear exactly nine times.`)).toBeTruthy()
  })
})
