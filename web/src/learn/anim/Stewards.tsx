// Explainer: the menu of penalties the stewards can use (B1.9.5) and a Super Licence simulator that shows how
// penalty points pile up, expire after 12 months and trigger a one-race suspension at 12 (A3.3.1 b).
// The dates and points in the simulator are invented examples, not any real driver’s record.
import { useMemo, useState } from 'react';
import { Segmented } from '../../components/ui';
import { POINT_LIFETIME_MONTHS, SUSPENSION_POINTS, addMonths, simulateLicence, totalOn, type PenaltyEvent } from '../../lib/rules';
import { AnimFrame, Controls, useTimeline } from './timeline';

type View = 'menu' | 'licence';

export default function Stewards({ caption }: { caption?: string }) {
  const [view, setView] = useState<View>('menu');
  return (
    <AnimFrame title="Penalties and licence points" caption={caption}>
      <div className="mb-4">
        <Segmented<View> value={view} onChange={setView} label="Show" options={[{ value: 'menu', label: 'Penalty menu' }, { value: 'licence', label: 'Super Licence simulator' }]} />
      </div>
      {view === 'menu' ? <Menu /> : <Licence />}
    </AnimFrame>
  );
}

const MENU: { key: string; name: string; what: string; how: string; ref: string }[] = [
  { key: 'a', name: '5-second penalty', what: 'Five seconds are added to the race time.', how: 'The driver stops in the pit box for 5 s at the next pit stop, or, if there is no further stop, 5 s are added to the finishing time. No work may be done on the car during those seconds.', ref: 'B1.9.5 a; B1.9.6 b' },
  { key: 'b', name: '10-second penalty', what: 'Ten seconds are added to the race time.', how: 'Served in the same way as the 5-second penalty.', ref: 'B1.9.5 b; B1.9.6 b' },
  { key: 'c', name: 'Drive-through', what: 'Drive through the pit lane without stopping.', how: 'At most two crossings of the Control Line on track are allowed after notification. If imposed after the end, 20 s are added to the race time.', ref: 'B1.9.5 c; B1.9.6 c, d' },
  { key: 'd', name: 'Stop-and-go', what: 'Stop in the pit box for 10 seconds and rejoin.', how: 'No work may be done on the car. If imposed after the end, 30 s are added to the race time.', ref: 'B1.9.5 d; B1.9.6 c, d' },
  { key: 'e', name: 'A time penalty', what: 'A time added to the race time, other than those above.', how: 'The article lists it as a separate option, without a fixed value.', ref: 'B1.9.5 e' },
  { key: 'f', name: 'Driver reprimand', what: 'A formal warning on the driver’s record.', how: 'Five reprimands in the same championship, at least four for driving, give an automatic ten-place grid penalty.', ref: 'B1.9.5 f' },
  { key: 'g', name: 'Team reprimand', what: 'A formal warning to the team (the Competitor).', how: 'Not tied to a single driver.', ref: 'B1.9.5 g' },
  { key: 'h', name: 'Grid-place drop', what: 'Start further back at the next sprint or race the driver takes part in within 12 months.', how: 'Penalties for the same race are added up and applied with the grid algorithm. Beyond 15 cumulative places the driver starts behind everyone.', ref: 'B1.9.5 h; B2.5.4' },
  { key: 'i', name: 'Disqualification', what: 'Removal from the results.', how: 'Also used after the race, for example when the car is found below the minimum mass.', ref: 'B1.9.5 i; B3.2.3' },
  { key: 'j', name: 'Suspension', what: 'The driver cannot take part in the next Competition.', how: 'Also the automatic result of reaching 12 penalty points on the Super Licence.', ref: 'B1.9.5 j; A3.3.1 b' },
];

function Menu() {
  const [open, setOpen] = useState('a');
  const item = MENU.find((m) => m.key === open)!;
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.1fr]">
      <ul className="grid grid-cols-2 gap-1.5" aria-label="Penalties the stewards may impose in a race">
        {MENU.map((m) => (
          <li key={m.key}>
            <button
              type="button"
              aria-pressed={open === m.key}
              onClick={() => setOpen(m.key)}
              className={`w-full rounded-md border px-2 py-2 text-left text-xs ${open === m.key ? 'border-accent bg-accent/15 font-semibold' : 'border-line bg-panel2 hover:border-accent'}`}
            >
              <span className="num mr-1 text-muted">{m.key}.</span>{m.name}
            </button>
          </li>
        ))}
      </ul>
      <div className="rounded-lg border border-line bg-panel2 p-3" role="status" aria-live="polite">
        <h3 className="text-sm font-semibold">{item.name}</h3>
        <p className="mt-1 text-sm">{item.what}</p>
        <p className="mt-2 text-xs text-muted">{item.how}</p>
        <p className="mt-3 inline-block rounded-full border border-line px-2 py-0.5 text-[11px] text-muted">{item.ref}</p>
        <p className="mt-3 text-[11px] text-muted">Listed in the order of the regulation, which does not rank them. The stewards pick the penalty for each incident (B1.9.3).</p>
      </div>
    </div>
  );
}

