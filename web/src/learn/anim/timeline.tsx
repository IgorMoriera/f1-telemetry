// Shared building blocks for the Learn explainers: a step timeline hook, its transport controls and
// a frame that gives every explainer the same title, caption and screen-reader announcement.
import { useCallback, useEffect, useState, type ReactNode } from 'react';

/** True when the visitor asked the system for reduced motion. Explainers then never auto-animate. */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return undefined;
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

export interface Timeline {
  step: number;
  count: number;
  playing: boolean;
  reduced: boolean;
  toggle: () => void;
  pause: () => void;
  next: () => void;
  prev: () => void;
  reset: () => void;
  goto: (n: number) => void;
}

/** A list of `count` steps that can be played, paused and stepped through. Never starts by itself. */
export function useTimeline(count: number, intervalMs = 4500): Timeline {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (!playing) return undefined;
    const id = window.setInterval(() => {
      setStep((s) => {
        if (s >= count - 1) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [playing, count, intervalMs]);

  const goto = useCallback((n: number) => setStep(Math.max(0, Math.min(count - 1, n))), [count]);
  const toggle = useCallback(() => {
    setPlaying((p) => {
      if (!p && step >= count - 1) setStep(0);
      return !p;
    });
  }, [step, count]);
  return {
    step,
    count,
    playing,
    reduced,
    toggle,
    pause: () => setPlaying(false),
    next: () => {
      setPlaying(false);
      goto(step + 1);
    },
    prev: () => {
      setPlaying(false);
      goto(step - 1);
    },
    reset: () => {
      setPlaying(false);
      setStep(0);
    },
    goto: (n) => {
      setPlaying(false);
      goto(n);
    },
  };
}

const btn = 'inline-flex h-8 min-w-8 items-center justify-center rounded-md border border-line bg-panel2 px-2 text-xs font-medium text-fg hover:border-accent disabled:cursor-not-allowed disabled:opacity-40';

export function Controls({ tl, labels }: { tl: Timeline; labels?: string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={btn} onClick={tl.reset} aria-label="Back to the first step">⏮</button>
      <button type="button" className={btn} onClick={tl.prev} disabled={tl.step === 0} aria-label="Previous step">◀</button>
      <button type="button" className={`${btn} min-w-20 bg-accent text-white hover:opacity-90`} onClick={tl.toggle} aria-label={tl.playing ? 'Pause' : 'Play'}>
        {tl.playing ? '⏸ Pause' : '▶ Play'}
      </button>
      <button type="button" className={btn} onClick={tl.next} disabled={tl.step >= tl.count - 1} aria-label="Next step">▶|</button>
      <div className="ml-1 flex items-center gap-1" role="group" aria-label="Steps">
        {Array.from({ length: tl.count }, (_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => tl.goto(i)}
            aria-label={labels?.[i] ? `Step ${i + 1}: ${labels[i]}` : `Step ${i + 1}`}
            aria-current={i === tl.step ? 'step' : undefined}
            className={`h-2.5 w-2.5 rounded-full border border-line ${i === tl.step ? 'bg-accent' : i < tl.step ? 'bg-muted' : 'bg-panel2'}`}
          />
        ))}
      </div>
      <span className="num ml-1 text-xs text-muted">Step {tl.step + 1} of {tl.count}</span>
      {tl.reduced && <span className="text-[11px] text-muted">Reduced motion is on: steps change without movement.</span>}
    </div>
  );
}

/** Common frame: heading, the explainer, then the article’s caption. `announce` is read by screen readers. */
export function AnimFrame({ title, caption, announce, children }: { title: string; caption?: string; announce?: string; children: ReactNode }) {
  return (
    <figure className="my-5 overflow-hidden rounded-xl border border-line bg-panel">
      <figcaption className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <span className="text-sm font-semibold">{title}</span>
        <span className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted">Interactive</span>
      </figcaption>
      <div className="p-4">{children}</div>
      {announce !== undefined && <p className="sr-only" role="status" aria-live="polite">{announce}</p>}
      {caption && <p className="border-t border-line px-4 py-2 text-xs text-muted">{caption}</p>}
    </figure>
  );
}

/** A small labelled slider with its value shown, used by several explainers. */
export function Slider({
  label, value, min, max, step = 1, onChange, format,
}: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  return (
    <label className="block text-xs text-muted">
      <span className="flex justify-between gap-3">
        <span>{label}</span>
        <span className="num font-medium text-fg">{format ? format(value) : value}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full accent-[var(--accent)]"
      />
    </label>
  );
}
