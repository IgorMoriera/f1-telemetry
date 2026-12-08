import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { SITE_NAME } from '../config';
import { getCurrent } from '../data/api';
import { ago } from '../lib/format';
import { useAsync } from './ui';

const NAV: { to: string; label: string; icon: string }[] = [
  { to: '/', label: 'Home', icon: '◉' },
  { to: '/news', label: 'News', icon: '≣' },
  { to: '/analysis', label: 'Analysis', icon: '∿' },
  { to: '/compare', label: 'Compare', icon: '⇄' },
  { to: '/teams', label: 'Teams', icon: '▦' },
  { to: '/races', label: 'Races', icon: '⚑' },
  { to: '/circuits', label: 'Circuits', icon: '◌' },
  { to: '/fia', label: 'FIA documents', icon: '❏' },
  { to: '/rules', label: 'Rules Hub', icon: '§' },
  { to: '/rules/car', label: 'Car evolution', icon: '✎' },
  { to: '/history', label: 'History', icon: '⌛' },
  { to: '/query', label: 'SQL Lab', icon: '⌘' },
  { to: '/learn', label: 'Learn', icon: '?' },
  { to: '/data', label: 'Data', icon: '▤' },
  { to: '/about', label: 'About', icon: 'ⓘ' },
];

function useTheme() {
  const [light, setLight] = useState(() => localStorage.getItem('theme') === 'light');
  useEffect(() => {
    document.documentElement.classList.toggle('light', light);
    localStorage.setItem('theme', light ? 'light' : 'dark');
  }, [light]);
  return [light, setLight] as const;
}

export function Layout() {
  const [light, setLight] = useTheme();
  // Start collapsed on narrow screens so the content keeps most of the width.
  const [collapsed, setCollapsed] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  const cur = useAsync(getCurrent, []);

  return (
    <div className="flex min-h-full">
      <aside className={`sticky top-0 flex h-screen shrink-0 flex-col border-r border-line bg-panel transition-[width] ${collapsed ? 'w-14' : 'w-56'}`}>
        <div className="flex items-center gap-2 px-3 py-4">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent text-sm font-black text-white">F1</span>
          {!collapsed && <span className="text-sm font-semibold leading-tight">{SITE_NAME}</span>}
        </div>
        <nav className="flex-1 overflow-y-auto px-2 pb-2" aria-label="Main">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/' || n.to === '/rules'}
              title={n.label}
              className={({ isActive }) =>
                `mb-0.5 flex items-center gap-3 rounded-md px-2.5 py-2 text-sm ${isActive ? 'bg-accent/15 font-medium text-fg' : 'text-muted hover:bg-panel2 hover:text-fg'}`
              }
            >
              <span className="w-4 shrink-0 text-center">{n.icon}</span>
              {!collapsed && n.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-line p-2 text-xs text-muted">
          {!collapsed && cur.data && (
            <div className="mb-2 px-1" title={cur.data.last_update}>
              Data updated {ago(cur.data.last_update)}
            </div>
          )}
          <div className={`flex gap-1 ${collapsed ? 'flex-col' : ''}`}>
            <button type="button" onClick={() => setLight(!light)} className="flex-1 rounded-md border border-line px-2 py-1.5 hover:text-fg" aria-label="Toggle light and dark theme">
              {light ? '☾' : '☀'} {!collapsed && (light ? 'Dark' : 'Light')}
            </button>
            <button type="button" onClick={() => setCollapsed(!collapsed)} className="rounded-md border border-line px-2 py-1.5 hover:text-fg" aria-label="Collapse sidebar">
              {collapsed ? '»' : '«'}
            </button>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-3 py-6 sm:px-6">
        <div className="mx-auto max-w-[1400px]">
          <Outlet />
        </div>
        <footer className="mx-auto mt-10 max-w-[1400px] border-t border-line pt-4 text-xs text-muted">
          Unofficial project. Not affiliated with Formula 1, the FIA or any team. F1, FORMULA ONE and related marks are trademarks of
          Formula One Licensing B.V. Data: OpenF1, f1db (CC BY 4.0), TracingInsights, MultiViewer, FIA documents (linked, not re-hosted).
        </footer>
      </main>
    </div>
  );
}
