import { useTranslation } from 'react-i18next'
import { Link, Navigate, useParams } from 'react-router'
import { LESSONS } from '../../data/learn'
import { LessonDemo } from './LessonDemo'

interface LessonSection {
  heading: string
  paragraphs?: string[]
  items?: string[]
}

function LessonNav({ previousId, nextId, position, total }: {
  previousId?: string
  nextId?: string
  position: number
  total: number
}) {
  const { t } = useTranslation()
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' })
  return (
    <nav className="lesson-nav" aria-label={t('learn.ui.title')}>
      <div className="button-row">
        {previousId ? (
          <Link className="button" to={`/learn/${previousId}`} onClick={scrollToTop}>
            {t('learn.ui.previous')}
          </Link>
        ) : (
          <span className="button" aria-disabled="true">
            {t('learn.ui.previous')}
          </span>
        )}
        <Link className="button" to="/learn">
          {t('learn.ui.backToLearn')}
        </Link>
        <Link className="button" to="/">
          {t('learn.ui.backToDashboard')}
        </Link>
        {nextId ? (
          <Link className="button primary" to={`/learn/${nextId}`} onClick={scrollToTop}>
            {t('learn.ui.next')}
          </Link>
        ) : (
          <span className="button" aria-disabled="true">
            {t('learn.ui.next')}
          </span>
        )}
      </div>
      <progress
        className="lesson-progress"
        value={position}
        max={total}
        aria-label={t('learn.ui.progressLabel')}
      />
      <p className="muted small">{t('learn.ui.lessonCount', { current: position, total })}</p>
    </nav>
  )
}

export function LessonPage() {
  const { t } = useTranslation()
  const { lessonId } = useParams()
  const index = LESSONS.findIndex((lesson) => lesson.id === lessonId)

  if (index === -1) {
    return <Navigate to="/learn" replace />
  }

  const lesson = LESSONS[index]
  const previousId = index > 0 ? LESSONS[index - 1].id : undefined
  const nextId = index < LESSONS.length - 1 ? LESSONS[index + 1].id : undefined
  const sections = t(`learn.lessons.${lesson.id}.sections`, { returnObjects: true }) as LessonSection[]

  return (
    <article className="page lesson">
      <LessonNav previousId={previousId} nextId={nextId} position={index + 1} total={LESSONS.length} />
      <h1>{t(`learn.lessons.${lesson.id}.title`)}</h1>
      <p className="muted">{t(`learn.lessons.${lesson.id}.summary`)}</p>

      {sections.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs?.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {section.items && (
            <ul>
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {lesson.demos.map((demo) => (
        <LessonDemo key={demo.id} lessonId={lesson.id} demo={demo} />
      ))}

      <LessonNav previousId={previousId} nextId={nextId} position={index + 1} total={LESSONS.length} />
    </article>
  )
}
