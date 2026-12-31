import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components/ui';
import DaysPage from './features/days/DaysPage';
import DayDetail from './features/days/DayDetail';
import RunPage from './features/session/RunPage';
import SessionPage from './features/session/SessionPage';
import SettingsPage from './features/settings/SettingsPage';
import { applyTheme } from './lib/theme';
import { T } from './lib/strings';
import Splash from './components/Splash';

const ReportPage = lazy(() => import('./features/report/ReportPage'));

const tabs = [
  { to: '/', label: T.tabs.days, icon: '🏋️', end: true },
  { to: '/run', label: T.tabs.run, icon: '▶️', end: false },
  { to: '/report', label: T.tabs.report, icon: '📈', end: false },
];

export default function App() {
  useEffect(() => {
    applyTheme();
    navigator.storage?.persist?.().catch(() => {});
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const h = () => applyTheme();
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);

  return (
    <HashRouter>
      <Splash />
      <ToastProvider>
        <div className="max-w-xl mx-auto min-h-full pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
          <Suspense fallback={null}>
            <Routes>
              <Route path="/" element={<DaysPage />} />
              <Route path="/day/:id" element={<DayDetail />} />
              <Route path="/run" element={<RunPage />} />
              <Route path="/run/:id" element={<SessionPage />} />
              <Route path="/report" element={<ReportPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </div>
        <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#14141f]/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
          <div className="max-w-xl mx-auto grid grid-cols-3">
            {tabs.map((t) => (
              <NavLink key={t.to} to={t.to} end={t.end}
                className={({ isActive }) => 'flex flex-col items-center justify-center min-h-[56px] text-xs ' + (isActive ? 'text-aura font-semibold' : 'text-slate-500')}>
                <span className="text-xl leading-none">{t.icon}</span>{t.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </ToastProvider>
    </HashRouter>
  );
}
