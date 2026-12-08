// Explainer: the two weekend layouts (B2.1–B2.5), the Q1/Q2/Q3 knock-out (B2.4.2) and how penalties
// reshuffle the starting grid (B2.5.4). The grid maths is the same buildGrid() the unit tests cover.
import { useState } from 'react';
import { Segmented } from '../../components/ui';
import { buildGrid, eliminationCounts, ordinal, type GridEntry } from '../../lib/rules';
import { AnimFrame, Controls, Slider, useTimeline } from './timeline';

type View = 'format' | 'qualifying' | 'grid';

export default function Weekend({ caption }: { caption?: string }) {
  const [view, setView] = useState<View>('format');
  return (
    <AnimFrame title="The race weekend" caption={caption}>
      <div className="mb-4">
        <Segmented<View>
          value={view}
          onChange={setView}
          label="Show"
          options={[
            { value: 'format', label: 'Weekend layout' },
            { value: 'qualifying', label: 'Qualifying knock-out' },
            { value: 'grid', label: 'Grid penalties' },
          ]}
        />
      </div>
      {view === 'format' && <FormatView />}
      {view === 'qualifying' && <QualifyingView />}
      {view === 'grid' && <GridView />}
    </AnimFrame>
  );
}

interface Session { name: string; day: 1 | 2 | 3; detail: string; ref: string; kind: 'practice' | 'quali' | 'sprint' | 'race' }

const LAYOUTS: Record<'standard' | 'sprint', Session[]> = {
  standard: [
    { name: 'Free Practice 1', day: 1, detail: '1 hour', ref: 'B2.1.1 a', kind: 'practice' },
    { name: 'Free Practice 2', day: 1, detail: '1 hour, 2 to 3 hours after FP1', ref: 'B2.1.1 a', kind: 'practice' },
    { name: 'Free Practice 3', day: 2, detail: '1 hour, at least 18 hours after FP2', ref: 'B2.1.1 b', kind: 'practice' },
    { name: 'Qualifying', day: 2, detail: 'Q1 18 min · Q2 15 min · Q3 13 min, 2 to 3 hours after FP3', ref: 'B2.4.1 a, B2.4.2', kind: 'quali' },
    { name: 'Race', day: 3, detail: 'Over 305 km (260 km at Monaco)', ref: 'B2.5', kind: 'race' },
  ],
  sprint: [
    { name: 'Free Practice 1', day: 1, detail: '1 hour', ref: 'B2.1.2 a', kind: 'practice' },
    { name: 'Sprint Qualifying', day: 1, detail: 'SQ1 12 min · SQ2 10 min · SQ3 8 min, 2.5 to 3.5 hours after FP1', ref: 'B2.2', kind: 'quali' },
    { name: 'Sprint', day: 2, detail: 'Over 100 km', ref: 'B2.3', kind: 'sprint' },
    { name: 'Qualifying', day: 2, detail: 'Q1 18 min · Q2 15 min · Q3 13 min, 3 to 4 hours after the Sprint', ref: 'B2.4.1 b', kind: 'quali' },
    { name: 'Race', day: 3, detail: 'Over 305 km (260 km at Monaco)', ref: 'B2.5', kind: 'race' },
  ],
};
const KIND_STYLE: Record<Session['kind'], string> = {
  practice: 'border-line bg-panel2',
  quali: 'border-warn/60 bg-warn/10',
  sprint: 'border-good/60 bg-good/10',
  race: 'border-accent bg-accent/15',
};

