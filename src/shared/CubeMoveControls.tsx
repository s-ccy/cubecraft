import { useTranslation } from 'react-i18next'
import { FACES } from '../core/cube/facelets'
import { formatMove, type Move } from '../core/cube/moves'

const TURN_AMOUNTS = [1, 3, 2] as const

export function CubeMoveControls({ disabled, onMove }: { disabled: boolean; onMove: (move: Move) => void }) {
  const { t } = useTranslation()
  return (
    <div className="challenge-move-grid" role="group" aria-label={t('challenges.moveControls')} dir="ltr">
      {FACES.flatMap((face) => TURN_AMOUNTS.map((amount) => {
        const move = { face, amount }
        return <button type="button" key={formatMove(move)} disabled={disabled}
          onClick={() => onMove(move)}>{formatMove(move)}</button>
      }))}
    </div>
  )
}
