// Explainer: the points table and how its column is chosen (A2.2), the countback tie-break (A2.1.4 c)
// and the Constructors’ position coefficient for aerodynamic testing (F4.6.1).
import { useMemo, useState } from 'react';
import { Segmented } from '../../components/ui';
import {
  COLUMN_LABEL, RACE_POINTS_COLUMNS, SPRINT_POINTS, ordinal, racePoints, racePointsColumn, sprintPoints, sprintScores, tieBreak,
  type PointsColumn, type Standing,
} from '../../lib/rules';
import { AnimFrame, Slider } from './timeline';

type View = 'race' | 'sprint' | 'tie' | 'constructors';

const RACE_LAPS = 60;
const SPRINT_LAPS = 17;

export default function Points({ caption }: { caption?: string }) {
  const [view, setView] = useState<View>('race');
  return (
    <AnimFrame title="Points calculator" caption={caption}>
      <div className="mb-4">
        <Segmented<View>
          value={view}
          onChange={setView}
          label="Show"
          options={[
            { value: 'race', label: 'Race' },
            { value: 'sprint', label: 'Sprint' },
            { value: 'tie', label: 'Tie-break' },
            { value: 'constructors', label: 'Constructors’ coefficient' },
          ]}
        />
      </div>
      {view === 'race' && <RaceView />}
      {view === 'sprint' && <SprintView />}
      {view === 'tie' && <TieView />}
      {view === 'constructors' && <ConstructorsView />}
    </AnimFrame>
  );
}

function RaceView() {
  const [laps, setLaps] = useState(60);
  const [position, setPosition] = useState(1);
  const [clean, setClean] = useState(true);
  const column = racePointsColumn(laps, RACE_LAPS, clean);
  const pts = racePoints(position, column);
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.2fr]">
      <div className="space-y-4">
        <Slider label={`Laps completed by the leader (race is ${RACE_LAPS} laps)`} value={laps} min={0} max={RACE_LAPS} onChange={setLaps} format={(v) => `${v} laps · ${Math.round((v / RACE_LAPS) * 100)} %`} />
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted">
          <input type="checkbox" checked={clean} onChange={(e) => setClean(e.target.checked)} className="accent-[var(--accent)]" />
          The leader had two consecutive laps without a Safety Car or VSC
        </label>
        <div>
          <div className="mb-1 text-xs text-muted">Finishing position</div>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Finishing position">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={position === p}
                onClick={() => setPosition(p)}
                className={`num h-8 w-9 rounded-md border text-xs ${position === p ? 'border-accent bg-accent text-white' : 'border-line bg-panel2 hover:border-accent'}`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-line bg-panel2 p-3 text-sm" role="status" aria-live="polite">
          {column === null ? (
            <>No points are awarded: {clean ? 'the leader has not completed two laps' : 'there were not two clean consecutive laps'}.</>
          ) : (
            <>
              Column <b>{COLUMN_LABEL[column]}</b> applies. P{position} scores <b className="num text-lg text-accent">{pts}</b> point{pts === 1 ? '' : 's'}.
            </>
          )}
        </div>
      </div>
      <PointsTable columns={[1, 2, 3, 4]} active={column} position={position} />
    </div>
  );
}

