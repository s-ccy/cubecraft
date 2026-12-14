import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { DEFAULT_LANGUAGE, resolveLanguage, resources } from '../locales'
import { useSettings } from './settingsStore'

const resolve = (preference: string) => resolveLanguage(preference, navigator.languages)

void i18n.use(initReactI18next).init({
  resources,
  lng: resolve(useSettings.getState().language),
  fallbackLng: DEFAULT_LANGUAGE,
  interpolation: { escapeValue: false },
})

function updateDocumentLanguage(lng: string) {
  document.documentElement.lang = lng
  document.documentElement.dir = i18n.dir(lng)
}

updateDocumentLanguage(i18n.language)
i18n.on('languageChanged', updateDocumentLanguage)

useSettings.subscribe((state) => {
  const next = resolve(state.language)
  if (next !== i18n.language) void i18n.changeLanguage(next)
})

export default i18n
