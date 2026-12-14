// @vitest-environment jsdom

import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { version } from '../../package.json'
import reactNotice from '../../node_modules/react/LICENSE?raw'
import i18n from '../../src/app/i18n'
import { AboutPage } from '../../src/features/about/AboutPage'
import { DashboardPage } from '../../src/features/dashboard/DashboardPage'

const originalLanguage = i18n.language

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage(originalLanguage)
})

describe('About page', () => {
  it('shows current metadata, honest licence/repository status and working dashboard navigation', async () => {
    await i18n.changeLanguage('en')
    render(
      <MemoryRouter initialEntries={['/about']}>
        <Routes>
          <Route path="/about" element={<AboutPage />} />
          <Route path="/" element={<DashboardPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'About CubeCraft' })).toBeTruthy()
    expect(screen.getByText(version, { exact: true })).toBeTruthy()
    expect(screen.getByRole('link', { name: 's-ccy@github.com' }).getAttribute('href')).toBe('https://github.com/s-ccy')
    expect(screen.getByText('No project licence specified')).toBeTruthy()
    expect(screen.getByText('The source code is publicly available on GitHub.')).toBeTruthy()
    expect(screen.getByRole('link', { name: /^GitHub repository/ }).getAttribute('href')).toBe('https://github.com/s-ccy/cubecraft')
    expect(screen.getByRole('link', { name: 'Read the privacy policy' }).getAttribute('href')).toBe('/privacy')
    expect(screen.queryByRole('heading', { name: 'Not yet implemented' })).toBeNull()
    expect(screen.getByRole('link', { name: /All workflows/ }).getAttribute('href')).toBe('https://github.com/s-ccy/cubecraft/actions')
    expect(screen.getByRole('link', { name: /^Releases/ }).getAttribute('href')).toBe('https://github.com/s-ccy/cubecraft/releases')
    expect(screen.getByRole('heading', { name: 'Code signing policy' })).toBeTruthy()
    expect(screen.getByText(/planned and not yet active/)).toBeTruthy()
    expect(screen.getByText(/Free code signing provided by SignPath\.io, certificate by SignPath Foundation/)).toBeTruthy()

    fireEvent.click(screen.getByRole('link', { name: 'Return to main dashboard' }))
    expect(screen.getByRole('heading', { name: i18n.t('dashboard.title') })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'About CubeCraft' })).toBeNull()
  })

  it('localises Arabic controls while preserving readable original legal notices and identifiers', async () => {
    await i18n.changeLanguage('ar')
    const { container } = render(<MemoryRouter><AboutPage /></MemoryRouter>)

    expect(document.documentElement.dir).toBe('rtl')
    expect(screen.getByRole('heading', { name: 'حول CubeCraft' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'العودة إلى لوحة التحكم الرئيسية' })).toBeTruthy()
    expect(screen.getByText('لم يُحدّد ترخيص للمشروع')).toBeTruthy()
    expect(screen.getByText(version, { exact: true }).getAttribute('dir')).toBe('ltr')
    expect(container.textContent).not.toContain('about.')

    const notice = screen.getByLabelText(i18n.t('about.noticeLabel', { library: 'React' }))
    const details = notice.closest('details')
    const summary = details?.querySelector('summary')
    if (!details || !summary) throw new Error('The legal notice must have an expandable summary')
    fireEvent.click(summary)
    expect(details.open).toBe(true)
    expect(notice.getAttribute('dir')).toBe('ltr')
    expect(notice.getAttribute('lang')).toBe('en')
    expect(notice.textContent).toBe(reactNotice)
  })
})
