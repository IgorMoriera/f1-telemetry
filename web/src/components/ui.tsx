// Small shared UI pieces: selects, segmented switch, loading/error states, page header, panel.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { useHelp } from './Help';

/** Style for an item with the `rise` class: its position in the list, so the items appear one after another. */
export const riseAt = (i: number) => ({ '--i': i }) as CSSProperties;

/** True once the element has been on screen, so an entrance is not wasted below the fold. */
export function useSeen(ref: RefObject<Element | null>): boolean {
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (seen || !ref.current) return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setSeen(true);
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, seen]);
  return seen;
}

/** A tick that draws itself in a green circle while a ring goes out: something finished well. */
export function DoneMark({ size = 20 }: { size?: number }) {
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }} aria-hidden>
      <span className="done-ring absolute inset-0 rounded-full border-2 border-good" />
      <svg viewBox="0 0 24 24" width={size} height={size} className="done-pop">
        <circle cx="12" cy="12" r="12" fill="var(--good)" />
        <path className="done-line" pathLength={1} d="M6.5 12.5l3.6 3.6 7.4-7.8" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 p-6 text-sm text-muted" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-accent" />
      {label}
    </div>
  );
}

export function ErrorBox({ error, hint }: { error: unknown; hint?: string }) {
  return (
    <div className="rounded-lg border border-warn/40 bg-warn/10 p-4 text-sm">
      <div className="font-medium text-warn">Something went wrong</div>
      <div className="mt-1 text-muted">{String(error instanceof Error ? error.message : error)}</div>
      {hint && <div className="mt-2 text-muted">{hint}</div>}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">{children}</div>;
}

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end gap-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 max-w-3xl text-sm text-muted">{subtitle}</p>}
      </div>
      <div className="ml-auto flex flex-wrap items-center gap-2">{right}</div>
    </div>
  );
}

export function Panel({
  title, children, className = '', right, glow, info,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
  right?: ReactNode;
  /** A colour that sets this panel apart from its neighbours. */
  glow?: string;
  /** Id in content/charts.ts: adds the "i" button. Every table or ranking that has to be interpreted gets one. */
  info?: string;
}) {
  const help = useHelp(info);
  return (
    <section
      className={`rounded-xl border border-line bg-panel ${className}`}
      style={glow ? {
        borderColor: glow,
        backgroundImage: `linear-gradient(135deg, color-mix(in srgb, ${glow} 22%, transparent), transparent 70%)`,
        boxShadow: `0 0 28px -12px ${glow}`,
      } : undefined}
    >
      {(title || right) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold">{title}</h2>
            {help.button}
          </div>
          {right}
        </header>
      )}
      {help.body}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Select<T extends string | number>({
  value, onChange, options, label, className = '',
}: {
  value: T | undefined;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
  className?: string;
}) {
  return (
    <label className={`flex items-center gap-2 text-xs text-muted ${className}`}>
      <span>{label}</span>
      <select
        value={value as string | number | undefined}
        onChange={(e) => {
          const raw = e.target.value;
          const match = options.find((o) => String(o.value) === raw);
          if (match) onChange(match.value);
        }}
        className="rounded-md border border-line bg-panel2 px-2 py-1.5 text-sm text-fg pointer-coarse:py-2.5"
      >
        {options.map((o) => (
          <option key={String(o.value)} value={o.value as string | number}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Segmented<T extends string>({
  value, onChange, options, label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label?: string;
}) {
  const group = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  // The coloured highlight is one element that slides to the chosen button, so it is measured from that button.
  useLayoutEffect(() => {
    const el = group.current;
    if (!el) return undefined;
    const measure = () => {
      const on = el.querySelector<HTMLElement>('[aria-pressed="true"]');
      const next = on && on.offsetWidth ? { x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight } : null;
      setPill((p) => (p && next && p.x === next.x && p.y === next.y && p.w === next.w && p.h === next.h ? p : next));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.querySelectorAll('button').forEach((b) => observer.observe(b));
    return () => observer.disconnect();
  }, [value, options]);

  return (
    <div className="inline-flex items-center gap-2 text-xs text-muted">
      {label && <span>{label}</span>}
      <div ref={group} className="relative inline-flex flex-wrap rounded-md border border-line bg-panel2 p-0.5" role="group" aria-label={label}>
        {pill && (
          <span
            aria-hidden
            className="absolute left-0 top-0 rounded bg-accent transition-[translate,width,height] duration-300 ease-spring"
            style={{ translate: `${pill.x}px ${pill.y}px`, width: pill.w, height: pill.h }}
          />
        )}
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            // Until the highlight has been measured, the chosen button carries the colour itself.
            className={`relative rounded px-2.5 py-1 text-xs font-medium pointer-coarse:px-3 pointer-coarse:py-2.5 ${value === o.value ? `text-white ${pill ? '' : 'bg-accent'}` : 'text-muted hover:text-fg'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted pointer-coarse:py-2">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-[var(--accent)]" />
      {children}
    </label>
  );
}

/** Run an async loader and expose { data, error, loading }. Re-runs when `deps` change. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]): { data: T | undefined; error: unknown; loading: boolean } {
  const [state, setState] = useState<{ data?: T; error?: unknown; loading: boolean }>({ loading: true });
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: undefined }));
    fn()
      .then((data) => alive && setState({ data, loading: false }))
      .catch((error) => alive && setState({ error, loading: false }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data: state.data, error: state.error, loading: state.loading };
}
