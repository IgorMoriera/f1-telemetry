// Car evolution: the rules of the car season by season, on a technical drawing.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CarDrawing, type Marker } from '../components/blueprint/CarDrawing';
import { SHAPES, type Shape } from '../components/blueprint/shapes';
import { Check, PageHeader, Panel, Segmented, Select } from '../components/ui';
import { CHECKED_ON, DOCS } from '../content/car/sources';
import {
  APPROVED_ONLY, CATEGORIES, changedTopics, eraAt, SEASONS, sourcesFor, TOPICS,
  type Part, type Season, type Topic,
} from '../content/car/specs';

const isSeason = (n: number): n is Season => (SEASONS as readonly number[]).includes(n);

/** Move a set of numbers smoothly towards their new values, so the car visibly grows and shrinks. */
function useTween<T extends Record<string, number>>(target: T): T {
  const [value, setValue] = useState(target);
  const current = useRef(target);
  const key = JSON.stringify(target);
  useEffect(() => {
    const goal = JSON.parse(key) as T;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    const step = () => {
      const next = { ...current.current } as Record<string, number>;
      let moving = false;
      for (const [name, to] of Object.entries(goal)) {
        const left = to - next[name];
        if (!still && Math.abs(left) > Math.max(0.01, Math.abs(to) * 0.0005)) {
          next[name] += left * 0.18;
          moving = true;
        } else next[name] = to;
      }
      current.current = next as T;
      setValue(next as T);
      if (moving) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [key]);
  return value;
}

export default function CarBlueprint() {
  const [params, setParams] = useSearchParams();
  const asked = Number(params.get('y'));
  const season: Season = isSeason(asked) ? asked : 2026;
  const askedCompare = Number(params.get('c'));
  const previous = season > SEASONS[0] ? ((season - 1) as Season) : null;
  const compare = isSeason(askedCompare) && askedCompare !== season ? askedCompare : previous;

  const [overlay, setOverlay] = useState(true);
  const [mode, setMode] = useState<'corner' | 'straight'>('corner');
  const [picked, setPicked] = useState<string | null>(null);

  const changes = useMemo(() => (compare ? changedTopics(compare, season) : []), [compare, season]);
  const selected: Topic = TOPICS.find((t) => t.id === picked) ?? changes[0] ?? TOPICS[0];
  // Cards and table read left to right in time, whichever season is on the drawing.
  const years: Season[] = compare ? [compare, season].sort((a, b) => a - b) : [season];

  const target = SHAPES[season];
  const dim = useTween(target.dim as unknown as Record<string, number>) as unknown as Shape['dim'];
  const { straight } = useTween({ straight: mode === 'straight' ? 1 : 0 });
  const shape: Shape = { ...target, dim };

  const tint: Partial<Record<Part, string>> = {};
  for (const t of changes) tint[t.part] = CATEGORIES[t.category].color;
  tint[selected.part] = CATEGORIES[selected.category].color;
  const markers: Marker[] = changes.map((t, i) => ({ id: t.id, n: i + 1, part: t.part, color: CATEGORIES[t.category].color, label: t.name }));

  const pick = (y: Season, c?: Season) => {
    setPicked(null);
    setParams(c ? { y: String(y), c: String(c) } : { y: String(y) });
  };

  return (
    <>
      <PageHeader
        title="Car evolution"
        subtitle="How the rules reshaped the Formula 1 car from 2020, and what is already approved. Pick a season: the parts that changed light up, and each figure links to the FIA document behind it."
      />

      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Season">
        {SEASONS.map((y) => {
          const count = y > SEASONS[0] ? changedTopics((y - 1) as Season, y).length : null;
          const on = y === season;
          return (
            <button key={y} type="button" aria-pressed={on} onClick={() => pick(y)}
              className={`min-w-20 rounded-md border px-3 py-1.5 text-left ${on ? 'border-accent bg-accent/15' : 'border-line bg-panel hover:bg-panel2'}`}>
              <span className="num block text-sm font-semibold">{y}</span>
              <span className="block text-[11px] text-muted">
                {count == null ? 'start' : APPROVED_ONLY.includes(y) ? 'approved so far' : count === 0 ? 'no change' : `${count} change${count > 1 ? 's' : ''}`}
              </span>
            </button>
          );
        })}
        <button type="button" onClick={() => document.getElementById('next-rules')?.scrollIntoView({ behavior: 'smooth' })}
          className="min-w-20 rounded-md border border-dashed border-line px-3 py-1.5 text-left hover:bg-panel2">
          <span className="num block text-sm font-semibold">2030</span>
          <span className="block text-[11px] text-muted">V8 announced</span>
        </button>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Select<number> label="Compare with" value={isSeason(askedCompare) && askedCompare !== season ? askedCompare : 0}
          onChange={(v) => pick(season, isSeason(v) ? v : undefined)}
          options={[{ value: 0, label: previous ? `previous (${previous})` : 'nothing' }, ...SEASONS.filter((y) => y !== season).map((y) => ({ value: y as number, label: String(y) }))]} />
        {compare && <Check checked={overlay} onChange={setOverlay}>Dashed outline of {compare}</Check>}
        <Segmented label="Wings" value={mode} onChange={setMode} options={[{ value: 'corner', label: 'Corner' }, { value: 'straight', label: 'Straight' }]} />
        <span className="text-xs text-muted">
          {target.gen === 'active' ? 'Front and rear wings move.' : 'Only the rear DRS flap moves.'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <div className="overflow-x-auto rounded-xl border border-line bg-black">
            <CarDrawing shape={shape} ghost={overlay && compare ? SHAPES[compare] : undefined} tint={tint} selected={selected.part}
              straight={straight} markers={markers} selectedMarker={selected.id} onSelect={setPicked} />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            {Object.values(CATEGORIES).map((c) => (
              <span key={c.label}><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: c.color }} />{c.label}</span>
            ))}
            <span className="sm:hidden">Swipe the drawing sideways to see it all.</span>
          </div>
          <p className="mt-2 text-xs text-muted">
            A generic car drawn for this site, not any team&rsquo;s. Wheelbase limits, width, wheel and tyre sizes and the 2021 floor
            cut follow the rules; the other shapes are illustrative.
          </p>
        </div>

        <div className="space-y-3">
          <Panel title={compare ? `Changed between ${years[0]} and ${years[1]}` : `${season}: the starting point`}>
            {changes.length > 0 ? (
              <ol className="space-y-1 text-sm">
                {changes.map((t, i) => (
                  <li key={t.id}>
                    <button type="button" onClick={() => setPicked(t.id)} aria-pressed={t.id === selected.id}
                      className={`flex w-full items-center gap-2 rounded-md border px-2 py-1.5 text-left ${t.id === selected.id ? 'bg-panel2' : 'border-transparent hover:bg-panel2'}`}
                      style={t.id === selected.id ? { borderColor: CATEGORIES[t.category].color } : undefined}>
                      <span className="num grid h-5 w-5 shrink-0 place-items-center rounded-full border bg-black text-[11px]"
                        style={{ borderColor: CATEGORIES[t.category].color, color: CATEGORIES[t.category].color }}>{i + 1}</span>
                      {t.name}
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted">
                {compare
                  ? 'None of the figures tracked here changed. The regulations were still revised in smaller ways.'
                  : 'Pick a later season to see what changed. The table below lists the 2020 car.'}
              </p>
            )}
          </Panel>
          <Detail topic={selected} years={years} />
        </div>
      </div>

      <div className="mt-4 space-y-4">
        <Table years={years} changes={changes} selected={selected.id} onSelect={setPicked} />
        <Next />
        <p className="text-xs text-muted">Figures checked against the FIA documents on {CHECKED_ON}. Read the original before relying on any of them.</p>
      </div>
    </>
  );
}

function Detail({ topic, years }: { topic: Topic; years: Season[] }) {
  const color = CATEGORIES[topic.category].color;
  const links = new Map<string, { label: string; url: string }>();
  for (const y of years) for (const s of sourcesFor(topic, y)) links.set(s.label, s);
  const notes = years.map((y) => ({ y, note: eraAt(topic, y).note })).filter((n, i, all) => n.note && all.findIndex((m) => m.note === n.note) === i);
  return (
    <section className="rounded-xl border bg-panel p-4 text-sm" style={{ borderColor: color }} aria-live="polite">
      {/* The category shows as a dot: its bright colour is unreadable as text on the light theme. */}
      <h2 className="flex items-center gap-2 font-semibold">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />{topic.name}
      </h2>
      <dl className={`my-2 grid gap-2 ${years.length > 1 ? 'grid-cols-2' : ''}`}>
        {years.map((y) => (
          <div key={y} className="rounded-md border border-line px-2 py-1.5">
            <dt className="num text-[11px] text-muted">{y}</dt>
            <dd className="font-medium">{eraAt(topic, y).value}</dd>
          </div>
        ))}
      </dl>
      <p>{topic.about}</p>
      {notes.map((n) => <p key={n.y} className="mt-2 text-muted"><span className="num">{n.y}:</span> {n.note}</p>)}
      <ul className="mt-3 space-y-1 text-xs">
        {[...links.values()].map((s) => (
          <li key={s.label}><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">{s.label}</a></li>
        ))}
      </ul>
    </section>
  );
}

function Table({ years, changes, selected, onSelect }: { years: Season[]; changes: Topic[]; selected: string; onSelect: (id: string) => void }) {
  return (
    <Panel title="Everything tracked">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="py-1.5 pr-3 font-medium">Item</th>
              {years.map((y) => <th key={y} className="num py-1.5 pr-3 font-medium">{y}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {TOPICS.map((t) => {
              const changed = changes.includes(t);
              return (
                <tr key={t.id} className={t.id === selected ? 'bg-panel2' : ''}>
                  <th scope="row" className="py-1.5 pr-3 text-left font-normal">
                    <button type="button" onClick={() => onSelect(t.id)} className="flex items-center gap-2 text-left hover:underline">
                      <span className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: changed ? CATEGORIES[t.category].color : 'var(--border)' }} />
                      {t.name}
                    </button>
                  </th>
                  {years.map((y) => <td key={y} className={`py-1.5 pr-3 ${changed ? '' : 'text-muted'}`}>{eraAt(t, y).value}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function Next() {
  const link = (id: keyof typeof DOCS) => (
    <a href={DOCS[id].url} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">{DOCS[id].label}</a>
  );
  return (
    <div id="next-rules">
      <Panel title="What comes next">
        <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
          <div>
            <h3 className="font-semibold">2028, already approved</h3>
            <p className="mt-1">
              More fuel energy flow (3400 MJ/h), a stronger electric motor (400 kW), more usable battery energy (5 MJ) and a power
              unit of at least 187 kg. There is no 2028 rulebook yet, so everything else on this page is shown as in 2027.
            </p>
            <p className="mt-2 text-xs text-muted">Appendix C7 of the {link('t2027')}</p>
          </div>
          <div>
            <h3 className="font-semibold">2030, announced: the V8 returns</h3>
            <p className="mt-1">
              The FIA, Formula One Management, the teams and the engine makers agreed a framework built on a 2.1 litre turbocharged
              V8 running on advanced sustainable fuels, with limited hybrid power and lighter cars. It still needs the approval of the
              World Motor Sport Council and there is no technical regulation yet, so there is no drawing.
            </p>
            <p className="mt-2 text-xs text-muted">{link('news2026')}</p>
          </div>
        </div>
      </Panel>
    </div>
  );
}
