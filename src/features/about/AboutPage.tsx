import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { version } from '../../../package.json'
import reactNotice from '../../../node_modules/react/LICENSE?raw'
import reactDomNotice from '../../../node_modules/react-dom/LICENSE?raw'
import routerNotice from '../../../node_modules/react-router/LICENSE.md?raw'
import threeNotice from '../../../node_modules/three/LICENSE?raw'
import cubeNotice from '../../../node_modules/cubejs/LICENSE?raw'
import zustandNotice from '../../../node_modules/zustand/LICENSE?raw'
import i18nextNotice from '../../../node_modules/i18next/LICENSE?raw'
import reactI18nextNotice from '../../../node_modules/react-i18next/LICENSE?raw'
import capacitorNotice from '../../../node_modules/@capacitor/core/LICENSE?raw'
import capacitorAndroidNotice from '../../../node_modules/@capacitor/android/LICENSE?raw'
import tauriMitNotice from '../../../node_modules/@tauri-apps/cli/LICENSE-MIT?raw'
import tauriApacheNotice from '../../../node_modules/@tauri-apps/cli/LICENSE-APACHE-2.0?raw'
import viteNotice from '../../../node_modules/vite/LICENSE.md?raw'
import typescriptNotice from '../../../node_modules/typescript/LICENSE?raw'
import vitestNotice from '../../../node_modules/vitest/LICENSE.md?raw'
import oxlintNotice from '../../../node_modules/oxlint/LICENSE?raw'

const libraries = [
  { name: 'React', licence: 'MIT', url: 'https://github.com/react/react', notice: reactNotice },
  { name: 'React DOM', licence: 'MIT', url: 'https://github.com/react/react', notice: reactDomNotice },
  { name: 'React Router', licence: 'MIT', url: 'https://github.com/remix-run/react-router', notice: routerNotice },
  { name: 'Three.js', licence: 'MIT', url: 'https://github.com/mrdoob/three.js', notice: threeNotice },
  { name: 'cubejs', licence: 'MIT', url: 'https://github.com/ldez/cubejs', notice: cubeNotice },
  { name: 'Zustand', licence: 'MIT', url: 'https://github.com/pmndrs/zustand', notice: zustandNotice },
  { name: 'i18next', licence: 'MIT', url: 'https://github.com/i18next/i18next', notice: i18nextNotice },
  { name: 'react-i18next', licence: 'MIT', url: 'https://github.com/i18next/react-i18next', notice: reactI18nextNotice },
  { name: 'Capacitor Core', licence: 'MIT', url: 'https://github.com/ionic-team/capacitor', notice: capacitorNotice },
  { name: 'Capacitor Android', licence: 'MIT', url: 'https://github.com/ionic-team/capacitor', notice: capacitorAndroidNotice },
  { name: 'Tauri / Tauri CLI', licence: 'Apache-2.0 OR MIT', url: 'https://github.com/tauri-apps/tauri', notice: `${tauriMitNotice}\n\n${tauriApacheNotice}` },
  { name: 'Vite', licence: 'MIT', url: 'https://github.com/vitejs/vite', notice: viteNotice },
  { name: 'TypeScript', licence: 'Apache-2.0', url: 'https://github.com/microsoft/TypeScript', notice: typescriptNotice },
  { name: 'Vitest', licence: 'MIT', url: 'https://github.com/vitest-dev/vitest', notice: vitestNotice },
  { name: 'Oxlint', licence: 'MIT', url: 'https://github.com/oxc-project/oxc', notice: oxlintNotice },
]

const technologies = [
  { role: 'interface', names: 'React, React DOM, React Router' },
  { role: 'cube', names: 'Three.js, cubejs' },
  { role: 'state', names: 'Zustand, i18next, react-i18next' },
  { role: 'tooling', names: 'TypeScript, Vite, Vitest, Oxlint' },
  { role: 'native', names: 'Tauri 2, Capacitor' },
]

const features = ['learn', 'techniques', 'solver', 'camera', 'appearance', 'languages', 'packaging']
const copyrightYear = new Date().getFullYear()
const repositoryUrl = 'https://github.com/s-ccy/cubecraft'

