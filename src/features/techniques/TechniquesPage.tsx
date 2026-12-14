import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SOLVED_FACELETS } from '../../core/cube/facelets'
import { formatAlgorithm } from '../../core/cube/moves'
import { useCubePlayback } from '../../app/useCubePlayback'
import { CubeView } from '../../three/CubeView'
import { TECHNIQUES, type TechniqueCategory } from '../../data/techniques'
import { createTechniqueDemos, type TechniqueDemoVariant } from '../../data/techniqueDemos'
import { PlaybackControls } from '../playback/PlaybackControls'

type Filter = 'all' | TechniqueCategory

const FILTERS: Filter[] = ['all', 'basics', 'oll', 'pll']
const DEMO_VARIANTS: TechniqueDemoVariant[] = ['standard', 'inverse', 'mirrored', 'upsideDown']

export function TechniquesPage() {
  const { t } = useTranslation()
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(TECHNIQUES[0].id)
  const [demoVariant, setDemoVariant] = useState<TechniqueDemoVariant>('standard')
  const playback = useCubePlayback(SOLVED_FACELETS)

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return TECHNIQUES.filter((technique) => {
      if (filter !== 'all' && technique.category !== filter) return false
      if (!q) return true
      const name = t(`techniques.items.${technique.id}.name`).toLowerCase()
      return name.includes(q) || technique.algorithm.toLowerCase().includes(q)
    })
  }, [filter, query, t])

  const selected = TECHNIQUES.find((technique) => technique.id === selectedId) ?? TECHNIQUES[0]
  const demos = useMemo(() => createTechniqueDemos(selected.algorithm), [selected.algorithm])
  const demo = demos.find((variant) => variant.id === demoVariant) ?? demos[0]
  const moves = demo.moves
  const { load } = playback

  useEffect(() => {
    load(demo.startState, moves)
  }, [demo, load, moves])

  function selectTechnique(id: string) {
    setSelectedId(id)
  }

  return (
    <section className="page">
      <h1>{t('techniques.title')}</h1>
      <p>{t('techniques.intro')}</p>

      <div className="techniques-layout">
        <div className="card techniques-filters">
          <input
            type="search"
            dir="auto"
            className="search"
            placeholder={t('techniques.search')}
            aria-label={t('techniques.search')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="chips" role="group">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                className={`chip${filter === f ? ' selected' : ''}`}
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? t('techniques.filterAll') : t(`techniques.categories.${f}`)}
              </button>
            ))}
          </div>

          {visible.length === 0 && <p className="muted">{t('techniques.noResults')}</p>}
          <ul className="technique-list">
            {visible.map((technique) => (
              <li key={technique.id}>
                <button
                  type="button"
                  className={`technique-item${technique.id === selected.id ? ' selected' : ''}`}
                  onClick={() => selectTechnique(technique.id)}
                >
                  <strong>{t(`techniques.items.${technique.id}.name`)}</strong>
                  <span className="muted small">{t(`techniques.categories.${technique.category}`)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="card techniques-details">
          <h2>{t(`techniques.items.${selected.id}.name`)}</h2>
          <p>{t(`techniques.items.${selected.id}.description`)}</p>
          <dl className="technique-guidance">
            <div>
              <dt>{t('techniques.use')}</dt>
              <dd>{t(`techniques.items.${selected.id}.use`)}</dd>
            </div>
            <div>
              <dt>{t('techniques.tip')}</dt>
              <dd>{t(`techniques.items.${selected.id}.tip`)}</dd>
            </div>
            <div>
              <dt>{t('techniques.watchOut')}</dt>
              <dd>{t(`techniques.items.${selected.id}.watchOut`)}</dd>
            </div>
          </dl>
          <h3>{t('techniques.demoTitle')}</h3>
          <p>{t('techniques.demoIntro')}</p>
          <div className="chips demo-variants" role="group" aria-label={t('techniques.demoTitle')}>
            {DEMO_VARIANTS.map((variant) => (
              <button
                key={variant}
                type="button"
                className={`chip${demoVariant === variant ? ' selected' : ''}`}
                aria-pressed={demoVariant === variant}
                onClick={() => setDemoVariant(variant)}
              >
                {t(`techniques.demoVariants.${variant}.name`)}
              </button>
            ))}
          </div>
          <p className="muted">{t(`techniques.demoVariants.${demo.id}.description`, {
            name: t(`techniques.items.${selected.id}.name`),
          })}</p>
          <p className="muted small">{t('techniques.algorithm')}</p>
          <p className="algorithm">{formatAlgorithm(demo.moves)}</p>
          <CubeView ref={playback.viewRef} facelets={playback.state} />
          <PlaybackControls playback={playback} />
        </div>
      </div>
    </section>
  )
}