function PointsTable({ columns, active, position }: { columns: PointsColumn[]; active: PointsColumn | null; position: number }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-center text-xs">
        <thead>
          <tr className="text-muted">
            <th className="px-2 py-1 text-left font-medium">Pos.</th>
            {columns.map((c) => (
              <th key={c} className={`px-2 py-1 font-medium ${active === c ? 'text-accent' : ''}`}>{COLUMN_LABEL[c]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 10 }, (_, i) => i + 1).map((p) => (
            <tr key={p} className={p === position ? 'bg-accent/10' : ''}>
              <td className="px-2 py-1 text-left">{ordinal(p)}</td>
              {columns.map((c) => {
                const v = RACE_POINTS_COLUMNS[c][p - 1];
                const here = active === c;
                return (
                  <td key={c} className={`num px-2 py-1 ${here ? 'bg-accent/15 font-semibold' : 'text-muted'} ${here && p === position ? 'ring-1 ring-accent' : ''}`}>
                    {v ?? '–'}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SprintView() {
  const [laps, setLaps] = useState(17);
  const scores = sprintScores(laps, SPRINT_LAPS);
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.2fr]">
      <div className="space-y-4">
        <Slider label={`Laps completed by the leader (sprint is ${SPRINT_LAPS} laps)`} value={laps} min={0} max={SPRINT_LAPS} onChange={setLaps} format={(v) => `${v} laps · ${Math.round((v / SPRINT_LAPS) * 100)} %`} />
        <div className="rounded-lg border border-line bg-panel2 p-3 text-sm" role="status" aria-live="polite">
          {scores ? 'At least half of the distance was completed, so the sprint scores.' : 'Less than 50 % of the sprint distance: no points at all (A2.2.2).'}
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-2" aria-label="Sprint points">
        {SPRINT_POINTS.map((p, i) => (
          <div key={i} className="w-12 text-center">
            <div className={`mx-auto w-full rounded-t bg-accent/70 transition-[height] duration-500`} style={{ height: scores ? `${p * 9 + 8}px` : '4px' }} />
            <div className="num mt-1 text-sm font-semibold">{scores ? sprintPoints(i + 1) : 0}</div>
            <div className="text-[11px] text-muted">{ordinal(i + 1)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface Scenario { name: string; a: Standing; b: Standing; note: string }

const SCENARIOS: Scenario[] = [
  {
    name: 'Wins decide',
    note: 'Both have 100 points. A has more victories, so A is ahead, whatever the other results are.',
    a: { id: 'Driver A', points: 100, raceResults: [1, 1, 1, 2, 5, 6, 9], qualifyingResults: [1, 2, 3] },
    b: { id: 'Driver B', points: 100, raceResults: [1, 1, 2, 2, 2, 2, 3], qualifyingResults: [1, 1, 1] },
  },
  {
    name: 'Second places decide',
    note: 'Same points and same number of wins, so the count moves down to second places.',
    a: { id: 'Driver A', points: 100, raceResults: [1, 1, 2, 3, 3, 4], qualifyingResults: [1, 1, 3] },
    b: { id: 'Driver B', points: 100, raceResults: [1, 1, 2, 2, 4, 5], qualifyingResults: [1, 2, 2] },
  },
  {
    name: 'Qualifying decides',
    note: 'Identical race results. Only now does the same count get applied to qualifying results.',
    a: { id: 'Driver A', points: 100, raceResults: [1, 2, 3, 4], qualifyingResults: [1, 1, 3] },
    b: { id: 'Driver B', points: 100, raceResults: [1, 2, 3, 4], qualifyingResults: [1, 2, 2] },
  },
];

function TieView() {
  const [i, setI] = useState(0);
  const sc = SCENARIOS[i]!;
  const result = useMemo(() => tieBreak(sc.a, sc.b), [sc]);
  const rowsFor = (s: Standing, qualifying: boolean) => Array.from({ length: 5 }, (_, k) => (qualifying ? (s.qualifyingResults ?? []) : s.raceResults).filter((r) => r === k + 1).length);
  const phase = result.reason.includes('qualifying') ? 'qualifying' : 'race';
  const deciding = result.order === 0 ? -1 : (() => {
    const a = rowsFor(sc.a, phase === 'qualifying');
    const b = rowsFor(sc.b, phase === 'qualifying');
    return a.findIndex((v, k) => v !== b[k]);
  })();
  return (
    <div className="space-y-4">
      <Segmented<string> value={String(i)} onChange={(v) => setI(Number(v))} options={SCENARIOS.map((s, k) => ({ value: String(k), label: s.name }))} />
      <p className="text-sm text-muted">{sc.note}</p>
      {([['race', 'Counts of finishing positions in races'], ['qualifying', 'Counts of qualifying positions (only if races are identical)']] as const).map(([which, title]) => {
        const rowsA = rowsFor(sc.a, which === 'qualifying');
        const rowsB = rowsFor(sc.b, which === 'qualifying');
        const active = phase === which;
        return (
          <div key={which} className={`rounded-lg border p-3 ${active ? 'border-accent' : 'border-line opacity-70'}`}>
            <div className="mb-2 text-xs font-semibold">{title}</div>
            <table className="w-full text-center text-xs">
              <thead>
                <tr className="text-muted"><th className="text-left font-medium">Count of</th>{[1, 2, 3, 4, 5].map((p) => <th key={p} className="font-medium">{ordinal(p)}</th>)}</tr>
              </thead>
              <tbody>
                {[sc.a, sc.b].map((s, r) => (
                  <tr key={s.id}>
                    <td className="py-1 text-left">{s.id}</td>
                    {(r === 0 ? rowsA : rowsB).map((v, k) => (
                      <td key={k} className={`num py-1 ${active && k === deciding ? 'bg-accent/20 font-bold text-accent' : ''}`}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
      <div className="rounded-lg border border-line bg-panel2 p-3 text-sm" role="status" aria-live="polite">
        Result: <b>{result.order < 0 ? sc.a.id : result.order > 0 ? sc.b.id : 'Nobody'}</b> is ahead, with {result.reason}.
      </div>
    </div>
  );
}

const COEFFICIENTS = [70, 75, 80, 85, 90, 95, 100, 105, 110, 115];

function ConstructorsView() {
  const [pos, setPos] = useState(1);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        The wind-tunnel allowance of a team is 320 runs multiplied by a coefficient that depends on its Constructors’ position (F4.6.1). Click a position.
      </p>
      <ul className="space-y-1">
        {COEFFICIENTS.map((c, i) => {
          const runs = Math.ceil((320 * c) / 100);
          return (
            <li key={c}>
              <button type="button" onClick={() => setPos(i + 1)} aria-pressed={pos === i + 1} className={`flex w-full items-center gap-2 rounded px-1 py-0.5 text-left text-xs ${pos === i + 1 ? 'bg-accent/10' : 'hover:bg-panel2'}`}>
                <span className="w-24 shrink-0">{i === 9 ? '10th or lower' : ordinal(i + 1)}</span>
                <span className="relative h-4 flex-1 rounded bg-panel2">
                  <span className={`absolute inset-y-0 left-0 rounded ${pos === i + 1 ? 'bg-accent' : 'bg-accent/50'} transition-[width] duration-500`} style={{ width: `${(runs / 368) * 100}%` }} />
                </span>
                <span className="num w-36 shrink-0 whitespace-nowrap text-right">{runs} runs · {c} %</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="rounded-lg border border-line bg-panel2 p-3 text-sm" role="status" aria-live="polite">
        {pos === 10 ? '10th or lower (or a new team)' : ordinal(pos)}: <b>{Math.ceil((320 * COEFFICIENTS[pos - 1]!) / 100)}</b> wind-tunnel runs, <b>{(80 * COEFFICIENTS[pos - 1]!) / 100}</b> hours of wind-on time and <b>{(400 * COEFFICIENTS[pos - 1]!) / 100}</b> hours of occupancy per testing period.
      </div>
    </div>
  );
}
