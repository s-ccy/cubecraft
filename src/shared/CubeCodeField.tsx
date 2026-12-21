import { memo, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { decodeCubeCode, encodeCubeCode } from '../core/cube/code'

export const CubeCodeField = memo(function CubeCodeField({ facelets }: { facelets: string }) {
  const { t } = useTranslation()
  const code = useMemo(() => encodeCubeCode(facelets), [facelets])
  const valid = useMemo(() => decodeCubeCode(code).ok, [code])
  const [copied, setCopied] = useState<string>()
  const [copyError, setCopyError] = useState<string>()

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(code)
      setCopyError(undefined)
    } catch (error) {
      setCopyError(error instanceof Error ? error.message : String(error))
    }
  }

  return (
    <div className="cube-code-field">
      <label>{t('cubeCode.current')}
        <input type="text" readOnly value={code} dir="ltr" spellCheck={false} aria-invalid={!valid}
          onFocus={(event) => event.currentTarget.select()} />
      </label>
      <div className="button-row">
        <button type="button" onClick={() => void copy()}>{t('cubeCode.copy')}</button>
        <span className="small">{t(valid ? 'cubeCode.valid' : 'cubeCode.invalid')}</span>
        {copied === code && <span role="status">{t('cubeCode.copied')}</span>}
      </div>
      {copyError && <p role="alert">{t('cubeCode.copyError', { message: copyError })}</p>}
    </div>
  )
})
