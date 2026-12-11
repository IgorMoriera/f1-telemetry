// Every chart on the site lives in a ChartCard: title, optional controls, the chart itself, and an info panel
// with four tabs (How to read / How to use / Method / Data). The text comes from content/charts.ts.
import { useState, type ReactNode } from 'react';
import { CHARTS } from '../content/charts';

type Tab = 'read' | 'use' | 'method' | 'data';

export function ChartCard({
  id, title, controls, children, footer, className = '',
}: {
  id: string;
  title?: string;
  controls?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const doc = CHARTS[id];
  const [open, setOpen] = useState(false);
  // The help grows out of the button, so it needs to know how far from the left edge the button is.
  const [origin, setOrigin] = useState('0 0');
  const [tab, setTab] = useState<Tab>('read');
  if (!doc) throw new Error(`ChartCard: no documentation for chart "${id}" in content/charts.ts`);

  const tabs: { key: Tab; label: string; text?: string }[] = [
    { key: 'read', label: 'How to read', text: doc.how_to_read },
    { key: 'use', label: 'How to use', text: doc.how_to_use },
    { key: 'method', label: 'Method', text: doc.method + (doc.caveats ? `\n\nLimits: ${doc.caveats}` : '') },
    { key: 'data', label: 'Data', text: doc.data ? `Parquet tables used: ${doc.data}.\nOpen the SQL Lab to run your own query on them, or download them from the dataset page.` : undefined },
  ];
  const current = tabs.find((t) => t.key === tab)!;

  return (
    <section className={`rounded-xl border border-line bg-panel ${className}`} aria-labelledby={`chart-${id}`}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-2.5">
        <h3 id={`chart-${id}`} className="text-sm font-semibold">
          {title ?? doc.title}
        </h3>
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
          className={`relative grid h-5 w-5 place-items-center rounded-full border text-[11px] font-bold leading-none transition-colors after:absolute after:-inset-1 pointer-coarse:h-7 pointer-coarse:w-7 pointer-coarse:after:-inset-2 ${open ? 'border-accent bg-accent text-white' : 'border-line text-muted hover:text-fg'}`}
        >
          i
        </button>
        <div className="ml-auto flex flex-wrap items-center gap-3 text-xs text-muted">{controls}</div>
      </header>
      {open && (
        <div className="grow-in border-b border-line bg-panel2 px-4 py-3 text-[13px] leading-relaxed" style={{ transformOrigin: origin }} role="region" aria-label="Chart help">
          <div className="mb-2 flex gap-1" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.key}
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
      )}
      <div className="p-3">{children}</div>
      {footer && <footer className="border-t border-line px-4 py-2 text-xs text-muted">{footer}</footer>}
    </section>
  );
}
