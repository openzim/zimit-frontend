//import { isInternalDeclaration } from 'typescript';
import type { PiniaPluginContext } from 'pinia'
import { createI18n, type ComposerTranslation } from 'vue-i18n'

// Detect browser language
const simplifiedBrowserLanguage = navigator.language.split('-')[0]

export type Language = {
  code: string
  display: string
  rtl: boolean
}

// Vite-specific instruction to load locales from outside the `ui` folder and
// still bundle them in the application and still be able to lazy-import them
// when needed
const localesFiles = import.meta.glob('../../locales/*.json')

// Add more supported languages here
// Do not mind about ordering, it is done in UI
// If language is RTL, do not forget to also update `rtl_language_codes` constant in `api/src/zimitfrontend/constants.py`
// Some languages below are commented out because they have started but not yet completed (we target close to 100% translated before using the translation)
// Should a language translation level drop after being "published" (uncommented below), we do not remove it from the UI unless its completion level drops
// below 30%.
// You can check this at https://translatewiki.net/w/i.php?title=Special:MessageGroupStats/kiwix-zimit-frontend&suppresscomplete=0#sortable:3=desc
// Display name must be in native language. Display name should start with an upper-character when it fits locale casing.
// It should be provided by the translator under `language` key. If not, you might source proper values from https://w.wiki/C7AQ since Translate Wiki uses IETF codes
export const supportedLanguages: Language[] = [
  //  { code: 'de', display: 'Deutsch', rtl: false },
  { code: 'en', display: 'English', rtl: false },
  { code: 'es', display: 'Español', rtl: false },
  { code: 'fa', display: 'فارسی', rtl: true },
  { code: 'fr', display: 'Français', rtl: false },
  { code: 'he', display: 'עברית', rtl: true },
  { code: 'ia', display: 'Interlingua', rtl: false },
  { code: 'id', display: 'Bahasa Indonesia', rtl: false },
  //  { code: 'ko', display: '한국어', rtl: false },
  //  { code: 'lb', display: 'Lëtzebuergesch', rtl: false },
  //  { code: 'mk', display: 'македонски', rtl: false },
  { code: 'nl', display: 'Nederlands', rtl: false },
  //  { code: 'nb', display: 'norsk bokmål', rtl: false },
  { code: 'ps', display: 'پښتو', rtl: true },
  { code: 'ro', display: 'Română', rtl: false },
  { code: 'sl', display: 'Slovenščina', rtl: false },
  { code: 'tr', display: 'Türkçe', rtl: false },
  //  { code: 'sq', display: 'shqip', rtl: false },
  { code: 'sk', display: 'slovenčina', rtl: false },
  { code: 'sv', display: 'Svenska', rtl: false },
  { code: 'zh-hans', display: '简体中文', rtl: false },
  { code: 'zh-hant', display: '繁體中文', rtl: false }
]

// Check if browser language is supported, otherwise fallback to English
const defaultLanguage: Language =
  supportedLanguages.find((lang) => lang.code == simplifiedBrowserLanguage) ||
  supportedLanguages.find((lang) => lang.code == 'en') ||
  supportedLanguages[0]

const fallbackLocale = 'en'

// Create the i18n system
const i18n = createI18n({
  legacy: false,
  locale: defaultLanguage.code, // set locale
  fallbackLocale, // set fallback locale for untranslated messages
  warnHtmlMessage: true // we prefer to translate whole HTML blocks to ease translators work
})

// List of locales whose messages have been loaded
const loadedLocales: string[] = []
const loadingLocales = new Map<string, Promise<void>>()

async function ensureLocaleLoaded(code: string): Promise<void> {
  if (loadedLocales.includes(code)) {
    return
  }
  const inFlight = loadingLocales.get(code)
  if (inFlight) {
    return inFlight
  }
  const loader = localesFiles[`../../locales/${code}.json`]
  if (!loader) {
    throw new Error(`Missing locale messages file for '${code}'`)
  }
  const promise = loader()
    .then((localeMessages) => {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-expect-error
      i18n.global.setLocaleMessage(code, localeMessages)
      loadedLocales.push(code)
    })
    .finally(() => {
      loadingLocales.delete(code)
    })
  loadingLocales.set(code, promise)
  return promise
}

let pendingLocaleCode = defaultLanguage.code

// Helper function to change the locale
export async function setCurrentLocale(locale: Language) {
  pendingLocaleCode = locale.code
  // Load fallback messages too so missing keys resolve even when the browser
  // default language is not English.
  await Promise.all([ensureLocaleLoaded(fallbackLocale), ensureLocaleLoaded(locale.code)])
  if (pendingLocaleCode !== locale.code) {
    return
  }
  // set current locale
  //i18n.locale = locale.code
  i18n.global.locale.value = locale.code
  // change document direction
  document.documentElement.setAttribute('dir', locale.rtl ? 'rtl' : 'ltr')
}

export function getCurrentLocale() {
  return i18n.global.locale.value
}

async function loadI18n() {
  await setCurrentLocale(defaultLanguage)
  return i18n
}

// pinia declaration of additional property
declare module 'pinia' {
  export interface PiniaCustomProperties {
    t: ComposerTranslation
  }
}

// definition of pinia plugin
export function i18nPlugin({ store }: PiniaPluginContext) {
  store.t = i18n.global.t
}

export default loadI18n