function FormatView() {
  const [kind, setKind] = useState<'standard' | 'sprint'>('standard');
  const sessions = LAYOUTS[kind];
  const tl = useTimeline(sessions.length, 1800);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4">
        <Segmented<'standard' | 'sprint'> value={kind} onChange={(k) => { setKind(k); tl.reset(); }} label="Weekend" options={[{ value: 'standard', label: 'Standard' }, { value: 'sprint', label: 'Sprint' }]} />
        <Controls tl={tl} labels={sessions.map((s) => s.name)} />
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {([1, 2, 3] as const).map((d) => (
          <div key={d} className="rounded-lg border border-line p-2">
            <div className="mb-2 text-xs font-semibold text-muted">Day {d} on track</div>
            <ul className="space-y-2">
              {sessions.map((s, i) => s.day === d && (
                <li key={s.name} className={`rounded-md border p-2 transition-opacity duration-500 ${KIND_STYLE[s.kind]} ${i <= tl.step ? 'opacity-100' : 'opacity-25'}`} aria-hidden={i > tl.step ? true : undefined}>
                  <div className="text-sm font-semibold">{s.name}</div>
                  <div className="text-xs text-muted">{s.detail}</div>
                  <div className="mt-1 text-[11px] text-muted">{s.ref}</div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

const Q_STEPS = [
  { title: 'Q1: all cars, 18 minutes', text: 'Every car may go out. At the end the slowest cars are out for good.' },
  { title: 'End of Q1', text: 'The slowest cars take the last places on the grid. Everyone else has their Q1 times deleted.' },
  { title: 'Q2: 15 minutes', text: 'After a 7-minute break the remaining cars run again from scratch.' },
  { title: 'End of Q2', text: 'The same number of cars are out again and take the places just ahead of the Q1 drop-outs.' },
  { title: 'Q3: 13 minutes', text: 'The last 10 cars fight for pole. Their positions 1 to 10 are decided by their best Q3 time.' },
];

function QualifyingView() {
  const [cars, setCars] = useState(22);
  const el = eliminationCounts(cars);
  const tl = useTimeline(Q_STEPS.length, 3200);
  if (!el) return null;
  const q2Cars = cars - el.q1Out;
  const status = (pos: number): 'in' | 'q1' | 'q2' | 'q3' => (pos > q2Cars ? 'q1' : pos > 10 ? 'q2' : 'q3');
  // Which cars have already been knocked out at this step of the animation.
  const knocked = (pos: number) => (status(pos) === 'q1' && tl.step >= 1) || (status(pos) === 'q2' && tl.step >= 3);
  const text = `${Q_STEPS[tl.step]!.text} With ${cars} cars, ${el.q1Out} go out after Q1 and ${el.q2Out} after Q2; ${10} reach Q3.`;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4">
        <Segmented<string> value={String(cars)} onChange={(v) => { setCars(Number(v)); tl.reset(); }} label="Cars on the grid" options={[{ value: '20', label: '20' }, { value: '22', label: '22' }, { value: '24', label: '24' }]} />
        <Controls tl={tl} labels={Q_STEPS.map((s) => s.title)} />
      </div>
      <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 md:grid-cols-12" role="list" aria-label="Cars by final qualifying position">
        {Array.from({ length: cars }, (_, i) => i + 1).map((pos) => {
          const out = knocked(pos);
          const final = tl.step === 4 && pos <= 10;
          return (
            <div
              key={pos}
              role="listitem"
              className={`num rounded-md border px-1 py-2 text-center text-xs transition-all duration-500 ${out ? 'border-line bg-panel2 text-muted opacity-50' : final ? (pos === 1 ? 'border-accent bg-accent text-white' : 'border-accent/60 bg-accent/15') : 'border-line bg-panel'}`}
            >
              <div className="font-semibold">{out || final ? `P${pos}` : '·'}</div>
              <div className="text-[10px] opacity-70">{out ? (status(pos) === 'q1' ? 'Q1' : 'Q2') : final ? (pos === 1 ? 'pole' : 'Q3') : 'on track'}</div>
            </div>
          );
        })}
      </div>
      <div className="rounded-lg border border-line bg-panel2 p-3 text-sm" role="status" aria-live="polite">
        <b>{Q_STEPS[tl.step]!.title}.</b> {text}
      </div>
      <p className="text-[11px] text-muted">Positions are the final qualifying classification (B2.4.3): places 1 to 10 for Q3, then the Q2 drop-outs, then the Q1 drop-outs. Break between rounds: 7 minutes (B2.4.2).</p>
    </div>
  );
}

const DRIVERS = ['Aldo', 'Bruno', 'Carla', 'Dani', 'Elsa', 'Felix', 'Gabi', 'Hugo', 'Ines', 'Joao'];

const PRESETS: { label: string; penalties: Record<string, number> }[] = [
  { label: 'No penalties', penalties: {} },
  { label: 'Pole sitter drops 3', penalties: { Aldo: 3 } },
  { label: 'Two drivers land on the same slot', penalties: { Aldo: 2, Bruno: 1 } },
  { label: 'Slot beyond the grid', penalties: { Bruno: 12 } },
  { label: 'More than 15 places', penalties: { Carla: 16 } },
];

function GridView() {
  const [penalties, setPenalties] = useState<Record<string, number>>({ Aldo: 3 });
  const entries: GridEntry[] = DRIVERS.map((id, i) => ({ id, qualifying: i + 1, penalty: penalties[id] ?? 0 }));
  const grid = buildGrid(entries);
  const set = (id: string, v: number) => setPenalties((p) => ({ ...p, [id]: v }));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Examples">
        {PRESETS.map((p) => (
          <button key={p.label} type="button" onClick={() => setPenalties(p.penalties)} className="rounded-md border border-line bg-panel2 px-2.5 py-1 text-xs hover:border-accent">
            {p.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_1fr]">
        <div>
          <div className="mb-1 text-xs font-semibold text-muted">Qualifying order and penalty places</div>
          <ul className="space-y-1">
            {entries.map((e) => (
              <li key={e.id} className="rounded-md border border-line px-2 py-1">
                <Slider label={`${ordinal(e.qualifying)}: ${e.id}`} value={e.penalty} min={0} max={20} onChange={(v) => set(e.id, v)} format={(v) => (v === 0 ? 'no penalty' : `+${v} places`)} />
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="mb-1 text-xs font-semibold text-muted">Starting grid</div>
          <ol className="space-y-1" aria-label="Starting grid">
            {grid.map((id, i) => {
              const from = DRIVERS.indexOf(id) + 1;
              const moved = from - (i + 1);
              return (
                <li key={id} className={`flex items-center gap-2 rounded-md border px-2 py-1.5 text-sm transition-all duration-500 ${moved < 0 ? 'border-warn/60 bg-warn/10' : moved > 0 ? 'border-good/60 bg-good/10' : 'border-line'}`}>
                  <span className="num w-7 text-muted">P{i + 1}</span>
                  <span className="flex-1">{id}</span>
                  <span className="num text-xs text-muted">{moved === 0 ? 'unchanged' : moved < 0 ? `▼ ${-moved} (qualified ${ordinal(from)})` : `▲ ${moved} (qualified ${ordinal(from)})`}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <p className="text-[11px] text-muted">
        B2.5.4 b: penalised drivers get a temporary slot (qualifying position plus penalty); on a shared slot the slowest keeps it; unpenalised drivers fill the free slots in qualifying order; over 15 places goes behind everyone.
      </p>
    </div>
  );
}
