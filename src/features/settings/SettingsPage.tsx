import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import * as repo from '../../db/repo';
import { Confirm, Header, useToast } from '../../components/ui';
import { getLastBackup, getTheme, setLastBackup, setTheme, type Theme } from '../../lib/theme';
import { fmtDateFull } from '../../lib/util';
import { LANGS, LANG_NAMES, getLangPref, setLangPref, type LangPref } from '../../lib/i18n';

export default function SettingsPage() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [theme, setT] = useState<Theme>(getTheme());
  const [pending, setPending] = useState<unknown>(null);
  const [wipe, setWipe] = useState(0);
  const [last, setLast] = useState(getLastBackup());
  const [lang, setLang] = useState<LangPref>(getLangPref());

  const doExport = async () => {
    const data = await repo.exportAll();
    const name = `gymtracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([JSON.stringify(data, null, 2)], name, { type: 'application/json' });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: name });
      else throw new Error('no-share');
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      const url = URL.createObjectURL(file);
      const a = Object.assign(document.createElement('a'), { href: url, download: name });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
    const now = Date.now(); setLastBackup(now); setLast(now);
    toast({ message: t('settings.exported') });
  };

  const onFile = async (f?: File) => {
    if (!f) return;
    try { const json = JSON.parse(await f.text()); repo.validateExport(json); setPending(json); }
    catch { toast({ message: t('settings.invalidFile') }); }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <>
      <Header title={t('settings.title')} back={() => nav(-1)} />
      <div className="px-4 space-y-4 pb-6">
        <section className="card p-4">
          <h2 className="font-semibold mb-2">{t('settings.theme')}</h2>
          <div className="grid grid-cols-3 gap-2">
            {(['system', 'light', 'dark'] as Theme[]).map((th) => (
              <button key={th} className={(theme === th ? 'btn-primary' : 'btn-ghost')}
                onClick={() => { setTheme(th); setT(th); }}>{{ system: t('settings.themeSystem'), light: t('settings.themeLight'), dark: t('settings.themeDark') }[th]}</button>
            ))}
          </div>
        </section>
        <section className="card p-4">
          <h2 className="font-semibold mb-2">{t('settings.language')}</h2>
          <select className="input" value={lang} aria-label={t('settings.language')}
            onChange={(e) => { const v = e.target.value as LangPref; setLang(v); void setLangPref(v); }}>
            <option value="auto">{t('settings.languageAuto')}</option>
            {LANGS.map((l) => <option key={l} value={l}>{LANG_NAMES[l]}</option>)}
          </select>
        </section>
        <section className="card p-4 space-y-3">
          <h2 className="font-semibold">{t('settings.backup')}</h2>
          <p className="text-sm text-slate-500">{t('settings.backupInfo')}{' '}
            {last ? t('settings.lastBackup', { date: fmtDateFull(last) }) : t('settings.noBackup')}</p>
          <button className="btn-primary w-full" onClick={doExport}>{t('settings.export')}</button>
          <button className="btn-ghost w-full" onClick={() => fileRef.current?.click()}>{t('settings.import')}</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        </section>
        <section className="card p-4">
          <h2 className="font-semibold mb-2">{t('settings.danger')}</h2>
          <button className="btn-danger w-full" onClick={() => setWipe(1)}>{t('settings.wipe')}</button>
        </section>
        <p className="text-center text-xs text-slate-500">{t('settings.version', { version: __APP_VERSION__ })}</p>
      </div>

      {pending !== null && <Confirm danger title={t('settings.importTitle')} confirmLabel={t('settings.importConfirm')}
        message={t('settings.importMessage')}
        onCancel={() => setPending(null)}
        onConfirm={async () => { try { await repo.importAll(pending); toast({ message: t('settings.imported') }); } catch { toast({ message: t('settings.invalidFile') }); } setPending(null); }} />}
      {wipe === 1 && <Confirm danger title={t('settings.wipeTitle')} message={t('settings.wipeMessage')} confirmLabel={t('settings.continue')}
        onCancel={() => setWipe(0)} onConfirm={() => setWipe(2)} />}
      {wipe === 2 && <Confirm danger title={t('settings.finalTitle')} message={t('settings.finalMessage')} confirmLabel={t('settings.wipeConfirm')}
        onCancel={() => setWipe(0)} onConfirm={async () => { await repo.clearAll(); setWipe(0); toast({ message: t('settings.wiped') }); }} />}
    </>
  );
}