export function AboutPage() {
  const { t } = useTranslation()
  return (
    <section className="page">
      <h1>{t('about.title')}</h1>
      <p>{t('about.intro')}</p>

      <div className="card">
        <h2>{t('about.applicationTitle')}</h2>
        <dl className="about-metadata">
          <dt>{t('about.name')}</dt>
          <dd><bdi dir="ltr">CubeCraft</bdi></dd>
          <dt>{t('about.author')}</dt>
          <dd><a href="https://github.com/s-ccy" target="_blank" rel="noopener noreferrer"><bdi dir="ltr">s-ccy@github.com</bdi></a></dd>
          <dt>{t('about.version')}</dt>
          <dd><bdi dir="ltr">{version}</bdi></dd>
        </dl>
      </div>

      <div className="card">
        <h2>{t('about.featuresTitle')}</h2>
        <ul>
          {features.map((feature) => <li key={feature}>{t(`about.features.${feature}`)}</li>)}
        </ul>
        <p className="muted small">{t('about.solverNote')}</p>
      </div>

      <div className="card">
        <h2>{t('about.technologyTitle')}</h2>
        <ul>
          {technologies.map(({ role, names }) => (
            <li key={role}>{t(`about.technologyRoles.${role}`)}: <bdi dir="ltr">{names}</bdi></li>
          ))}
        </ul>
        <h3>{t('about.acknowledgementsTitle')}</h3>
        <p>{t('about.acknowledgementsIntro')}</p>
        <ul>
          {libraries.map(({ name, licence, url }) => (
            <li key={name}>
              <a href={url} target="_blank" rel="noopener noreferrer"><bdi dir="ltr">{name}</bdi></a>
              {' — '}<bdi dir="ltr">{licence}</bdi>
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <h2>{t('about.licenceTitle')}</h2>
        <p><strong>{t('about.licenceStatus')}</strong></p>
        <p>{t('about.licenceExplanation')}</p>
        <h3>{t('about.copyrightTitle')}</h3>
        <p><bdi dir="ltr">© {copyrightYear} s-ccy</bdi></p>
        <p>{t('about.thirdPartyCopyright')}</p>
      </div>

      <div className="card">
        <h2>{t('about.sourceTitle')}</h2>
        <p>{t('about.sourceStatus')}</p>
        <a href={repositoryUrl} target="_blank" rel="noopener noreferrer">
          {t('about.sourceLink')} (<bdi dir="ltr">github.com/s-ccy/cubecraft</bdi>)
        </a>
        <h3>{t('about.creditsTitle')}</h3>
        <p>{t('about.credits')}</p>
      </div>

      <div className="card">
        <h2>{t('about.downloadsTitle')}</h2>
        <p>{t('about.downloadsIntro')}</p>
        <ul>
          <li>
            {t('about.downloadsActions')}{' '}
            <a href={`${repositoryUrl}/actions`} target="_blank" rel="noopener noreferrer">
              {t('about.downloadsActionsLink')} (<bdi dir="ltr">github.com/s-ccy/cubecraft/actions</bdi>)
            </a>
          </li>
          <li>
            {t('about.downloadsReleases')}{' '}
            <a href={`${repositoryUrl}/releases`} target="_blank" rel="noopener noreferrer">
              {t('about.downloadsReleasesLink')} (<bdi dir="ltr">github.com/s-ccy/cubecraft/releases</bdi>)
            </a>
          </li>
        </ul>
        <p className="muted small">{t('about.downloadsNote')}</p>
      </div>

      <div className="card">
        <h2>{t('about.signingTitle')}</h2>
        <p><strong>{t('about.signingIntro')}</strong></p>
        <p>
          {t('about.signingAttribution')}{' '}
          (<a href="https://about.signpath.io" target="_blank" rel="noopener noreferrer"><bdi dir="ltr">SignPath.io</bdi></a>,{' '}
          <a href="https://signpath.org" target="_blank" rel="noopener noreferrer"><bdi dir="ltr">SignPath Foundation</bdi></a>)
        </p>
        <p>{t('about.signingRoles')}</p>
        <p>{t('about.signingPrivacy')} <Link to="/privacy">{t('privacy.title')}</Link></p>
      </div>

      <div className="card">
        <h2>{t('privacy.title')}</h2>
        <p>{t('about.privacySummary')}</p>
        <Link className="button" to="/privacy">{t('about.privacyLink')}</Link>
      </div>

      <div className="card">
        <h2>{t('about.noticesTitle')}</h2>
        <p>{t('about.noticesIntro')}</p>
        {libraries.map(({ name, notice }) => (
          <details key={name}>
            <summary><bdi dir="ltr">{name}</bdi> — {t('about.noticeLink')}</summary>
            <pre className="about-notice" dir="ltr" lang="en" tabIndex={0} aria-label={t('about.noticeLabel', { library: name })}>{notice}</pre>
          </details>
        ))}
      </div>

      <div className="button-row">
        <Link className="button primary" to="/">{t('about.backDashboard')}</Link>
      </div>
    </section>
  )
}
