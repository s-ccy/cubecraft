import { useEffect, useMemo, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { useCubePlayback } from '../../app/useCubePlayback'
import { SOLVED_FACELETS } from '../../core/cube/facelets'
import { applyAlgorithm, invertAlgorithm, parseAlgorithm, formatMove, type Move } from '../../core/cube/moves'
import { CubeView } from '../../three/CubeView'
import type { CubeHighlight } from '../../three/CubeRenderer'
import { PlaybackControls } from '../playback/PlaybackControls'
import type { LessonDemo as LessonDemoDef } from '../../data/learn'

interface LessonDemoProps {
  lessonId: string
  demo: LessonDemoDef
}

/** Describes one move in words, using the localised face names. */
function describeMove(move: Move, t: TFunction): string {
  const face = t(`learn.ui.faceNames.${move.face}`)
  if (move.amount === 1) return t('learn.ui.describe.clockwise', { face })
  if (move.amount === 3) return t('learn.ui.describe.counterClockwise', { face })
  return t('learn.ui.describe.half', { face })
}

/**
 * Interactive demonstration for a lesson, with a visual cube and a text explanation.
 * The visual mode reuses the shared playback controls, so behaviour matches Techniques.
 */
export function LessonDemo({ lessonId, demo }: LessonDemoProps) {
  const { t } = useTranslation()
  const [mode, setMode] = useState<'visual' | 'text'>('visual')
  const playback = useCubePlayback(SOLVED_FACELETS)
  const moves = useMemo(() => parseAlgorithm(demo.moves), [demo.moves])
  const start = useMemo(
    () => demo.startFromCase ? applyAlgorithm(SOLVED_FACELETS, invertAlgorithm(moves)) : SOLVED_FACELETS,
    [demo.startFromCase, moves],
  )
  const { load } = playback
  const highlight: CubeHighlight | undefined = demo.highlight
  const explanation = demo.explanationKey
    ? t(`learn.lessons.${lessonId}.${demo.explanationKey}`)
    : undefined

  useEffect(() => {
    load(start, moves)
  }, [load, moves, start])

  return (
    <div className="card lesson-demo">
      <div className="lesson-demo-header">
        <h3>{t('learn.ui.demonstration')}</h3>
        <div className="chips" role="group" aria-label={t('learn.ui.demoViewLabel')}>
          <button
            type="button"
            className={`chip${mode === 'visual' ? ' selected' : ''}`}
            aria-pressed={mode === 'visual'}
            onClick={() => setMode('visual')}
          >
            {t('learn.ui.demoVisual')}
          </button>
          <button
            type="button"
            className={`chip${mode === 'text' ? ' selected' : ''}`}
            aria-pressed={mode === 'text'}
            onClick={() => setMode('text')}
          >
            {t('learn.ui.demoText')}
          </button>
        </div>
      </div>
      {explanation && <p className="muted">{explanation}</p>}

      {mode === 'visual' ? (
        <>
          <p className="muted small">
            {moves.length === 0
              ? t('learn.ui.staticDemo')
              : demo.startFromCase ? t('learn.ui.demoCaseIntro') : t('learn.ui.demoIntro')}
          </p>
          {moves.length > 0 ? (
            <p className="muted small">
              <Trans
                i18nKey="learn.ui.demoMoves"
                values={{ moves: moves.map(formatMove).join(' ') }}
                components={{ notation: <bdi dir="ltr" /> }}
              />
            </p>
          ): null}
          <CubeView ref={playback.viewRef} facelets={playback.state} highlight={highlight} />
          {moves.length > 0 && <PlaybackControls playback={playback} />}
          {highlight && <p className="muted small">{t('learn.ui.highlightNote')}</p>}
        </>
      ) : (
        <>
          <p className="algorithm">{moves.map(formatMove).join(' ') || '—'}</p>
          {moves.length === 0 ? (
            <p className="muted">{t('learn.ui.noSteps')}</p>
          ) : (
            <ol className="demo-steps">
              {moves.map((move, i) => (
                <li key={`${i}-${formatMove(move)}`}>{describeMove(move, t)}</li>
              ))}
            </ol>
          )}
        </>
      )}
    </div>
  )
}
