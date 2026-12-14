import { useTranslation } from 'react-i18next'
import type { CubePlayback } from '../../app/useCubePlayback'

interface PlaybackControlsProps {
  playback: CubePlayback
}

/**
 * Play, Pause, Step back, Step forward and Reset for a CubeView. Each button is enabled only
 * when its action can run from the current move index.
 */
export function PlaybackControls({ playback }: PlaybackControlsProps) {
  const { t } = useTranslation()
  const { index, moves, playing, busy } = playback
  const atStart = index === 0
  const atEnd = index >= moves.length
  const idle = !playing && !busy

  return (
    <div className="button-row" role="group" aria-label={t('common.playbackControls')}>
      <button type="button" className="primary" disabled={!idle || atEnd} onClick={playback.play}>
        {t('common.play')}
      </button>
      <button type="button" disabled={!idle || atStart} onClick={playback.reverse}>
        {t('common.reverse')}
      </button>
      <button type="button" disabled={!playing} onClick={playback.pause}>
        {t('common.pause')}
      </button>
      <button type="button" disabled={!idle || atStart} onClick={playback.stepBack}>
        {t('common.stepBack')}
      </button>
      <button type="button" disabled={!idle || atEnd} onClick={playback.stepForward}>
        {t('common.stepForward')}
      </button>
      <button type="button" disabled={playing || (atStart && !busy)} onClick={playback.rewind}>
        {t('common.reset')}
      </button>
    </div>
  )
}
