/**
 * Localisation registry.
 *
 * To add a language:
 *   1. Copy all JSON files in src/locales/en to src/locales/<code> and translate the values.
 *      Keep every key and array length the same as English; the i18n unit test reports any missing key.
 *   2. Add an entry to LANGUAGES below with the language's own name.
 *
 * Each JSON file is picked up automatically, so no other code needs to change.
 */

export interface LanguageInfo {
  /** BCP 47 code, also the name of the folder under src/locales. */
  code: string
  /** Name shown in the language picker, written in that language. */
  name: string
}

export const LANGUAGES: readonly LanguageInfo[] = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'zh-TW', name: '正體中文' },
  { code: 'zh-CN', name: '简体中文' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'ru', name: 'Русский' },
  { code: 'ja', name: '日本語' },
  { code: 'ko', name: '한국어' },
  { code: 'ar', name: 'العربية' },
]

export const DEFAULT_LANGUAGE = 'en'

/** Value stored in settings when the user wants the browser's language. */
export const AUTO_LANGUAGE = 'auto'

const modules = import.meta.glob<Record<string, unknown>>('./*/*.json', {
  eager: true,
  import: 'default',
})

/**
 * Builds each language's translation tree. translation.json supplies the top-level keys, and any
 * other file in the folder (such as learn.json) becomes a section named after the file.
 */
function buildTranslation(files: [string, Record<string, unknown>][]): Record<string, unknown> {
  const translation: Record<string, unknown> = {}
  for (const [name, data] of files) {
    if (name === 'translation') Object.assign(translation, data)
    else translation[name] = data
  }
  return translation
}

const filesByLanguage = new Map<string, [string, Record<string, unknown>][]>()
for (const [path, data] of Object.entries(modules)) {
  const [, code, file] = path.split('/')
  const files = filesByLanguage.get(code) ?? []
  files.push([file.replace(/\.json$/, ''), data])
  filesByLanguage.set(code, files)
}

export const resources: Record<string, { translation: Record<string, unknown> }> = Object.fromEntries(
  [...filesByLanguage].map(([code, files]) => [code, { translation: buildTranslation(files) }]),
)

/**
 * Picks the language to use. An explicit supported preference wins. Otherwise the browser's
 * locales are tried in order, matching exact codes first, then Chinese scripts/regions or
 * the base language. Unqualified Chinese defaults to Simplified Chinese. Falls back to English.
 */
export function resolveLanguage(preference: string, browserLocales: readonly string[] = []): string {
  const supported = LANGUAGES.map((language) => language.code)

  for (const locale of [preference, ...browserLocales]) {
    const exact = supported.find((code) => code.toLowerCase() === locale.toLowerCase())
    if (exact) return exact
    const parts = locale.toLowerCase().split('-')
    const base = parts[0]
    if (base === 'zh') {
      if (parts.includes('hant')) return 'zh-TW'
      if (parts.includes('hans')) return 'zh-CN'
      return parts.some((part) => ['tw', 'hk', 'mo'].includes(part)) ? 'zh-TW' : 'zh-CN'
    }
    const byBase = supported.find((code) => code.split('-')[0].toLowerCase() === base)
    if (byBase) return byBase
  }
  return DEFAULT_LANGUAGE
}
