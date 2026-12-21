import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { HashRouter, Link, NavLink, Navigate, Outlet, Route, Routes, useLocation } from 'react-router'
import { useSettings } from './app/settingsStore'
import { AboutPage } from './features/about/AboutPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { ChallengesPage } from './features/challenges/ChallengesPage'
import { CubeCodePage } from './features/code/CubeCodePage'
import { LearnPage } from './features/learn/LearnPage'
import { LessonPage } from './features/learn/LessonPage'
import { PrivacyPage } from './features/privacy/PrivacyPage'
import { SettingsPage } from './features/settings/SettingsPage'
import { SolverPage } from './features/solver/SolverPage'
import { TechniquesPage } from './features/techniques/TechniquesPage'

/** Applies the chosen theme as data-theme on <html>, following the OS setting when set to "system". */
function useResolvedTheme() {
  const theme = useSettings((s) => s.theme)
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      document.documentElement.dataset.theme = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme
    }
    apply()
    if (theme !== 'system') return
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])
}

function Layout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  useResolvedTheme()
  const links = [
    { to: '/', label: t('nav.dashboard.title'), description: t('nav.dashboard.description') },
    { to: '/learn', label: t('nav.learn.title'), description: t('nav.learn.description') },
    { to: '/techniques', label: t('nav.techniques.title'), description: t('nav.techniques.description') },
    { to: '/challenges', label: t('challenges.title'), description: t('challenges.description') },
    { to: '/solver', label: t('nav.solver.title'), description: t('nav.solver.description') },
    { to: '/settings', label: t('nav.settings.title'), description: t('nav.settings.description') },
    // { to: '/about', label: t('nav.about.title'), description: t('nav.about.description') },
    { to: 'https://github.com/s-ccy/cubecraft', label: <img src={`${import.meta.env.BASE_URL}github-icon.svg`} alt={t('nav.github.title')} style={{ height: '1.5em', verticalAlign: 'middle' }} />, description: t('nav.github.description'), linkType: "external" },
  ]
  return (
    <div className="app">
      <header className="topbar">
        <span className="brand">CubeCraft</span>
        <nav aria-label={t('nav.main')} className="navbar" onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('a')) {
            const toggle = event.currentTarget.querySelector<HTMLInputElement>('#menu-toggle')
            if (toggle) toggle.checked = false
          }
        }}>
          {/* Hidden checkbox controls the menu state */}
          <input type="checkbox" id="menu-toggle" className="menu-checkbox" />
          
          {/* Label acts as the clickable burger button */}
          <label htmlFor="menu-toggle" className="burger-btn" aria-label="Toggle navigation">
            <span></span>
            <span></span>
            <span></span>
          </label>

          {/* Navigation links */}
          <div className="nav-links">
          {links.map((link) => (
            link.linkType === "external" ? (
              <a key={link.to} href={link.to} target="_blank" rel="noopener noreferrer" title={link.description}>
                {link.label}
              </a>
            ) : (
              <NavLink key={link.to} to={link.to} end={link.to === '/'} title={link.description}>
                {link.label}
              </NavLink>
            )
          ))}
          </div>
        </nav>
      </header>
      <main className="content">
        <Outlet />
        <div hidden={pathname.replace(/\/+$/, '') !== '/challenges'}>
          <ChallengesPage />
        </div>
        <div hidden={pathname.replace(/\/+$/, '') !== '/solver'}>
          <SolverPage />
        </div>
      </main>
      <footer className="site-footer">
        <Link to="/privacy">{t('privacy.title')}</Link>
        <Link to="/about">{t('nav.about.title')}</Link>
      </footer>
    </div>
  )
}

function CodePageRoute() {
  const enabled = useSettings((state) => state.codeFeatureEnabled)
  return enabled ? <CubeCodePage /> : <Navigate to="/" replace />
}

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="learn" element={<LearnPage />} />
          <Route path="learn/:lessonId" element={<LessonPage />} />
          <Route path="techniques" element={<TechniquesPage />} />
          <Route path="challenges" element={null} />
          <Route path="solver" element={null} />
          <Route path="code" element={<CodePageRoute />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
