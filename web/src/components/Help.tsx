// The round "i" next to a title and the help it opens, with four tabs (How to read / How to use / Method / Data).
// The text comes from content/charts.ts. Used by ChartCard for charts, and by Panel for tables and rankings.
import { useState } from 'react';
import { CHARTS } from '../content/charts';

type Tab = 'read' | 'use' | 'method' | 'data';

/** Tables that start much later than the results do, so the help says since when. */
const LAP_DATA = /telemetry|sessions\//;

/** The button goes in the header of a card and the body right under it. Both are null when there is no id. */
export function useHelp(id: string | undefined) {
  const [open, setOpen] = useState(false);
  // The help grows out of the button, so it needs to know how far from the left edge the button is.
  const [origin, setOrigin] = useState('0 0');
  const [tab, setTab] = useState<Tab>('read');
  if (id === undefined) return { button: null, body: null };
  const doc = CHARTS[id];
  if (!doc) throw new Error(`No documentation for "${id}" in content/charts.ts`);

  const tabs: { key: Tab; label: string; text?: string }[] = [
    { key: 'read', label: 'How to read', text: doc.how_to_read },
    { key: 'use', label: 'How to use', text: doc.how_to_use },
    { key: 'method', label: 'Method', text: doc.method + (doc.caveats ? `\n\nLimits: ${doc.caveats}` : '') },
    { key: 'data', label: 'Data', text: doc.data ? `Parquet tables used: ${doc.data}.${LAP_DATA.test(doc.data) ? '\nLap-by-lap data and telemetry only go back to 2018.' : ''}\nOpen the SQL Lab to run your own query on them, or download them from the dataset page.` : undefined },
  ];
  const current = tabs.find((t) => t.key === tab)!;

  const button = (
    <button
      type="button"
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        const left = e.currentTarget.closest('section')?.getBoundingClientRect().left ?? box.left;
        setOrigin(`${Math.round(box.left + box.width / 2 - left)}px 0`);
        setOpen((o) => !o);
      }}
      aria-expanded={open}
      aria-label={`How to read: ${doc.title}`}
      className={`relative grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[11px] font-bold leading-none transition-colors after:absolute after:-inset-1 pointer-coarse:h-7 pointer-coarse:w-7 pointer-coarse:after:-inset-2 ${open ? 'border-accent bg-accent text-white' : 'border-line text-muted hover:text-fg'}`}
    >
      i
    </button>
  );

  const body = open ? (
    <div className="grow-in border-b border-line bg-panel2 px-4 py-3 text-[13px] leading-relaxed" style={{ transformOrigin: origin }} role="region" aria-label="Chart help">
      <div className="mb-2 flex flex-wrap gap-1" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-md px-2.5 py-1 text-xs font-medium pointer-coarse:py-2 ${tab === t.key ? 'bg-accent text-white' : 'text-muted hover:text-fg'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="whitespace-pre-line text-fg/90">{current.text ?? 'Not applicable for this chart.'}</p>
    </div>
  ) : null;

  return { button, body };
}
