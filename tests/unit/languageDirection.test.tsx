// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import i18n from '../../src/app/i18n'
import { useSettings } from '../../src/app/settingsStore'
import { SettingsPage } from '../../src/features/settings/SettingsPage'
import { LessonDemo } from '../../src/features/learn/LessonDemo'

vi.mock('../../src/three/CubeView', () => ({ CubeView: () => null }))

const originalLanguage = useSettings.getState().language

afterEach(async () => {
  cleanup()
  useSettings.getState().setLanguage(originalLanguage)
  await i18n.changeLanguage('en')
})

describe('language direction', () => {
  it('switches document language and direction through the settings UI', async () => {
    await i18n.changeLanguage('en')
    render(<SettingsPage />)

    await act(async () => {
      fireEvent.click(screen.getByLabelText('العربية', { selector: 'input' }))
    })

    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(useSettings.getState().language).toBe('ar')

    await act(async () => {
      fireEvent.click(screen.getByLabelText('Français', { selector: 'input' }))
    })

    expect(document.documentElement.lang).toBe('fr')
    expect(document.documentElement.dir).toBe('ltr')
    expect(useSettings.getState().language).toBe('fr')
  })

  it('isolates the move sequence within translated demonstration text', async () => {
    await i18n.changeLanguage('ar')
    const { container } = render(
      <LessonDemo lessonId="introduction" demo={{ id: 'notation', moves: "R U R' U'" }} />,
    )

    const notation = container.querySelector('bdi[dir="ltr"]')
    expect(notation?.textContent).toBe("R U R' U'")
  })
})
