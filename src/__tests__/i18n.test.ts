import { describe, expect, it } from 'vitest';
import i18n, { LANGS, detectLanguage, resolveLanguage, setLangPref } from '../lib/i18n';
import { en } from '../locales/en';
import { it as itLocale } from '../locales/it';
import { fr } from '../locales/fr';
import { es } from '../locales/es';
import { fmt, fmtDate, parseNum, setLocale } from '../lib/util';

const locales = { en, it: itLocale, fr, es } as const;

function flatten(o: object, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === 'string') out[prefix + k] = v;
    else Object.assign(out, flatten(v, `${prefix}${k}.`));
  }
  return out;
}
const placeholders = (s: string) => [...s.matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]).sort();

describe('locales', () => {
  const base = flatten(en);
  for (const lang of LANGS) {
    it(`${lang} has exactly the same keys and placeholders as en`, () => {
      const f = flatten(locales[lang]);
      expect(Object.keys(f).sort()).toEqual(Object.keys(base).sort());
      for (const k of Object.keys(base)) {
        expect(f[k].trim(), `${lang}:${k} is empty`).not.toBe('');
        expect(placeholders(f[k]), `${lang}:${k} placeholders`).toEqual(placeholders(base[k]));
      }
    });
    it(`${lang} has _one and _other for every plural key`, () => {
      const keys = Object.keys(flatten(locales[lang]));
      for (const k of keys.filter((x) => x.endsWith('_one'))) expect(keys).toContain(k.replace(/_one$/, '_other'));
      expect(keys.some((x) => x.endsWith('_one'))).toBe(true);
    });
  }
});

describe('language detection', () => {
  it('maps regional tags to the primary subtag', () => {
    expect(detectLanguage(['it-IT'])).toBe('it');
    expect(detectLanguage(['fr_CA'])).toBe('fr');
    expect(detectLanguage(['ES-mx'])).toBe('es');
  });
  it('falls back to English for unsupported languages or no languages', () => {
    expect(detectLanguage(['pt-BR'])).toBe('en');
    expect(detectLanguage([])).toBe('en');
  });
  it('uses the first supported language in device preference order', () => {
    expect(detectLanguage(['pt', 'fr', 'it'])).toBe('fr');
  });
  it('a manual choice beats automatic detection', () => {
    expect(resolveLanguage('es', ['it-IT'])).toBe('es');
    expect(resolveLanguage('auto', ['it-IT'])).toBe('it');
  });
});

describe('runtime language switch', () => {
  it('applies immediately and renders plurals correctly (fr: 0 is singular)', async () => {
    await setLangPref('en');
    expect(i18n.t('days.exerciseCount', { count: 1 })).toBe('1 exercise');
    expect(i18n.t('days.exerciseCount', { count: 2 })).toBe('2 exercises');
    await setLangPref('it');
    expect(i18n.t('days.exerciseCount', { count: 2 })).toBe('2 esercizi');
    await setLangPref('fr');
    expect(i18n.t('days.exerciseCount', { count: 0 })).toBe('0 exercice');
    expect(i18n.t('days.exerciseCount', { count: 2 })).toBe('2 exercices');
    await setLangPref('es');
    expect(i18n.t('days.exerciseCount', { count: 1 })).toBe('1 ejercicio');
    expect(i18n.t('report.minMax', { min: '1', max: '2' })).toBe('Mín 1 · Máx 2');
  });
});

describe('locale-aware formatting', () => {
  it('uses the locale decimal separator, no grouping', () => {
    setLocale('en'); expect(fmt(2.5)).toBe('2.5'); expect(fmt(1234.5)).toBe('1234.5');
    setLocale('it'); expect(fmt(2.5)).toBe('2,5');
    setLocale('fr'); expect(fmt(2.5)).toBe('2,5');
    setLocale('es'); expect(fmt(2.5)).toBe('2,5');
  });
  it('formats dates with the active locale', () => {
    const t = new Date(2026, 2, 5).getTime();
    setLocale('en'); const e = fmtDate(t);
    setLocale('it'); const i = fmtDate(t);
    expect(e).not.toBe(i);
    expect(i.toLowerCase()).toContain('mar');
  });
  it('parsing keeps accepting both comma and dot in every language', () => {
    for (const l of LANGS) { setLocale(l); expect(parseNum('2,5')).toBe(2.5); expect(parseNum('2.5')).toBe(2.5); }
  });
});
