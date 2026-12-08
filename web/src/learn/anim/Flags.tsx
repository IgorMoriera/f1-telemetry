// Explainer: flags, VSC, Safety Car and red flag on an animated track. The track is a schematic, not to scale.
// Each step lists the rule it illustrates (Section B or ISC Appendix H) so the movement can be checked.
import { useEffect, useRef, useState } from 'react';
import { Segmented } from '../../components/ui';
import { AnimFrame, Controls, useTimeline, type Timeline } from './timeline';

type Flag = 'g' | 'y' | 'yy' | 'vsc' | 'sc' | 'red';

interface Step {
  title: string;
  text: string;
  refs: string[];
  /** One state per marshal sector, starting at the start/finish line. */
  flags: Flag[];
  message?: string;
  /** Leader speed in laps per second (schematic). */
  speed: number;
  /** Gap of each car behind the leader, as a fraction of a lap. Negative means ahead of the leader. */
  gaps: number[];
  safetyCar?: boolean;
  incident?: boolean;
  /** Cars shown in the pit lane. */
  pit?: boolean;
  /** The Safety Car is heading into the pit lane. */
  scIn?: boolean;
  /** Indices of cars to outline as "lapped". */
  lapped?: number[];
}

const SPREAD = [0, 0.07, 0.14, 0.21, 0.3, 0.38, 0.46];
const TIGHT = [0, 0.03, 0.06, 0.09, 0.12, 0.15, 0.18];
const ALL = (f: Flag): Flag[] => [f, f, f, f, f, f];
// The stopped car sits just after post 3, so that post shows the flag and post 2 the one before it.
const NEAR_INCIDENT = (before: Flag, at: Flag): Flag[] => ['g', 'g', before, at, 'g', 'g'];

