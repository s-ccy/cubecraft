import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { LESSONS, MODULE_IDS } from '../../data/learn'

export function LearnPage() {
  const { t } = useTranslation()
  return (
    <section className="page">
      <h1>{t('learn.ui.title')}</h1>
      <p className="muted">{t('learn.ui.intro')}</p>
      {MODULE_IDS.map((moduleNumber) => {
        const lessons = LESSONS.filter((lesson) => lesson.module === moduleNumber)
        return (
          <section key={moduleNumber} className="card learn-module" aria-labelledby={`module-${moduleNumber}`}>
            <h2 id={`module-${moduleNumber}`}>
              {t('learn.ui.moduleLabel', { number: moduleNumber })}: {t(`learn.ui.modules.${moduleNumber}`)}
            </h2>
            {moduleNumber >= 5 && (
              <p className="muted">{t(`learn.ui.moduleDescriptions.${moduleNumber}`)}</p>
            )}
            <ol className="learn-lessons">
              {lessons.map((lesson) => (
                <li key={lesson.id}>
                  <Link to={`/learn/${lesson.id}`}>{t(`learn.lessons.${lesson.id}.title`)}</Link>
                  <p className="muted small">{t(`learn.lessons.${lesson.id}.summary`)}</p>
                </li>
              ))}
            </ol>
          </section>
        )
      })}
    </section>
  )
}
