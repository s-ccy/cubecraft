import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

export function DashboardPage() {
  const { t } = useTranslation()
  return (
    <section className="page">
      <h1>{t('dashboard.title')}</h1>
      <p className="muted">{t('dashboard.intro')}</p>
      <div className="cards">
        <Link className="card link-card" to="/learn">
          <h2>{t('nav.learn.title')}</h2>
          <p>{t('dashboard.cards.learn')}</p>
        </Link>
        <Link className="card link-card" to="/techniques">
          <h2>{t('nav.techniques.title')}</h2>
          <p>{t('dashboard.cards.techniques')}</p>
        </Link>
        <Link className="card link-card" to="/challenges">
          <h2>{t('challenges.title')}</h2>
          <p>{t('challenges.description')}</p>
        </Link>
        <Link className="card link-card" to="/solver">
          <h2>{t('nav.solver.title')}</h2>
          <p>{t('dashboard.cards.solver')}</p>
        </Link>
        <Link className="card link-card" to="/settings">
          <h2>{t('nav.settings.title')}</h2>
          <p>{t('dashboard.cards.settings')}</p>
        </Link>
        <Link className="card link-card" to="/about">
          <h2>{t('nav.about.title')}</h2>
          <p>{t('dashboard.cards.about')}</p>
        </Link>
      </div>
    </section>
  )
}
