// @vitest-environment jsdom

import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import i18n from '../../src/app/i18n'
import { AboutPage } from '../../src/features/about/AboutPage'
import { PrivacyPage } from '../../src/features/privacy/PrivacyPage'

const originalLanguage = i18n.language

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage(originalLanguage)
})

function renderPrivacy() {
  return render(
    <MemoryRouter initialEntries={['/privacy']}>
      <Routes>
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/about" element={<AboutPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Privacy policy page', () => {
  it('states that no personal data is collected and camera frames are neither stored nor sent', async () => {
    await i18n.changeLanguage('en')
    renderPrivacy()

    expect(screen.getByRole('heading', { level: 1, name: 'Privacy policy' })).toBeTruthy()
    expect(screen.getByText('Last updated: December 15, 2026')).toBeTruthy()
    expect(screen.getByText(/Challenges also saves each challenge's best time/)).toBeTruthy()
    expect(screen.getByText('CubeCraft does not collect, sell or share personal information.')).toBeTruthy()

    const camera = screen.getByRole('region', { name: 'Camera use' })
    expect(within(camera).getByText(/No photo, video or frame is saved to disk/)).toBeTruthy()
    expect(within(camera).getByText(/never asks for microphone/)).toBeTruthy()

    const contents = screen.getByRole('navigation', { name: 'Contents' })
    fireEvent.click(within(contents).getByRole('link', { name: 'Camera use' }))
    expect(document.activeElement).toBe(camera)

    fireEvent.click(screen.getByRole('link', { name: 'Back to About' }))
    expect(screen.getByRole('heading', { name: 'About CubeCraft' })).toBeTruthy()
  })

  it('renders every section in an RTL language without missing keys', async () => {
    await i18n.changeLanguage('ar')
    const { container } = renderPrivacy()

    expect(document.documentElement.dir).toBe('rtl')
    expect(screen.getByRole('heading', { level: 1, name: 'سياسة الخصوصية' })).toBeTruthy()
    const english = i18n.getResource('en', 'translation', 'privacy.sections') as unknown[]
    expect(container.querySelectorAll('section[id^="privacy-"]')).toHaveLength(english.length)
    expect(container.textContent).not.toContain('privacy.')
  })
})
