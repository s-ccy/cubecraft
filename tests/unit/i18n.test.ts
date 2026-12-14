import { describe, expect, it } from 'vitest'
import { LANGUAGES, resolveLanguage, resources } from '../../src/locales'

/** Flattens nested objects and arrays into dotted key paths, e.g. "about.features.learn". */
function keyPaths(value: unknown, prefix = ''): string[] {
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]) => keyPaths(child, prefix ? `${prefix}.${key}` : key))
  }
  return [prefix]
}

describe('translations', () => {
  const englishKeys = keyPaths(resources.en.translation).sort()

  it.each(LANGUAGES.map((language) => language.code))('%s has every key that English has', (code) => {
    expect(keyPaths(resources[code].translation).sort()).toEqual(englishKeys)
  })

  it.each(LANGUAGES.map((language) => language.code))('%s preserves interpolation tokens and notation markup', (code) => {
    function checkValues(english: unknown, translated: unknown, path = '') {
      if (typeof english === 'string') {
        expect(typeof translated, path).toBe('string')
        const tokens = (text: string) => text.match(/\{\{[^}]+\}\}|<\/?notation>/g)?.sort() ?? []
        expect(tokens(String(translated)), path).toEqual(tokens(english))
        expect(String(translated).trim().length, path).toBeGreaterThan(0)
      } else if (english && typeof english === 'object') {
        for (const [key, value] of Object.entries(english)) {
          checkValues(value, (translated as Record<string, unknown>)?.[key], `${path}.${key}`)
        }
      }
    }
    checkValues(resources.en.translation, resources[code].translation)
  })
})

describe('resolveLanguage', () => {
  it('uses an explicit supported preference over the browser languages', () => {
    expect(resolveLanguage('es', ['zh-TW'])).toBe('es')
  })

  it('follows the browser language when the preference is auto', () => {
    expect(resolveLanguage('auto', ['es-MX', 'en'])).toBe('es')
    expect(resolveLanguage('auto', ['zh-Hant-HK'])).toBe('zh-TW')
  })

  it.each([
    ['zh-CN', 'zh-CN'],
    ['zh-SG', 'zh-CN'],
    ['zh-Hans', 'zh-CN'],
    ['zh-Hans-TW', 'zh-CN'],
    ['zh-Hant-CN', 'zh-TW'],
    ['zh-HK', 'zh-TW'],
    ['zh-MO', 'zh-TW'],
    ['zh', 'zh-CN'],
    ['fr-CA', 'fr'],
    ['de-AT', 'de'],
    ['ru-RU', 'ru'],
    ['ja-JP', 'ja'],
    ['ko-KR', 'ko'],
    ['ar-EG', 'ar'],
  ])('resolves browser locale %s to %s', (locale, expected) => {
    expect(resolveLanguage('auto', [locale])).toBe(expected)
  })

  it('normalizes explicit regional preferences before checking browser languages', () => {
    expect(resolveLanguage('zh-hans', ['zh-TW'])).toBe('zh-CN')
    expect(resolveLanguage('FR-ca', ['ar-EG'])).toBe('fr')
  })

  it('falls back to English for unsupported languages', () => {
    expect(resolveLanguage('auto', ['pt-BR'])).toBe('en')
    expect(resolveLanguage('auto', [])).toBe('en')
  })
})
