import type { MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

interface PrivacySection {
  id: string
  title: string
  paragraphs?: string[]
  items?: string[]
}

/** Date the policy text last changed; update it whenever the policy wording changes. */
export const PRIVACY_POLICY_UPDATED = '2026-12-15'

const repositoryUrl = 'https://github.com/s-ccy/cubecraft'

export function PrivacyPage() {
  const { t, i18n } = useTranslation()
  const sections = t('privacy.sections', { returnObjects: true }) as PrivacySection[]
  const updated = new Intl.DateTimeFormat(i18n.resolvedLanguage ?? i18n.language, { dateStyle: 'long', timeZone: 'UTC' })
    .format(new Date(`${PRIVACY_POLICY_UPDATED}T00:00:00Z`))

  // The app uses hash routing, so in-page anchors must scroll manually instead of changing the URL hash.
  function jumpTo(event: MouseEvent<HTMLAnchorElement>, id: string) {
    event.preventDefault()
    const target = document.getElementById(id)
    target?.scrollIntoView?.({ block: 'start' })
    target?.focus({ preventScroll: true })
  }

  return (
    <section className="page privacy-page" aria-labelledby="privacy-title">
      <h1 id="privacy-title">{t('privacy.title')}</h1>
      <p className="muted small">{t('privacy.updated', { date: updated })}</p>
      <p>{t('privacy.intro')}</p>

      <nav className="card" aria-labelledby="privacy-contents">
        <h2 id="privacy-contents">{t('privacy.contents')}</h2>
        <ol>
          {sections.map((section) => (
            <li key={section.id}>
              <a href={`#privacy-${section.id}`} onClick={(event) => jumpTo(event, `privacy-${section.id}`)}>{section.title}</a>
            </li>
          ))}
        </ol>
      </nav>

      {sections.map((section) => (
        <section key={section.id} className="card" id={`privacy-${section.id}`} aria-labelledby={`privacy-${section.id}-title`} tabIndex={-1}>
          <h2 id={`privacy-${section.id}-title`}>{section.title}</h2>
          {section.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          {section.items && (
            <ul>
              {section.items.map((item) => <li key={item}>{item}</li>)}
            </ul>
          )}
          {section.id === 'storage' && <p>{t('challenges.privacyStorage')}</p>}
          {section.id === 'storage' && <p>{t('challenges.customPrivacy')}</p>}
        </section>
      ))}

      <div className="card">
        <h2>{t('privacy.linksTitle')}</h2>
        <ul>
          <li>
            <a href={`${repositoryUrl}/issues`} target="_blank" rel="noopener noreferrer">
              {t('privacy.issuesLink')} (<bdi dir="ltr">github.com/s-ccy/cubecraft/issues</bdi>)
            </a>
          </li>
          <li>
            <a href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener noreferrer">
              {t('privacy.githubPrivacyLink')}
            </a>
          </li>
        </ul>
      </div>

      <div className="button-row">
        <Link className="button" to="/about">{t('privacy.backAbout')}</Link>
        <Link className="button primary" to="/">{t('about.backDashboard')}</Link>
      </div>
    </section>
  )
}
