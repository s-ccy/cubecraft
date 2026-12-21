import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  assignFacePattern,
  FACE_NUMBERS,
  FACE_PATTERNS,
  useSettings,
  type AnimationSpeed,
  type CubeDisplayMode,
  type FacePattern,
  type Theme,
} from '../../app/settingsStore'
import { FACES, type FaceLetter } from '../../core/cube/facelets'
import { AUTO_LANGUAGE, LANGUAGES } from '../../locales'
import { FaceDrawingEditor } from './FaceDrawingEditor'
import { autoColorName, displayName } from '../../shared/displayNames'

const THEMES: Theme[] = ['system', 'light', 'dark']
const SPEEDS: AnimationSpeed[] = ['slow', 'normal', 'fast', 'veryFast']
const DISPLAY_MODES: CubeDisplayMode[] = ['colors', 'patterns', 'numbers', 'words', 'drawings', 'images']
const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ['image/bmp', 'image/gif', 'image/png', 'image/jpeg', 'image/jpg', 'image/x-ms-bmp']
const ALLOWED_IMAGE_EXTENSIONS = ['bmp', 'gif', 'png', 'jpg', 'jpeg']
const IMAGE_SIZE = 256

interface ColorControlProps {
  label: string
  value: string
  onChange: (value: string) => void
}

function ColorControl({ label, value, onChange }: ColorControlProps) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState(value)
  const valid = /^#[\da-f]{6}$/i.test(draft)

  return (
    <div className="face-color-control">
      <label className="color-control">
        {label}
        <input
          type="color"
          value={value}
          aria-label={label}
          onChange={(event) => {
            setDraft(event.target.value)
            onChange(event.target.value)
          }}
        />
      </label>
      <label className="hex-control">
        {t('settings.cubeDisplay.hexCode')}
        <input
          type="text"
          dir="ltr"
          value={draft}
          maxLength={7}
          spellCheck={false}
          aria-label={`${label} — ${t('settings.cubeDisplay.hexCode')}`}
          aria-invalid={!valid}
          onChange={(event) => {
            const next = event.target.value
            setDraft(next)
            if (/^#[\da-f]{6}$/i.test(next)) onChange(next)
          }}
          onBlur={() => {
            if (!/^#[\da-f]{6}$/i.test(draft)) setDraft(value)
          }}
        />
      </label>
    </div>
  )
}

function NameControl({ label, value, onChange }: ColorControlProps) {
  const { t } = useTranslation()
  const [invalidDraft, setInvalidDraft] = useState<string | null>(null)
  const valid = invalidDraft === null
  return (
    <label className="face-picker-label">
      {label}
      <input
        type="text"
        dir="auto"
        required
        value={invalidDraft ?? value}
        aria-invalid={!valid}
        onChange={(event) => {
          const next = event.target.value
          if (next.trim()) {
            setInvalidDraft(null)
            onChange(next)
          } else {
            setInvalidDraft(next)
          }
        }}
        onBlur={() => setInvalidDraft(null)}
      />
      {!valid && <span className="error" role="alert">{t('settings.cubeDisplay.nameRequired')}</span>}
    </label>
  )
}

function prepareImage(file: File, backgroundColor: string): Promise<string> {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  const hasAllowedType = ALLOWED_IMAGE_TYPES.includes(file.type)
  const hasAllowedExtension = ALLOWED_IMAGE_EXTENSIONS.includes(extension)
  const typeIsUnknown = file.type === '' || file.type === 'application/octet-stream'
  if (!hasAllowedType && !(typeIsUnknown && hasAllowedExtension)) return Promise.reject(new Error('type'))
  if (file.size > MAX_IMAGE_BYTES) return Promise.reject(new Error('size'))

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      try {
        const canvas = document.createElement('canvas')
        canvas.width = IMAGE_SIZE
        canvas.height = IMAGE_SIZE
        const context = canvas.getContext('2d')
        if (!context) throw new Error('decode')

        context.fillStyle = backgroundColor
        context.fillRect(0, 0, IMAGE_SIZE, IMAGE_SIZE)
        const scale = Math.max(IMAGE_SIZE / image.naturalWidth, IMAGE_SIZE / image.naturalHeight)
        const width = image.naturalWidth * scale
        const height = image.naturalHeight * scale
        context.drawImage(image, (IMAGE_SIZE - width) / 2, (IMAGE_SIZE - height) / 2, width, height)
        resolve(canvas.toDataURL('image/png'))
      } catch {
        reject(new Error('decode'))
      }
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('decode'))
    }
    image.src = url
  })
}

