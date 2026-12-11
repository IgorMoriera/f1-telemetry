// Every chart on the site lives in a ChartCard: title with the "i" button that explains it, optional controls and
// the chart itself. The text comes from content/charts.ts.
import type { ReactNode } from 'react';
import { CHARTS } from '../content/charts';
import { useHelp } from './Help';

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
  const help = useHelp(id);

  return (
    <section className={`rounded-xl border border-line bg-panel ${className}`} aria-labelledby={`chart-${id}`}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-2.5">
        <h3 id={`chart-${id}`} className="text-sm font-semibold">
          {title ?? CHARTS[id].title}
        </h3>
        {help.button}
        <div className="ml-auto flex flex-wrap items-center gap-3 text-xs text-muted">{controls}</div>
      </header>
      {help.body}
      <div className="p-3">{children}</div>
      {footer && <footer className="border-t border-line px-4 py-2 text-xs text-muted">{footer}</footer>}
    </section>
  );
}