const PRESETS: { label: string; events: PenaltyEvent[] }[] = [
  { label: 'Points pile up', events: [{ date: '2026-02-10', points: 3 }, { date: '2026-04-19', points: 4 }, { date: '2026-07-12', points: 3 }, { date: '2026-09-06', points: 2 }] },
  { label: 'Points expire', events: [{ date: '2025-03-01', points: 4 }, { date: '2025-09-15', points: 4 }, { date: '2026-03-01', points: 2 }, { date: '2026-10-01', points: 4 }] },
  { label: 'One big penalty', events: [{ date: '2026-05-03', points: 12 }] },
];

const START = '2025-01-01';
const MONTHS = 24;
const W = 640;
const H = 230;
const PAD = { l: 34, r: 12, t: 12, b: 28 };
const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const SPAN = day(addMonths(START, MONTHS)) - day(START);
const x = (iso: string) => PAD.l + ((day(iso) - day(START)) / SPAN) * (W - PAD.l - PAD.r);
const MAX_Y = 14;
const y = (v: number) => PAD.t + (1 - Math.min(v, MAX_Y) / MAX_Y) * (H - PAD.t - PAD.b);

function Licence() {
  const [events, setEvents] = useState<PenaltyEvent[]>(PRESETS[0]!.events);
  const tl = useTimeline(MONTHS + 1, 450);
  const cursor = addMonths(START, tl.step);
  const steps = useMemo(() => simulateLicence(events), [events]);

  // A step line: hold the previous total until the date of each step, then jump.
  const path = useMemo(() => {
    let d = `M${x(START)},${y(0)}`;
    let prev = 0;
    for (const s of steps) {
      if (day(s.date) > day(addMonths(START, MONTHS))) break;
      if (day(s.date) < day(START)) {
        prev = s.total;
        d = `M${x(START)},${y(prev)}`;
        continue;
      }
      d += ` L${x(s.date)},${y(prev)} L${x(s.date)},${y(s.total)}`;
      prev = s.total;
    }
    return `${d} L${x(addMonths(START, MONTHS))},${y(prev)}`;
  }, [steps]);

  const now = totalOn(steps, cursor);
  const suspendedBy = steps.find((s) => s.kind === 'suspension' && s.date <= cursor);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {PRESETS.map((p) => (
          <button key={p.label} type="button" onClick={() => { setEvents(p.events); tl.reset(); }} className="rounded-md border border-line bg-panel2 px-2.5 py-1 text-xs hover:border-accent">
            {p.label}
          </button>
        ))}
        <button type="button" onClick={() => setEvents((e) => [...e, { date: cursor, points: 2 }])} className="rounded-md border border-line bg-panel2 px-2.5 py-1 text-xs hover:border-accent">
          Add 2 points on the cursor date
        </button>
      </div>
      <Controls tl={tl} />
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Penalty points on a Super Licence over 24 months" className="h-auto w-full rounded-lg border border-line bg-panel2">
        {[0, 4, 8, 12].map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className={v === SUSPENSION_POINTS ? 'stroke-accent' : 'stroke-line'} strokeDasharray={v === SUSPENSION_POINTS ? '5 4' : undefined} />
            <text x={PAD.l - 6} y={y(v) + 3} textAnchor="end" fontSize="10" className="fill-muted">{v}</text>
          </g>
        ))}
        <text x={W - PAD.r} y={y(SUSPENSION_POINTS) - 4} textAnchor="end" fontSize="10" className="fill-accent">12 points: suspension</text>
        {Array.from({ length: MONTHS / 3 + 1 }, (_, i) => addMonths(START, i * 3)).map((d) => (
          <text key={d} x={x(d)} y={H - 10} textAnchor="middle" fontSize="9" className="fill-muted">{d.slice(0, 7)}</text>
        ))}
        <path d={path} fill="none" className="stroke-accent" strokeWidth="2" />
        {events.filter((e) => day(e.date) >= day(START) && day(e.date) <= day(addMonths(START, MONTHS))).map((e, i) => (
          <g key={`${e.date}-${i}`}>
            <circle cx={x(e.date)} cy={y(totalOn(steps, e.date))} r="4" className="fill-accent" />
            <text x={x(e.date)} y={y(totalOn(steps, e.date)) - 8} textAnchor="middle" fontSize="9" className="fill-fg">+{e.points}</text>
          </g>
        ))}
        <line x1={x(cursor)} x2={x(cursor)} y1={PAD.t} y2={H - PAD.b} className="stroke-fg" strokeWidth="1" opacity="0.6" />
      </svg>
      <div className="rounded-lg border border-line bg-panel2 p-3 text-sm" role="status" aria-live="polite">
        On <b className="num">{cursor}</b> the licence carries <b className="num text-accent">{now}</b> penalty point{now === 1 ? '' : 's'}.
        {suspendedBy && <> The driver reached {SUSPENSION_POINTS} points on <b className="num">{suspendedBy.date}</b>: banned from the next Competition, and 12 points removed.</>}
      </div>
      <p className="text-[11px] text-muted">
        Rule (A3.3.1 b): each point stays {POINT_LIFETIME_MONTHS} months and is removed on its anniversary; at {SUSPENSION_POINTS} points the driver misses the next Competition and {SUSPENSION_POINTS} points are removed.
        The article does not say which points go when the total is above 12; this model removes the oldest first. Invented examples, not real records.
      </p>
    </div>
  );
}