const SCENARIOS: Record<string, { label: string; steps: Step[] }> = {
  yellow: {
    label: 'Yellow flags',
    steps: [
      { title: 'Green: racing', text: 'The track is clear. Green flags and lights, overtaking is allowed.', refs: ['ISC App. H 2.5.5 (g)'], flags: ALL('g'), speed: 0.055, gaps: SPREAD },
      { title: 'Single waved yellow', text: 'A car has stopped beside the track. The post before it waves a single yellow: slow down, do not overtake, be ready to change direction.', refs: ['ISC App. H 2.5.5 (b)', 'B1.8.4 a'], flags: NEAR_INCIDENT('g', 'y'), speed: 0.04, gaps: SPREAD, incident: true },
      { title: 'Double waved yellow', text: 'The car is partly on the track and marshals are working. Two yellow flags: slow down significantly and be ready to stop. In qualifying the lap must be abandoned.', refs: ['ISC App. H 2.5.5 (b)', 'B1.8.4 b'], flags: NEAR_INCIDENT('y', 'yy'), speed: 0.026, gaps: SPREAD, incident: true },
      { title: 'Green again', text: 'The hazard has gone. The first post after it waves green: yellow-flag restrictions end and overtaking is allowed again.', refs: ['ISC App. H 2.5.5 (g)'], flags: ALL('g'), speed: 0.055, gaps: SPREAD },
    ],
  },
  vsc: {
    label: 'Virtual Safety Car',
    steps: [
      { title: 'Double yellow is not enough', text: 'A hazard needs double waved yellows, and marshals or drivers may be in danger. The Race Director can call the VSC instead of a real Safety Car.', refs: ['B5.12'], flags: NEAR_INCIDENT('y', 'yy'), speed: 0.026, gaps: SPREAD, incident: true },
      { title: 'VSC deployed', text: 'All panels show VSC. Every car slows to a speed that keeps it above the minimum time in each sector; nobody overtakes, and gaps stay as they were. Pit entry is allowed only for a tyre change.', refs: ['B5.12.1', 'B5.12.2 b', 'B5.12.2 c', 'B5.12.3'], flags: ALL('vsc'), message: 'VSC DEPLOYED', speed: 0.02, gaps: SPREAD, incident: true },
      { title: 'VSC ending', text: 'The message goes out, and between 10 and 15 seconds later the panels turn green. Drivers must already be above the minimum time when the green appears.', refs: ['B5.12.4', 'B5.12.2 b'], flags: ALL('vsc'), message: 'VSC ENDING', speed: 0.022, gaps: SPREAD, incident: true },
      { title: 'Racing resumes at once', text: 'The panels are green. Racing continues immediately; the lights go out after 30 seconds. Laps under the VSC count as race laps.', refs: ['B5.12.4', 'B5.12.5'], flags: ALL('g'), speed: 0.055, gaps: SPREAD },
    ],
  },
  sc: {
    label: 'Safety Car',
    steps: [
      { title: 'Danger on the track', text: 'Competitors or officials are in immediate physical danger, but the race does not need to stop. This is the case for the Safety Car.', refs: ['B5.13'], flags: NEAR_INCIDENT('y', 'yy'), speed: 0.026, gaps: SPREAD, incident: true },
      { title: 'Safety Car deployed', text: 'The Safety Car joins the track with its orange lights on, wherever the leader is. The field forms a queue behind it, at most ten car lengths apart, and nobody overtakes.', refs: ['B5.13.1', 'B5.13.2 b', 'B5.13.2 c'], flags: ALL('sc'), message: 'SAFETY CAR DEPLOYED', speed: 0.03, gaps: TIGHT, safetyCar: true, incident: true },
      { title: 'Lapped cars may unlap', text: 'If it is safe, lapped cars are told they may overtake. The Safety Car’s green light is lit and they pass the cars on the lead lap and the Safety Car.', refs: ['B5.13.4 c'], flags: ALL('sc'), message: 'LAPPED CARS MAY NOW OVERTAKE', speed: 0.03, gaps: [0, 0.03, 0.06, 0.09, 0.12, -0.03, -0.05], safetyCar: true, incident: true, lapped: [5, 6] },
      { title: 'Lapped cars rejoin the back', text: 'Having passed, the lapped cars take up position at the back of the queue without overtaking anyone else. The Safety Car returns to the pits at the end of the next lap unless it is still needed.', refs: ['B5.13.4 c', 'B5.13.5 b'], flags: ALL('sc'), speed: 0.03, gaps: [0, 0.03, 0.06, 0.09, 0.12, 0.15, 0.18], safetyCar: true, incident: true, lapped: [5, 6] },
      { title: 'Safety Car in this lap', text: 'The orange lights go out: the Safety Car will enter the pit lane at the end of the lap. The leader may now set the pace.', refs: ['B5.13.6'], flags: ALL('sc'), message: 'SAFETY CAR IN THIS LAP', speed: 0.034, gaps: TIGHT, safetyCar: true, scIn: true },
      { title: 'Green flag: restart', text: 'A green flag or green light is shown at the Control Line, the yellow flags go and racing restarts. Every lap under the Safety Car counted as a race lap.', refs: ['B5.13.6', 'B5.13.7'], flags: ALL('g'), speed: 0.055, gaps: SPREAD },
    ],
  },
  red: {
    label: 'Red flag',
    steps: [
      { title: 'The track is blocked', text: 'The incident is too serious for a neutralisation: the track cannot be used safely.', refs: ['B5.14'], flags: NEAR_INCIDENT('y', 'yy'), speed: 0.026, gaps: SPREAD, incident: true },
      { title: 'Red flag', text: 'Red flags are shown at every post and the Control Line. Overtaking is forbidden, the pit-lane exit is closed and every car goes slowly into the pit lane.', refs: ['B5.14.2', 'ISC App. H 2.5.4.1 (b)'], flags: ALL('red'), message: 'RED FLAG - RACE SUSPENDED', speed: 0.02, gaps: SPREAD, incident: true, pit: true },
      { title: 'The clock keeps running', text: 'Timing does not stop. The length of the suspension is added to the two-hour race limit, up to three hours in total.', refs: ['B5.14.2', 'B2.5.3 b'], flags: ALL('red'), speed: 0, gaps: SPREAD, incident: true, pit: true },
      { title: 'Resumption', text: 'When the track is clear the race restarts through the resumption procedure (B5.15, not covered here). If it cannot restart, the results are taken at the end of the penultimate lap before the red flag.', refs: ['B5.15', 'B5.14.2'], flags: ALL('g'), speed: 0.05, gaps: SPREAD },
    ],
  },
};

