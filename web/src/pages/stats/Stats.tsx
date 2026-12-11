// Statistics: one page with six sections, chosen by the second part of the address (#/stats/drivers).
import { useEffect, useState } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import { chartTheme } from '../../components/EChart';
import { PageHeader } from '../../components/ui';
import NotFound from '../NotFound';
import Drivers from './Drivers';
import Eras from './Eras';
import Overview from './Overview';
import Seasons from './Seasons';
import Teams from './Teams';
import Tracks from './Tracks';

const SECTIONS: { key: string; label: string; blurb: string; View: () => React.ReactNode }[] = [
  { key: '', label: 'Overview', blurb: 'The whole of Formula 1 in numbers, with the records worth knowing.', View: Overview },
  { key: 'drivers', label: 'Drivers', blurb: 'One driver in depth, or up to four side by side.', View: Drivers },
  { key: 'teams', label: 'Teams', blurb: 'Speed, points, reliability and pit stops of up to four teams.', View: Teams },
  { key: 'seasons', label: 'Seasons', blurb: 'Which season was the closest, the most varied or the most one-sided.', View: Seasons },
  { key: 'tracks', label: 'Driver × track', blurb: 'The circuits where a driver stands out, and the corners where the time comes from.', View: Tracks },
  { key: 'eras', label: 'Eras', blurb: 'Which rule changes made the cars faster, and which made them slower.', View: Eras },
];

/** Charts take their colours from the page when they are built, so a change of theme has to build them again. */
function useThemeKey(): string {
  const [key, setKey] = useState(() => chartTheme().panel);
  useEffect(() => {
    const observer = new MutationObserver(() => setKey(chartTheme().panel));
    observer.observe(document.documentElement, { attributes: true });
    return () => observer.disconnect();
  }, []);
  return key;
}

export default function Stats() {
  const { section = '' } = useParams();
  const theme = useThemeKey();
  const current = SECTIONS.find((s) => s.key === section);
  if (!current) return <NotFound />;
  return (
    <>
      <PageHeader title="Statistics" subtitle={current.blurb} />
      <nav aria-label="Statistics sections" className="mb-4 flex flex-wrap gap-2">
        {SECTIONS.map((s) => (
          <NavLink
            key={s.key}
            to={s.key ? `/stats/${s.key}` : '/stats'}
            end
            className={({ isActive }) =>
              `press whitespace-nowrap rounded-full border px-3 py-1 text-xs pointer-coarse:py-2 ${isActive ? 'border-accent bg-accent text-white' : 'border-line bg-panel2 text-muted hover:text-fg'}`
            }
          >
            {s.label}
          </NavLink>
        ))}
      </nav>
      <current.View key={`${current.key} ${theme}`} />
    </>
  );
}
