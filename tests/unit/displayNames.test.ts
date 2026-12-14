import { describe, expect, it } from 'vitest'
import { DEFAULT_CUBE_APPEARANCE } from '../../src/app/settingsStore'
import { displayName } from '../../src/shared/displayNames'
import { createInstance } from 'i18next'
import { LANGUAGES, resources } from '../../src/locales'

const t = (key: string) => key

describe('display names', () => {
  it('uses the colour, rather than the face direction, in the selected language', () => {
    expect(displayName('R', DEFAULT_CUBE_APPEARANCE, t)).toBe('Red')
    expect(displayName('R', DEFAULT_CUBE_APPEARANCE, t, 'fr')).toBe('Rouge')
  })

  it('distinguishes close colours by shade in every supported language', async () => {
    const appearance = {
      ...DEFAULT_CUBE_APPEARANCE,
      faceColors: { ...DEFAULT_CUBE_APPEARANCE.faceColors, R: '#c01120', F: '#690000' },
    }
    const i18n = createInstance()
    await i18n.init({ resources, lng: 'en', interpolation: { escapeValue: false } })
    for (const { code } of LANGUAGES) {
      await i18n.changeLanguage(code)
      const bright = displayName('R', appearance, i18n.t, code)
      const dark = displayName('F', appearance, i18n.t, code)
      expect(bright).not.toBe(dark)
      expect(bright).not.toContain('settings.cubeDisplay')
      expect(dark).not.toContain('settings.cubeDisplay')
      if (code === 'en') {
        expect(bright).toBe('Bright Red')
        expect(dark).toBe('Dark Red')
      }
    }
  })

  it('uses hex codes and face names when shades or colours are identical', () => {
    const appearance = {
      ...DEFAULT_CUBE_APPEARANCE,
      faceColors: { ...DEFAULT_CUBE_APPEARANCE.faceColors, R: '#c00000', F: '#c00000' },
    }
    expect(displayName('R', appearance, t)).toContain('#C00000, solver.faces.R')
    expect(displayName('F', appearance, t)).toContain('#C00000, solver.faces.F')
  })

  it('uses custom names unchanged and separate names for artwork modes', () => {
    const appearance = {
      ...DEFAULT_CUBE_APPEARANCE,
      faceColorNames: { ...DEFAULT_CUBE_APPEARANCE.faceColorNames, U: 'Cherry 🍒' },
      faceDrawingNames: { ...DEFAULT_CUBE_APPEARANCE.faceDrawingNames, U: 'Sketch' },
      faceImageNames: { ...DEFAULT_CUBE_APPEARANCE.faceImageNames, U: 'Photo' },
    }
    expect(displayName('U', appearance, t, 'fr')).toBe('Cherry 🍒')
    expect(displayName('U', { ...appearance, mode: 'drawings' }, t)).toBe('Sketch')
    expect(displayName('U', { ...appearance, mode: 'images' }, t)).toBe('Photo')
    expect(displayName('R', { ...appearance, mode: 'images' }, t)).toBe('settings.cubeDisplay.artworkDefaults.R')
  })

  it('uses pattern and word identities in their respective modes', () => {
    expect(displayName('U', { ...DEFAULT_CUBE_APPEARANCE, mode: 'patterns' }, t)).toBe('settings.cubeDisplay.patterns.stripes')
    expect(displayName('U', { ...DEFAULT_CUBE_APPEARANCE, mode: 'words' }, t)).toBe('Top')
  })
})
