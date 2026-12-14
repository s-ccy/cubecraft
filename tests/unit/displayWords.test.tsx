// @vitest-environment jsdom

import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import i18n from '../../src/app/i18n'
import { createDefaultCubeAppearance, useSettings } from '../../src/app/settingsStore'
import { SettingsPage } from '../../src/features/settings/SettingsPage'

afterEach(() => {
  cleanup()
  useSettings.getState().resetCubeAppearance()
})

describe('word display', () => {
  it('stores long, multiline text without truncation', async () => {
    await i18n.changeLanguage('en')
    useSettings.getState().setCubeAppearance({ ...createDefaultCubeAppearance(), mode: 'words' })
    render(<SettingsPage />)
    const text = 'A long word with emoji 🎲\nand another line'
    fireEvent.change(screen.getByLabelText('Word shown on the Up face'), { target: { value: text } })
    expect(useSettings.getState().cubeAppearance.faceLabels.U).toBe(text)
    expect(localStorage.getItem('cubecraft-settings')).toContain('another line')
  })
})
