// Explainer: how many laps make a Grand Prix (B2.5.2), the Monaco exception and the two-hour clock (B2.5.3).
import { useEffect, useMemo, useState } from 'react';
import { sql } from '../../data/views';
import { MONACO_MIN_KM, RACE_MIN_KM, RACE_TIME_LIMIT_H, scheduledDistance } from '../../lib/rules';
import { AnimFrame, Slider, useTimeline, Controls } from './timeline';

interface Circuit { id: string; name: string; km: number }

/** Shown immediately and when the data files cannot be loaded. Published lap lengths, in km. */
const SAMPLE: Circuit[] = [
  { id: 'monaco', name: 'Monaco', km: 3.337 },
  { id: 'silverstone', name: 'Silverstone', km: 5.891 },
  { id: 'monza', name: 'Monza', km: 5.793 },
  { id: 'spa-francorchamps', name: 'Spa-Francorchamps', km: 7.004 },
  { id: 'baku', name: 'Baku', km: 6.003 },
  { id: 'suzuka', name: 'Suzuka', km: 5.807 },
];

const AXIS_MAX_KM = 330;
const pct = (km: number) => `${(km / AXIS_MAX_KM) * 100}%`;
const minutes = (m: number) => `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')} min`;

export default function RaceDistance({ caption }: { caption?: string }) {
  const [circuits, setCircuits] = useState<Circuit[]>(SAMPLE);
  const [live, setLive] = useState(false);
  const [monacoRule, setMonacoRule] = useState(true);
  const [avgLap, setAvgLap] = useState(80);
  const tl = useTimeline(4, 2200);

  useEffect(() => {
    let alive = true;
    sql<{ circuit_id: string; name: string; length_km: number }>(
      `SELECT c.circuit_id, c.name, c.length_km FROM circuits c
       WHERE c.length_km IS NOT NULL AND c.circuit_id IN (SELECT circuit_id FROM races WHERE year = (SELECT max(year) FROM races))
       ORDER BY c.name`,
    )
      .then((rows) => {
        if (!alive || rows.length === 0) return;
        setCircuits(rows.map((r) => ({ id: r.circuit_id, name: r.name, km: Number(r.length_km) })));
        setLive(true);
      })
      .catch(() => undefined); // keep the built-in sample
    return () => {
      alive = false;
    };
  }, []);

  const rows = useMemo(
    () =>
      circuits.map((c) => {
        const kind = c.id === 'monaco' && monacoRule ? 'monaco-race' : 'race';
        return { id: c.id, name: c.name, lapKm: c.km, kind, ...scheduledDistance(c.km, kind) };
      }),
    [circuits, monacoRule],
  );
  // The timeline reveals the bars in four stages: 0 none, then growing shares of the race.
  const reveal = tl.reduced ? 1 : [0.25, 0.5, 0.75, 1][tl.step] ?? 1;

  const monaco = circuits.find((c) => c.id === 'monaco') ?? SAMPLE[0]!;
  const shortLaps = scheduledDistance(monaco.km, 'monaco-race').laps;
  const longLaps = scheduledDistance(monaco.km, 'race').laps;
  const limitMin = RACE_TIME_LIMIT_H * 60;
  const shortMin = (shortLaps * avgLap) / 60;
  const longMin = (longLaps * avgLap) / 60;

  return (
    <AnimFrame
      title="Laps needed to pass 305 km"
      caption={caption}
      announce={`Showing ${rows.length} circuits. ${monaco.name} needs ${monacoRule ? shortLaps : longLaps} laps ${monacoRule ? 'with' : 'without'} the Monaco rule.`}
    >
      <div className="mb-3 flex flex-wrap items-center gap-4">
        <Controls tl={tl} />
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted">
          <input type="checkbox" checked={monacoRule} onChange={(e) => setMonacoRule(e.target.checked)} className="accent-[var(--accent)]" />
          Apply the Monaco rule (260 km)
        </label>
      </div>

      <div className="relative">
        {/* Reference lines sit behind the bars and run through every row. */}
        <div className="pointer-events-none absolute inset-y-0" style={{ left: '10rem', right: '6.5rem' }} aria-hidden>
          <div className="absolute inset-y-0 border-l-2 border-dashed border-fg" style={{ left: pct(RACE_MIN_KM) }} />
          <div className="absolute inset-y-0 border-l-2 border-dashed border-warn" style={{ left: pct(MONACO_MIN_KM) }} />
        </div>
        <ul className="space-y-1.5">
          {rows.map((r) => {
            const isMonaco = r.id === 'monaco';
            return (
              <li key={r.id} className="flex items-center gap-2 text-xs">
                <span className={`shrink-0 truncate ${isMonaco ? 'font-semibold text-fg' : 'text-muted'}`} style={{ width: '9.5rem' }}>
                  {r.name} <span className="num text-muted">· {r.lapKm.toFixed(3)} km</span>
                </span>
                <div className="relative h-5 min-w-0 flex-1 rounded bg-panel2">
                  <div
                    className={`h-full rounded ${isMonaco ? 'bg-warn/70' : 'bg-accent/70'} transition-[width] duration-700`}
                    style={{ width: pct(r.km * reveal) }}
                  />
                </div>
                <span className="num w-24 shrink-0 text-right">
                  <span className="font-semibold">{Math.round(r.laps * reveal)}</span> / {r.laps} laps
                </span>
              </li>
            );
          })}
        </ul>
        <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-muted" style={{ paddingLeft: '10rem' }}>
          <span><span className="mr-1 inline-block h-2 w-2 rounded-sm bg-fg" />305 km line</span>
          <span><span className="mr-1 inline-block h-2 w-2 rounded-sm bg-warn" />260 km line (Monaco)</span>
          <span>{live ? 'Circuits of the latest season (f1db lap lengths)' : 'Sample circuits (live data not loaded)'}</span>
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-line bg-panel2 p-3">
        <div className="mb-2 text-sm font-semibold">Could Monaco run 305 km inside two hours?</div>
        <Slider label="Average race lap in Monaco (your assumption)" value={avgLap} min={65} max={110} onChange={setAvgLap} format={(v) => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`} />
        <div className="mt-3 space-y-2 text-xs">
          {[
            { label: `${shortLaps} laps (260 km rule)`, min: shortMin },
            { label: `${longLaps} laps (if the 305 km rule applied)`, min: longMin },
          ].map((b) => (
            <div key={b.label} className="flex items-center gap-2">
              <span className="w-56 shrink-0 text-muted">{b.label}</span>
              <div className="relative h-4 flex-1 rounded bg-panel">
                <div className={`h-full rounded ${b.min > limitMin ? 'bg-accent/80' : 'bg-good/70'}`} style={{ width: `${Math.min(100, (b.min / (limitMin * 1.25)) * 100)}%` }} />
                <div className="absolute inset-y-0 border-l-2 border-fg" style={{ left: `${(limitMin / (limitMin * 1.25)) * 100}%` }} title="Two-hour limit" />
              </div>
              <span className={`num w-24 shrink-0 text-right ${b.min > limitMin ? 'font-semibold text-accent' : ''}`}>{minutes(b.min)}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-muted">
          The vertical line is the two-hour limit (B2.5.3 a). Lap time is your own assumption, not an official figure: the regulation does not explain the 260 km rule.
        </p>
      </div>
    </AnimFrame>
  );
}
