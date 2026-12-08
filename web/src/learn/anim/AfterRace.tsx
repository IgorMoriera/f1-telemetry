// Explainer: what happens between the chequered flag and the final result, with three “be the scrutineer”
// gauges built on limits from Section C (mass C4.1, plank C3.6.1 d, fuel energy flow C5.2.3).
import { useState, type ReactNode } from 'react';
import { AnimFrame, Controls, Slider, useTimeline } from './timeline';

const FUEL_LIMIT = 3000; // MJ/h, C5.2.3
const PLANK_MIN = 8; // mm after wear, C3.6.1 d

function Verdict({ ok, pass, fail }: { ok: boolean; pass: string; fail: string }) {
  return (
    <div className={`rounded-md border px-3 py-2 text-sm ${ok ? 'border-good/60 bg-good/10' : 'border-accent bg-accent/10'}`} role="status" aria-live="polite">
      <b>{ok ? 'Within the limit. ' : 'Over the line. '}</b>
      {ok ? pass : fail}
    </div>
  );
}

function Scales() {
  const [delta, setDelta] = useState(1.2);
  const ok = delta >= 0;
  return (
    <div className="space-y-3">
      <Slider label="Weighed mass compared with the minimum (car, tyres, driver, no fuel)" value={delta} min={-3} max={5} step={0.1} onChange={setDelta} format={(v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)} kg`} />
      <Verdict ok={ok} pass="The car is at or above the minimum mass: 724 kg plus the nominal tyre mass (726 kg in qualifying)." fail="Below the minimum mass the car may be disqualified, unless the shortfall comes from the accidental loss of a component (B3.2.3)." />
    </div>
  );
}

function Checks() {
  const [plank, setPlank] = useState(9.4);
  const [fuel, setFuel] = useState(2950);
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div className="space-y-3">
        <Slider label="Plank (skid) thickness at the edge of a hole" value={plank} min={7.4} max={10.4} step={0.1} onChange={setPlank} format={(v) => `${v.toFixed(1)} mm`} />
        <Verdict ok={plank >= PLANK_MIN} pass="New planks are 10 mm ± 0.2 mm; wear is accepted down to 8 mm (C3.6.1 d)." fail="Thinner than the 8 mm that wear may take it to: the plank is out of compliance (C3.6.1 d)." />
      </div>
      <div className="space-y-3">
        <Slider label="Fuel energy flow recorded by the Fuel Flow Meter" value={fuel} min={2800} max={3150} step={5} onChange={setFuel} format={(v) => `${v} MJ/h`} />
        <Verdict ok={fuel <= FUEL_LIMIT} pass="At or under 3,000 MJ/h (C5.2.3)." fail="Above 3,000 MJ/h, the limit in C5.2.3. The flow is converted from mass using the fuel’s measured energy density (C5.2.6)." />
      </div>
    </div>
  );
}

function PenaltyEffect() {
  const [penalty, setPenalty] = useState(5);
  const base = [
    { name: 'Car A', time: 5400.0 },
    { name: 'Car B', time: 5403.2 },
    { name: 'Car C', time: 5410.9 },
  ];
  const final = base.map((c, i) => ({ ...c, time: c.time + (i === 0 ? penalty : 0) })).sort((a, b) => a.time - b.time);
  const fmt = (s: number) => `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`;
  return (
    <div className="space-y-3">
      <Slider label="Time penalty added to Car A after the finish (B1.9.6 d)" value={penalty} min={0} max={30} step={5} onChange={setPenalty} format={(v) => (v === 0 ? 'none' : `+${v} s`)} />
      <ol className="space-y-1" aria-label="Classification after the penalty">
        {final.map((c, i) => (
          <li key={c.name} className="flex items-center gap-2 rounded-md border border-line px-2 py-1.5 text-sm transition-all duration-500">
            <span className="num w-7 text-muted">P{i + 1}</span>
            <span className="flex-1">{c.name}</span>
            <span className="num text-xs">{fmt(c.time)}</span>
          </li>
        ))}
      </ol>
      <p className="text-[11px] text-muted">Car A finished 3.2 s ahead of Car B. A 5 s penalty changes the order; a 5 s penalty on a driver who won by 8 s would not. Invented times.</p>
    </div>
  );
}

interface Step { title: string; text: string; refs: string[]; body?: ReactNode }

const STEPS: Step[] = [
  { title: 'Chequered flag', text: 'The flag is shown at the Control Line as soon as the leader has covered the full distance, or at the end of the lap after the time limit ran out. Each car receives it as it crosses the line.', refs: ['B5.16.1', 'B2.5.3'] },
  { title: 'Straight into the parc fermé', text: 'Cars drive directly to the parc fermé, with no outside help and nothing handed to them. Only the winner may celebrate on the way, if it is safe and does not delay the podium. Inside, only officials and at most three team members per car are allowed.', refs: ['B5.16.3', 'B3.6.1', 'B3.6.3'] },
  { title: 'On the scales', text: 'Any classified car may be weighed, driver included. A driver who must leave the car first asks for separate weighing so the weights can be added. Drivers stay fully dressed until weighed.', refs: ['B3.2.2', 'B3.6.4', 'C4.1'], body: <Scales /> },
  { title: 'The scrutineers’ checks', text: 'The scrutineers can check any car at any time, including right after the race, and can have it taken apart or ask for parts to be sent for examination. These are two of the limits they read.', refs: ['B3.1.4', 'C3.6.1 d', 'C5.2.3'], body: <Checks /> },
  { title: 'The stewards publish', text: 'The stewards publish the findings of each check. The results show no figure unless a car is in breach. Time penalties given after the finish are added to the race time and the order is recomputed.', refs: ['B3.1.8', 'B1.9.6 d'], body: <PenaltyEffect /> },
  { title: 'The provisional result becomes the result', text: 'The provisional classification is published after the race. It is the only valid result, subject to amendments under the International Sporting Code and the regulations, such as the changes made in the previous two steps.', refs: ['B2.5.5 c'] },
];

export default function AfterRace({ caption }: { caption?: string }) {
  const tl = useTimeline(STEPS.length, 6000);
  const step = STEPS[tl.step]!;
  return (
    <AnimFrame title="From chequered flag to final result" caption={caption} announce={`${step.title}. ${step.text}`}>
      <div className="mb-4"><Controls tl={tl} labels={STEPS.map((s) => s.title)} /></div>
      <ol className="mb-4 flex items-center gap-1" aria-hidden>
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex flex-1 items-center gap-1">
            <span className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i <= tl.step ? 'bg-accent' : 'bg-line'}`} />
          </li>
        ))}
      </ol>
      <div className="space-y-3">
        <h3 className="text-base font-semibold">{tl.step + 1}. {step.title}</h3>
        <p className="text-sm">{step.text}</p>
        {step.body}
        <ul className="flex flex-wrap gap-1.5">
          {step.refs.map((r) => (
            <li key={r} className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted">{r}</li>
          ))}
        </ul>
      </div>
    </AnimFrame>
  );
}
