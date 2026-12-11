import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { SITE_NAME } from '../config';
import { getCurrent } from '../data/api';
import { ago } from '../lib/format';
import { useAsync } from './ui';

// Short groups are quicker to scan than one list of fifteen.
const NAV: { title?: string; items: { to: string; label: string; icon: string }[] }[] = [
  {
    items: [
      { to: '/', label: 'Home', icon: '◉' },
      { to: '/news', label: 'News', icon: '≣' },
      { to: '/stats', label: 'Statistics', icon: 'Σ' },
    ],
  },
  {
    title: 'Season',
    items: [
      { to: '/analysis', label: 'Analysis', icon: '∿' },
      { to: '/compare', label: 'Compare', icon: '⇄' },
      { to: '/teams', label: 'Teams', icon: '▦' },
      { to: '/races', label: 'Races', icon: '⚑' },
    ],
  },
  {
    title: 'Explore',
    items: [
      { to: '/circuits', label: 'Circuits', icon: '◌' },
      { to: '/history', label: 'History', icon: '⌛' },
      { to: '/learn', label: 'Learn', icon: '?' },
    ],
  },
  {
    title: 'Rules',
    items: [
      { to: '/rules', label: 'Rules Hub', icon: '§' },
      { to: '/rules/car', label: 'Car evolution', icon: '✎' },
      { to: '/fia', label: 'FIA documents', icon: '❏' },
    ],
  },
  {
    title: 'Tools',
    items: [
      { to: '/query', label: 'SQL Lab', icon: '⌘' },
      { to: '/data', label: 'Data', icon: '▤' },
      { to: '/about', label: 'About', icon: 'ⓘ' },
    ],
  },
];

const PHONE = '(max-width: 767px)';

function useTheme() {
  const [light, setLight] = useState(() => localStorage.getItem('theme') === 'light');
  useEffect(() => {
    document.documentElement.classList.toggle('light', light);
    localStorage.setItem('theme', light ? 'light' : 'dark');
  }, [light]);
  return [light, setLight] as const;
}

function usePhone() {
  const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches);
  useEffect(() => {
    const query = window.matchMedia(PHONE);
    const update = () => setPhone(query.matches);
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);
  return phone;
}

export function Layout() {
  const [light, setLight] = useTheme();
  const phone = usePhone();
  // Start collapsed on narrow screens so the content keeps most of the width.
  const [collapsed, setCollapsed] = useState(phone);
  const cur = useAsync(getCurrent, []);
  const { pathname } = useLocation();
  // On a phone the open menu floats above the page, which is dimmed behind it.
  const floating = phone && !collapsed;

  // On a phone, going to a page (or turning to a narrow screen) closes the menu.
  useEffect(() => {
    if (phone) setCollapsed(true);
  }, [phone, pathname]);

  useEffect(() => {
    if (!floating) return undefined;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setCollapsed(true);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [floating]);

  return (
    <div className="flex min-h-full">
      {floating && (
        <>
          {/* Keeps the page where it was while the menu is out of the flow. */}
          <div className="w-14 shrink-0" aria-hidden />
          <div className="fade-in fixed inset-0 z-30 bg-black/65 backdrop-blur-[3px]" onClick={() => setCollapsed(true)} data-testid="menu-backdrop" aria-hidden />
        </>
      )}
      <aside
        className={`flex flex-col border-r border-line bg-panel ${
          floating ? 'slide-in-left fixed inset-y-0 left-0 z-40 w-64 shadow-2xl' : `sticky top-0 h-screen shrink-0 transition-[width] duration-200 ease-smooth ${collapsed ? 'w-14' : 'w-56'}`
        }`}
      >
        <div className="flex items-center gap-2 px-3 py-4">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent text-sm font-black text-white">F1</span>
          {!collapsed && <span className="text-sm font-semibold leading-tight">{SITE_NAME}</span>}
        </div>
        {/* A scrollbar would take half of the narrow rail, so it is hidden there. */}
        <nav className={`flex-1 overflow-y-auto px-2 pb-2 ${collapsed ? '[scrollbar-width:none]' : ''}`} aria-label="Main">
          {NAV.map((group, i) => (
            <div key={group.title ?? i} role={group.title ? 'group' : undefined} aria-label={group.title}>
              {group.title &&
                (collapsed ? (
                  <div className="mx-2 my-1 border-t border-line" />
                ) : (
                  <div className="px-2.5 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wider text-muted" aria-hidden>
                    {group.title}
                  </div>
                ))}
              {group.items.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.to === '/' || n.to === '/rules'}
                  title={n.label}
                  onClick={() => phone && setCollapsed(true)}
                  className={({ isActive }) =>
                    `press mb-0.5 flex items-center gap-3 rounded-md px-2.5 text-sm ${collapsed ? 'py-2' : 'py-1.5 pointer-coarse:py-2.5'} ${isActive ? 'bg-accent/15 font-medium text-fg' : 'text-muted hover:bg-panel2 hover:text-fg'}`
                  }
                >
                  <span className="w-4 shrink-0 text-center">{n.icon}</span>
                  {!collapsed && n.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-line p-2 text-xs text-muted">
          {!collapsed && cur.data && (
            <div className="mb-2 px-1" title={cur.data.last_update}>
              Data updated {ago(cur.data.last_update)}
            </div>
          )}
          <div className={`flex gap-1 ${collapsed ? 'flex-col' : ''}`}>
            <button type="button" onClick={() => setLight(!light)} className="flex-1 rounded-md border border-line px-2 py-1.5 hover:text-fg pointer-coarse:py-2.5" aria-label="Toggle light and dark theme">
              {light ? '☾' : '☀'} {!collapsed && (light ? 'Dark' : 'Light')}
            </button>
            <button type="button" onClick={() => setCollapsed(!collapsed)} className="rounded-md border border-line px-2 py-1.5 hover:text-fg pointer-coarse:py-2.5" aria-label={collapsed ? 'Open menu' : 'Close menu'} aria-expanded={!collapsed}>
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