const PATH = 'M150,70 L450,70 C530,70 565,115 543,163 C520,212 470,250 400,250 L220,250 C140,250 90,220 80,172 C70,120 92,70 150,70 Z';
const CAR_COLORS = ['#e10600', '#3ecf8e', '#38bdf8', '#f5a524', '#a78bfa', '#f472b6', '#94a3b8'];
const SECTORS = 6;
const PIT_START = { x: 205, y: 90 };
const SC_PIT = { x: 420, y: 90 };
const FLAG_FILL: Record<Flag, string> = { g: '#3ecf8e', y: '#f5c518', yy: '#f5c518', vsc: '#f5c518', sc: '#f5c518', red: '#ef4444' };

const mod1 = (x: number) => ((x % 1) + 1) % 1;

function Track({ step, reduced }: { step: Step; reduced: boolean }) {
  const pathRef = useRef<SVGPathElement>(null);
  const carRefs = useRef<(SVGGElement | null)[]>([]);
  const scRef = useRef<SVGGElement | null>(null);
  const postRefs = useRef<(SVGGElement | null)[]>([]);
  // Simulation state lives in a ref and is drawn straight into the SVG, so 60 fps never re-renders React.
  const sim = useRef({ lead: 0.3, gaps: SPREAD.slice(), speed: 0.055, pit: 0, sc: 0, scPit: 0 });

  useEffect(() => {
    const path = pathRef.current;
    if (!path || typeof path.getTotalLength !== 'function') return undefined;
    const total = path.getTotalLength();
    const pointAt = (p: number) => path.getPointAtLength(mod1(p) * total);
    const s = sim.current;

    const draw = () => {
      CAR_COLORS.forEach((_, i) => {
        const g = carRefs.current[i];
        if (!g) return;
        const track = pointAt(s.lead - (s.gaps[i] ?? 0));
        const x = track.x + (PIT_START.x + i * 22 - track.x) * s.pit;
        const y = track.y + (PIT_START.y - track.y) * s.pit;
        g.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
      });
      const scg = scRef.current;
      if (scg) {
        const track = pointAt(s.lead + 0.07);
        const x = track.x + (SC_PIT.x - track.x) * s.scPit;
        const y = track.y + (SC_PIT.y - track.y) * s.scPit;
        scg.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
        scg.setAttribute('opacity', s.sc.toFixed(2));
      }
      postRefs.current.forEach((g, k) => {
        if (!g) return;
        const at = pointAt(k / SECTORS);
        const ahead = pointAt(k / SECTORS + 0.001);
        // Push each post off the track, away from the middle of the circuit (the path runs clockwise).
        const nx = ahead.y - at.y;
        const ny = at.x - ahead.x;
        const len = Math.hypot(nx, ny) || 1;
        g.setAttribute('transform', `translate(${(at.x + (nx / len) * 24).toFixed(1)},${(at.y + (ny / len) * 24).toFixed(1)})`);
      });
    };

    if (reduced) {
      // No motion: jump straight to the layout of this step.
      s.gaps = step.gaps.slice();
      s.speed = step.speed;
      s.pit = step.pit ? 1 : 0;
      s.sc = step.safetyCar ? 1 : 0;
      s.scPit = step.scIn ? 1 : 0;
      draw();
      return undefined;
    }

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const ease = 1 - Math.exp(-dt * 2.2);
      s.speed += (step.speed - s.speed) * ease;
      s.lead += s.speed * dt;
      s.gaps = s.gaps.map((g, i) => g + ((step.gaps[i] ?? g) - g) * ease);
      s.pit += ((step.pit ? 1 : 0) - s.pit) * ease;
      s.sc += ((step.safetyCar ? 1 : 0) - s.sc) * ease;
      s.scPit += ((step.scIn ? 1 : 0) - s.scPit) * ease;
      draw();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [reduced, step]);

  return (
    <svg viewBox="0 0 620 320" role="img" aria-label="Schematic circuit with seven cars and six marshal posts" className="h-auto w-full">
      <path d={PATH} fill="none" className="stroke-line" strokeWidth="26" strokeLinejoin="round" />
      <path ref={pathRef} d={PATH} fill="none" className="stroke-muted" strokeWidth="1" strokeDasharray="4 6" />
      {/* start/finish line */}
      <line x1="150" y1="56" x2="150" y2="84" stroke="currentColor" className="text-fg" strokeWidth="3" strokeDasharray="3 3" />
      <text x="150" y="104" textAnchor="middle" className="fill-muted" fontSize="10">Start / finish</text>
      {/* pit lane */}
      <rect x="190" y="82" width="250" height="16" rx="4" className="fill-panel2 stroke-line" />
      <text x="315" y="112" textAnchor="middle" className="fill-muted" fontSize="9">Pit lane</text>
      {/* stopped car */}
      {step.incident && (
        <g transform="translate(405,262)">
          <circle r="7" fill="#ef4444" opacity="0.9" />
          <text y="-11" textAnchor="middle" className="fill-fg" fontSize="9">stopped car</text>
        </g>
      )}
      {/* marshal posts */}
      {Array.from({ length: SECTORS }, (_, k) => (
        <g key={k} ref={(el) => { postRefs.current[k] = el; }}>
          <rect x="-7" y="-5" width="14" height="10" rx="2" fill={FLAG_FILL[step.flags[k] ?? 'g']} />
          {step.flags[k] === 'yy' && <rect x="-7" y="6" width="14" height="10" rx="2" fill={FLAG_FILL.yy} />}
          {(step.flags[k] === 'vsc' || step.flags[k] === 'sc') && (
            <text y="-10" textAnchor="middle" className="fill-fg" fontSize="8" fontWeight="700">{step.flags[k]?.toUpperCase()}</text>
          )}
        </g>
      ))}
      {/* safety car */}
      <g ref={scRef} opacity="0">
        <rect x="-12" y="-7" width="24" height="14" rx="4" fill="#f5a524" />
        <text y="3" textAnchor="middle" fontSize="8" fontWeight="800" fill="#111">SC</text>
      </g>
      {/* cars */}
      {CAR_COLORS.map((c, i) => (
        <g key={i} ref={(el) => { carRefs.current[i] = el; }}>
          <circle r="8" fill={c} stroke={step.lapped?.includes(i) ? '#fff' : 'rgba(0,0,0,.35)'} strokeWidth={step.lapped?.includes(i) ? 2.5 : 1} />
          <text y="3" textAnchor="middle" fontSize="8" fontWeight="700" fill="#111">{i + 1}</text>
        </g>
      ))}
    </svg>
  );
}

function ScenarioPlayer({ id }: { id: string }) {
  const sc = SCENARIOS[id]!;
  const tl: Timeline = useTimeline(sc.steps.length, 5000);
  const step = sc.steps[tl.step]!;
  return (
    <>
      <div className="mb-3"><Controls tl={tl} labels={sc.steps.map((s) => s.title)} /></div>
      <div className="grid grid-cols-1 gap-4">
        <div className="rounded-lg border border-line bg-panel2 p-2">
          <Track step={step} reduced={tl.reduced} />
          <p className="px-2 pb-1 text-[11px] text-muted">Schematic, not to scale. Numbered dots are cars; the white ring marks lapped cars.</p>
        </div>
        <div className="space-y-3" aria-live="polite">
          <h3 className="text-base font-semibold">{step.title}</h3>
          {step.message && <div className="inline-block rounded-md border border-warn/60 bg-warn/15 px-2 py-1 text-xs font-bold tracking-wide text-warn">{step.message}</div>}
          <p className="text-sm">{step.text}</p>
          <ul className="flex flex-wrap gap-1.5">
            {step.refs.map((r) => (
              <li key={r} className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted">{r}</li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}

export default function Flags({ caption }: { caption?: string }) {
  const [scenario, setScenario] = useState('yellow');
  return (
    <AnimFrame title="Flags and neutralisations on track" caption={caption} announce={`Scenario: ${SCENARIOS[scenario]!.label}`}>
      <div className="mb-3">
        <Segmented<string> value={scenario} onChange={setScenario} label="Scenario" options={Object.entries(SCENARIOS).map(([value, s]) => ({ value, label: s.label }))} />
      </div>
      <ScenarioPlayer key={scenario} id={scenario} />
    </AnimFrame>
  );
}
