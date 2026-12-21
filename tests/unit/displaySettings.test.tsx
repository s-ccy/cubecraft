// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import i18n from '../../src/app/i18n'
import { createDefaultCubeAppearance, FACE_PATTERNS, useSettings } from '../../src/app/settingsStore'
import { SOLVED_FACELETS } from '../../src/core/cube/facelets'
import { SettingsPage } from '../../src/features/settings/SettingsPage'
import { FaceletPainter } from '../../src/features/solver/FaceletPainter'
import { isNewPattern, patternSource } from '../../src/shared/facePatterns'

vi.mock('../../src/features/settings/FaceDrawingEditor', () => ({ FaceDrawingEditor: () => <div>Drawing editor</div> }))

afterEach(() => {
  cleanup()
  useSettings.getState().setCodeFeatureEnabled(false)
  useSettings.getState().resetCubeAppearance()
})

describe('display name settings', () => {
  it('keeps cube-code features off by default and persists the advanced toggle', async () => {
    await i18n.changeLanguage('en')
    useSettings.getState().setCodeFeatureEnabled(false)
    render(<SettingsPage />)
    const option = screen.getByRole<HTMLInputElement>('checkbox', { name: 'Enable cube codes and custom challenges' })
    expect(option.checked).toBe(false)
    fireEvent.click(option)
    expect(useSettings.getState().codeFeatureEnabled).toBe(true)
    expect(localStorage.getItem('cubecraft-settings')).toContain('"codeFeatureEnabled":true')
  })

  it('switches colour names between automatic and custom and persists the choice', async () => {
    await i18n.changeLanguage('en')
    render(<SettingsPage />)
    const mode = screen.getByLabelText('Colour naming')
    fireEvent.change(mode, { target: { value: 'custom' } })
    const name = screen.getByLabelText('Colour name')
    fireEvent.change(name, { target: { value: 'Moonstone' } })
    expect(useSettings.getState().cubeAppearance.faceColorNames.U).toBe('Moonstone')
    expect(localStorage.getItem('cubecraft-settings')).toContain('Moonstone')
    cleanup()
    render(<FaceletPainter input={SOLVED_FACELETS} onChange={() => {}} />)
    expect(screen.getByRole('radio', { name: 'Moonstone' }).title).toBe('Moonstone')
    cleanup()
    render(<SettingsPage />)
    fireEvent.change(screen.getByLabelText('Colour naming'), { target: { value: 'auto' } })
    expect(useSettings.getState().cubeAppearance.faceColorNames.U).toBeNull()
    expect(screen.getByText('Generated name: White')).toBeTruthy()
  })

  it.each(['drawings', 'images'] as const)('names %s independently and rejects empty names', async (mode) => {
    await i18n.changeLanguage('en')
    useSettings.getState().setCubeAppearance({ ...createDefaultCubeAppearance(), mode })
    render(<SettingsPage />)
    const name = screen.getByLabelText('Artwork name') as HTMLInputElement
    expect(name.value).toBe('Top face')
    fireEvent.change(name, { target: { value: 'My artwork' } })
    fireEvent.change(name, { target: { value: '   ' } })
    expect(name.getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByRole('alert').textContent).toBe('Enter a non-empty name.')
    fireEvent.blur(name)
    expect(name.value).toBe('My artwork')
    cleanup()
    render(<FaceletPainter input={SOLVED_FACELETS} onChange={() => {}} />)
    expect(screen.getByRole('radio', { name: 'My artwork' })).toBeTruthy()
    expect(localStorage.getItem('cubecraft-settings')).toContain('My artwork')
  })

  it('updates default artwork names with the language without translating custom names', async () => {
    await i18n.changeLanguage('en')
    useSettings.getState().setCubeAppearance({ ...createDefaultCubeAppearance(), mode: 'images' })
    render(<SettingsPage />)
    const name = screen.getByLabelText('Artwork name') as HTMLInputElement
    expect(name.value).toBe('Top face')
    await act(async () => { await i18n.changeLanguage('fr') })
    expect((screen.getByLabelText('Nom de l’image') as HTMLInputElement).value).toBe('Face supérieure')
    fireEvent.change(screen.getByLabelText('Nom de l’image'), { target: { value: 'My picture' } })
    await act(async () => { await i18n.changeLanguage('en') })
    expect((screen.getByLabelText('Artwork name') as HTMLInputElement).value).toBe('My picture')
  })

  it('restores defaults for new name fields when loading older saved appearances', async () => {
    const old = JSON.parse(JSON.stringify(createDefaultCubeAppearance()))
    delete old.faceColorNames
    delete old.faceDrawingNames
    delete old.faceImageNames
    old.faceColors.U = '#123456'
    old.faceLabels.F = 'Existing word'
    localStorage.setItem('cubecraft-settings', JSON.stringify({ state: { cubeAppearance: old }, version: 0 }))
    await act(async () => { await useSettings.persist.rehydrate() })
    const appearance = useSettings.getState().cubeAppearance
    expect(appearance.faceColors.U).toBe('#123456')
    expect(appearance.faceLabels.F).toBe('Existing word')
    expect(appearance.faceColorNames.U).toBeNull()
    expect(appearance.faceDrawingNames.U).toBeNull()
    expect(appearance.faceImageNames.U).toBeNull()
    useSettings.getState().resetCubeAppearance()
    expect(JSON.parse(localStorage.getItem('cubecraft-settings')!).state.cubeAppearance).toBeUndefined()
  })

  it('clears all saved custom names on display reset', () => {
    const defaults = createDefaultCubeAppearance()
    useSettings.getState().setCubeAppearance({
      ...defaults,
      faceColorNames: { ...defaults.faceColorNames, R: 'Cherry' },
      faceDrawingNames: { ...defaults.faceDrawingNames, F: 'Drawing' },
      faceImageNames: { ...defaults.faceImageNames, L: 'Picture' },
    })
    expect(localStorage.getItem('cubecraft-settings')).toContain('Cherry')
    useSettings.getState().resetCubeAppearance()
    const raw = localStorage.getItem('cubecraft-settings')!
    expect(raw).not.toContain('Cherry')
    expect(raw).not.toContain('Drawing')
    expect(raw).not.toContain('Picture')
    expect(JSON.parse(raw).state.cubeAppearance).toBeUndefined()
  })

  it('offers the added patterns and supplies distinct safe artwork for each', async () => {
    await i18n.changeLanguage('en')
    useSettings.getState().setCubeAppearance({ ...createDefaultCubeAppearance(), mode: 'patterns' })
    render(<SettingsPage />)
    const picker = screen.getByLabelText('Pattern for the Up face')
    const added = FACE_PATTERNS.filter(isNewPattern)
    const sources = added.map((pattern) => patternSource(pattern, '#123456'))
    expect(new Set(sources).size).toBe(added.length)
    for (const pattern of added) {
      fireEvent.change(picker, { target: { value: pattern } })
      expect(useSettings.getState().cubeAppearance.facePatterns.U).toBe(pattern)
      expect(decodeURIComponent(patternSource(pattern, '#123456'))).toContain('#123456')
    }
  })
})