export function SettingsPage() {
  const { t, i18n } = useTranslation()
  const theme = useSettings((s) => s.theme)
  const setTheme = useSettings((s) => s.setTheme)
  const speed = useSettings((s) => s.animationSpeed)
  const setSpeed = useSettings((s) => s.setAnimationSpeed)
  const language = useSettings((s) => s.language)
  const setLanguage = useSettings((s) => s.setLanguage)
  const codeFeatureEnabled = useSettings((s) => s.codeFeatureEnabled)
  const setCodeFeatureEnabled = useSettings((s) => s.setCodeFeatureEnabled)
  const appearance = useSettings((s) => s.cubeAppearance)
  const setCubeAppearance = useSettings((s) => s.setCubeAppearance)
  const [selectedFace, setSelectedFace] = useState<FaceLetter>('U')
  const [imageError, setImageError] = useState('')
  const resetCubeAppearance = useSettings((s) => s.resetCubeAppearance)
  const [confirmingReset, setConfirmingReset] = useState(false)
  const [resetStatus, setResetStatus] = useState('')

  function confirmReset() {
    resetCubeAppearance()
    setSelectedFace('U')
    setImageError('')
    setConfirmingReset(false)
    setResetStatus(t('settings.cubeDisplay.reset.done'))
  }

  const faceName = t(`solver.faces.${selectedFace}`)

  function updateFaceColor(face: FaceLetter, color: string) {
    setCubeAppearance({ ...appearance, faceColors: { ...appearance.faceColors, [face]: color } })
  }

  function updateName(field: 'faceColorNames' | 'faceDrawingNames' | 'faceImageNames', face: FaceLetter, name: string | null) {
    setCubeAppearance({ ...appearance, [field]: { ...appearance[field], [face]: name } })
  }

  function updatePatternColor(face: FaceLetter, color: string) {
    setCubeAppearance({ ...appearance, patternColors: { ...appearance.patternColors, [face]: color } })
  }

  function updateFacePattern(face: FaceLetter, pattern: FacePattern) {
    setCubeAppearance({ ...appearance, facePatterns: assignFacePattern(appearance.facePatterns, face, pattern) })
  }

  function updateFaceLabel(face: FaceLetter, label: string) {
    setCubeAppearance({ ...appearance, faceLabels: { ...appearance.faceLabels, [face]: label } })
  }

  function updateDrawing(face: FaceLetter, drawing: string | null) {
    setCubeAppearance({ ...appearance, faceDrawings: { ...appearance.faceDrawings, [face]: drawing } })
  }

  async function uploadImage(file: File | undefined, face: FaceLetter) {
    if (!file) return
    setImageError('')
    try {
      const image = await prepareImage(file, appearance.faceColors[face])
      const current = useSettings.getState()
      current.setCubeAppearance({
        ...current.cubeAppearance,
        faceImages: { ...current.cubeAppearance.faceImages, [face]: image },
      })
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'decode'
      setImageError(`settings.cubeDisplay.imageErrors.${reason}`)
    }
  }

  return (
    <section className="page">
      <h1>{t('settings.title')}</h1>

      <div className="card settings">
        <fieldset>
          <legend>{t('settings.theme')}</legend>
          {THEMES.map((value) => (
            <label key={value} className="option">
              <input type="radio" name="theme" value={value} checked={theme === value} onChange={() => setTheme(value)} />
              {t(`settings.themes.${value}`)}
            </label>
          ))}
        </fieldset>

        <fieldset>
          <legend>{t('settings.speed')}</legend>
          {SPEEDS.map((value) => (
            <label key={value} className="option">
              <input type="radio" name="speed" value={value} checked={speed === value} onChange={() => setSpeed(value)} />
              {t(`settings.speeds.${value}`)}
            </label>
          ))}
        </fieldset>

        <fieldset>
          <legend>{t('settings.language')}</legend>
          <label className="option">
            <input type="radio" name="language" value={AUTO_LANGUAGE} checked={language === AUTO_LANGUAGE} onChange={() => setLanguage(AUTO_LANGUAGE)} />
            {t('settings.languageAuto')}
          </label>
          {LANGUAGES.map((option) => (
            <label key={option.code} className="option" lang={option.code}>
              <input type="radio" name="language" value={option.code} checked={language === option.code} onChange={() => setLanguage(option.code)} />
              <bdi>{option.name}</bdi>
            </label>
          ))}
        </fieldset>

        <fieldset>
          <legend>{t('settings.advanced.title')}</legend>
          <p className="muted">{t('settings.advanced.description')}</p>
          <label className="option">
            <input
              type="checkbox"
              checked={codeFeatureEnabled}
              onChange={(event) => setCodeFeatureEnabled(event.target.checked)}
            />
            {t('settings.advanced.codeFeature')}
          </label>
        </fieldset>

        <fieldset>
          <legend>{t('settings.cubeDisplay.title')}</legend>
          <p className="muted">{t('settings.cubeDisplay.description')}</p>
          {DISPLAY_MODES.map((mode) => (
            <label key={mode} className="option">
              <input
                type="radio"
                name="cubeDisplayMode"
                value={mode}
                checked={appearance.mode === mode}
                onChange={() => setCubeAppearance({ ...appearance, mode })}
              />
              <span>
                <strong>{t(`settings.cubeDisplay.modes.${mode}`)}</strong>
                {' — '}
                {t(`settings.cubeDisplay.modeDescriptions.${mode}`)}
              </span>
            </label>
          ))}

          <label className="face-picker-label">
            {t('settings.cubeDisplay.editFace')}
            <select
              value={selectedFace}
              onChange={(event) => {
                setSelectedFace(event.target.value as FaceLetter)
                setImageError('')
              }}
            >
              {FACES.map((face) => (
                <option key={face} value={face}>{t(`solver.faces.${face}`)} ({face})</option>
              ))}
            </select>
          </label>

          {appearance.mode === 'colors' && (
            <div className="face-appearance-options">
              <ColorControl
                key={`face-color-${selectedFace}`}
                label={t('settings.cubeDisplay.faceColor', { face: faceName })}
                value={appearance.faceColors[selectedFace]}
                onChange={(color) => updateFaceColor(selectedFace, color)}
              />
              <label className="face-picker-label">
                {t('settings.cubeDisplay.colorNameMode')}
                <select
                  value={appearance.faceColorNames[selectedFace] === null ? 'auto' : 'custom'}
                  onChange={(event) => updateName('faceColorNames', selectedFace,
                    event.target.value === 'auto' ? null : autoColorName(selectedFace, appearance, t, i18n.resolvedLanguage))}
                >
                  <option value="auto">{t('settings.cubeDisplay.autoName')}</option>
                  <option value="custom">{t('settings.cubeDisplay.customName')}</option>
                </select>
              </label>
              {appearance.faceColorNames[selectedFace] === null ? (
                <p>{t('settings.cubeDisplay.generatedName', { name: autoColorName(selectedFace, appearance, t, i18n.resolvedLanguage) })}</p>
              ) : (
                <NameControl
                  key={`color-name-${selectedFace}`}
                  label={t('settings.cubeDisplay.colorName')}
                  value={appearance.faceColorNames[selectedFace]}
                  onChange={(name) => updateName('faceColorNames', selectedFace, name)}
                />
              )}
            </div>
          )}

          {appearance.mode === 'patterns' && (
            <div className="face-appearance-options">
              <label className="face-picker-label">
                {t('settings.cubeDisplay.pattern', { face: faceName })}
                <select
                  value={appearance.facePatterns[selectedFace]}
                  onChange={(event) => updateFacePattern(selectedFace, event.target.value as FacePattern)}
                >
                  {FACE_PATTERNS.map((pattern) => (
                    <option
                      key={pattern}
                      value={pattern}
                    >
                      {t(`settings.cubeDisplay.patterns.${pattern}`)}
                    </option>
                  ))}
                </select>
              </label>
              <ColorControl
                key={`pattern-base-${selectedFace}`}
                label={t('settings.cubeDisplay.faceColor', { face: faceName })}
                value={appearance.faceColors[selectedFace]}
                onChange={(color) => updateFaceColor(selectedFace, color)}
              />
              <ColorControl
                key={`pattern-ink-${selectedFace}`}
                label={t('settings.cubeDisplay.patternColor', { face: faceName })}
                value={appearance.patternColors[selectedFace]}
                onChange={(color) => updatePatternColor(selectedFace, color)}
              />
            </div>
          )}

          {appearance.mode === 'numbers' && (
            <div>
              <p>{t('settings.cubeDisplay.numberExplanation')}</p>
              <ul className="face-number-list">
                {FACES.map((face) => (
                  <li key={face}>{t(`solver.faces.${face}`)}: {FACE_NUMBERS[face]}</li>
                ))}
              </ul>
            </div>
          )}

          {appearance.mode === 'words' && (
            <label className="face-picker-label">
              {t('settings.cubeDisplay.faceWord', { face: faceName })}
              <textarea
                dir="auto"
                value={appearance.faceLabels[selectedFace]}
                onChange={(event) => updateFaceLabel(selectedFace, event.target.value)}
              />
            </label>
          )}

          {appearance.mode === 'drawings' && (
            <div className="face-appearance-options">
              <NameControl
                key={`drawing-name-${selectedFace}`}
                label={t('settings.cubeDisplay.artworkName')}
                value={displayName(selectedFace, appearance, t, i18n.resolvedLanguage)}
                onChange={(name) => updateName('faceDrawingNames', selectedFace, name)}
              />
              <p>{t('settings.cubeDisplay.drawingDescription', { face: faceName })}</p>
              <FaceDrawingEditor
                value={appearance.faceDrawings[selectedFace]}
                backgroundColor={appearance.faceColors[selectedFace]}
                onChange={(drawing) => updateDrawing(selectedFace, drawing)}
              />
            </div>
          )}

          {appearance.mode === 'images' && (
            <div className="face-appearance-options">
              <NameControl
                key={`image-name-${selectedFace}`}
                label={t('settings.cubeDisplay.artworkName')}
                value={displayName(selectedFace, appearance, t, i18n.resolvedLanguage)}
                onChange={(name) => updateName('faceImageNames', selectedFace, name)}
              />
              <label className="face-picker-label">
                {t('settings.cubeDisplay.uploadImage', { face: faceName })}
                <input
                  type="file"
                  accept="image/bmp,image/gif,image/png,image/jpeg,.bmp,.gif,.png,.jpg,.jpeg"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    event.target.value = ''
                    void uploadImage(file, selectedFace)
                  }}
                />
              </label>
              {imageError && <p className="notice error" role="alert">{t(imageError)}</p>}
              <p className="muted small">{t('settings.cubeDisplay.imageDescription')}</p>
              {appearance.faceImages[selectedFace] && (
                <div className="uploaded-face-image">
                  <img src={appearance.faceImages[selectedFace] ?? ''} alt={t('settings.cubeDisplay.imagePreview', { face: faceName })} />
                  <button
                    type="button"
                    onClick={() => setCubeAppearance({
                      ...appearance,
                      faceImages: { ...appearance.faceImages, [selectedFace]: null },
                    })}
                  >
                    {t('settings.cubeDisplay.removeImage')}
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="cube-display-reset">
            <h3>{t('settings.cubeDisplay.reset.title')}</h3>
            <p className="muted small">{t('settings.cubeDisplay.reset.description')}</p>
            {confirmingReset ? (
              <div role="group" aria-labelledby="cube-display-reset-confirm">
                <p id="cube-display-reset-confirm" className="notice">{t('settings.cubeDisplay.reset.confirm')}</p>
                <div className="button-row">
                  <button type="button" className="button danger" onClick={confirmReset}>
                    {t('settings.cubeDisplay.reset.confirmButton')}
                  </button>
                  <button type="button" className="button" onClick={() => setConfirmingReset(false)}>
                    {t('settings.cubeDisplay.reset.cancelButton')}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="button"
                onClick={() => {
                  setResetStatus('')
                  setConfirmingReset(true)
                }}
              >
                {t('settings.cubeDisplay.reset.button')}
              </button>
            )}
            <p className="small" role="status" aria-live="polite">{resetStatus}</p>
          </div>
        </fieldset>
      </div>
    </section>
  )
}
