import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { en } from '../locales/en';
import { it } from '../locales/it';
import { fr } from '../locales/fr';
import { es } from '../locales/es';
import { setLocale } from './util';

export const LANGS = ['en', 'it', 'fr', 'es'] as const;
export type Lang = (typeof LANGS)[number];
export type LangPref = 'auto' | Lang;
/** Native names, so each is readable whatever the current language. */
export const LANG_NAMES: Record<Lang, string> = { en: 'English', it: 'Italiano', fr: 'Français', es: 'Español' };
const FALLBACK: Lang = 'en';
const KEY = 'aura.lang';

const isLang = (x: unknown): x is Lang => (LANGS as readonly string[]).includes(x as string);

/** First supported primary subtag in the device's preference order (it-IT -> it), else English. */
export function detectLanguage(deviceLangs: readonly string[]): Lang {
  for (const tag of deviceLangs) {
    const primary = tag.toLowerCase().split(/[-_]/)[0];
    if (isLang(primary)) return primary;
  }
  return FALLBACK;
}

export function getLangPref(): LangPref {
  try {
    const v = localStorage.getItem(KEY);
    return isLang(v) ? v : 'auto';
  } catch { return 'auto'; }
}

export function resolveLanguage(pref: LangPref, deviceLangs: readonly string[]): Lang {
  return pref === 'auto' ? detectLanguage(deviceLangs) : pref;
}

const deviceLangs = (): readonly string[] =>
  typeof navigator === 'undefined' ? [] : navigator.languages?.length ? navigator.languages : [navigator.language];

function apply(lang: Lang) {
  setLocale(lang);
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
}

/** Applies a language preference immediately (no reload) and persists it. */
export async function setLangPref(pref: LangPref) {
  try {
    if (pref === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, pref);
  } catch { /* ignore */ }
  const lang = resolveLanguage(pref, deviceLangs());
  apply(lang);
  await i18n.changeLanguage(lang);
}

const initial = resolveLanguage(getLangPref(), deviceLangs());
apply(initial);
i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, it: { translation: it }, fr: { translation: fr }, es: { translation: es } },
  lng: initial,
  fallbackLng: FALLBACK,
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

// While on "Automatic", follow the device language if it changes.
if (typeof window !== 'undefined') {
  window.addEventListener('languagechange', () => { if (getLangPref() === 'auto') void setLangPref('auto'); });
}

export default i18n;
