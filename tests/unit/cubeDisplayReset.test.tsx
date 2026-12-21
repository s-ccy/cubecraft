// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import i18n from '../../src/app/i18n'
import { ANIMATION_MS, createDefaultCubeAppearance, DEFAULT_CUBE_APPEARANCE, useSettings } from '../../src/app/settingsStore'
import { SettingsPage } from '../../src/features/settings/SettingsPage'

vi.mock('../../src/three/CubeView', () => ({ CubeView: () => null }))

const STORAGE_KEY = 'cubecraft-settings'
const IMAGE = 'data:image/png;base64,AAAA'
const DRAWING = 'data:image/png;base64,BBBB'

function stored() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').state
}

afterEach(() => {
  cleanup()
  useSettings.setState({ theme: 'system', animationSpeed: 'normal', cubeAppearance: createDefaultCubeAppearance() })
})

describe('cube display reset', () => {
  it('offers and persists the very-fast animation speed', async () => {
    await i18n.changeLanguage('en')
    render(<SettingsPage />)
    fireEvent.click(screen.getByRole('radio', { name: 'Very fast' }))
    expect(useSettings.getState().animationSpeed).toBe('veryFast')
    expect(ANIMATION_MS.veryFast).toBe(33)
    expect(stored()).toMatchObject({ animationSpeed: 'veryFast' })
  })

  it('restores defaults, keeps other settings and removes appearance data from storage', async () => {
    await i18n.changeLanguage('en')
    const custom = createDefaultCubeAppearance()
    useSettings.setState({ theme: 'dark', animationSpeed: 'fast' })
    useSettings.getState().setCubeAppearance({
      ...custom,
      mode: 'images',
      faceColors: { ...custom.faceColors, U: '#123456' },
      faceLabels: { ...custom.faceLabels, F: 'Mine' },
      faceDrawings: { ...custom.faceDrawings, R: DRAWING },
      faceImages: { ...custom.faceImages, U: IMAGE },
    })
    expect(localStorage.getItem(STORAGE_KEY)).toContain(IMAGE)

    render(<SettingsPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Reset cube display' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(useSettings.getState().cubeAppearance.mode).toBe('images')

    fireEvent.click(screen.getByRole('button', { name: 'Reset cube display' }))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Yes, reset' }))
    })

    expect(useSettings.getState().cubeAppearance).toEqual(DEFAULT_CUBE_APPEARANCE)
    expect(screen.getByRole('status').textContent).toMatch(/reset to the defaults/)

    const raw = localStorage.getItem(STORAGE_KEY) ?? ''
    expect(raw).not.toContain(IMAGE)
    expect(raw).not.toContain(DRAWING)
    expect(raw).not.toContain('Mine')
    expect(stored()).not.toHaveProperty('cubeAppearance')
    expect(stored()).toMatchObject({ theme: 'dark', animationSpeed: 'fast' })
  })
})
