import { Fragment, useMemo, useState } from 'react';
import { ChartCard } from '../components/ChartCard';
import { delta } from '../lib/format';
import type { DriverStyle } from '../lib/styles';
import { cornerMetric, type LapTel } from '../lib/telemetry';

interface Props {
  laps: LapTel[];
  styles: Record<string, DriverStyle>;
  corners: { n: number; d_m: number }[];
  refKey: string | null;
}

/** One row per corner: braking point, minimum speed and exit speed of each lap, plus time vs the reference lap. */
export function CornerTable({ laps, styles, corners, refKey }: Props) {
  const ref = laps.find((l) => l.key === refKey) ?? laps[0];
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 }>({ key: 'n', dir: 1 });

  const rows = useMemo(() => {
    const list = corners.map((c) => ({ c, per: laps.map((l) => cornerMetric(l, c, ref)) }));
    const value = (r: (typeof list)[number]): number => {
      if (sort.key === 'n') return r.c.n;
      const idx = Number(sort.key.split(':')[1]);
      const m = r.per[idx];
      return sort.key.startsWith('dt') ? m?.dt ?? 0 : m?.minSpeed ?? 0;
    };
    return [...list].sort((a, b) => (value(a) - value(b)) * sort.dir);
  }, [laps, corners, ref, sort]);

  if (!corners.length || laps.length < 1) return null;
  const head = (key: string, label: string, color?: string) => (
    <th
      className="num cursor-pointer select-none whitespace-nowrap px-2 py-1 text-right hover:text-fg"
      onClick={() => setSort((s) => (s.key === key ? { key, dir: (-s.dir) as 1 | -1 } : { key, dir: 1 }))}
      style={color ? { color } : undefined}
    >
      {label}
      {sort.key === key ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}
    </th>
  );

  return (
    <ChartCard id="corner_table" footer="Min speed in km/h within ±60 m of the corner apex; Δt is measured from 50 m before to 100 m after the apex versus the reference lap.">
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="text-muted">
            <tr>
              {head('n', 'Corner')}
              {laps.map((l, i) => (
                <th key={`g${l.key}`} colSpan={3} className="px-2 py-1 text-center" style={{ color: styles[l.driver]?.color }}>
                  {l.driver} L{l.lap}
                  {l === ref ? ' (ref)' : ''}
                  <span className="hidden">{i}</span>
                </th>
              ))}
            </tr>
            <tr>
              <th />
              {laps.flatMap((l, i) => [
                <th key={`b${l.key}`} className="num px-2 py-1 text-right font-normal">Brake</th>,
                <Fragment key={`m${l.key}`}>{head(`min:${i}`, 'Min', styles[l.driver]?.color)}</Fragment>,
                <Fragment key={`t${l.key}`}>{l === ref ? <th className="px-2 py-1 text-right font-normal">Exit</th> : head(`dt:${i}`, 'Δt', styles[l.driver]?.color)}</Fragment>,
              ])}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.c.n} className="border-t border-line">
                <td className="num px-2 py-1 font-medium">T{r.c.n}</td>
                {laps.flatMap((l, i) => {
                  const m = r.per[i];
                  return [
                    <td key={`b${l.key}`} className="num px-2 py-1 text-right text-muted">{m.brakeAt != null ? `${m.brakeAt - r.c.d_m} m` : '–'}</td>,
                    <td key={`m${l.key}`} className="num px-2 py-1 text-right">{Number.isNaN(m.minSpeed) ? '–' : Math.round(m.minSpeed)}</td>,
                    l === ref ? (
                      <td key={`e${l.key}`} className="num px-2 py-1 text-right text-muted">{Math.round(m.exitSpeed)}</td>
                    ) : (
                      <td key={`d${l.key}`} className={`num px-2 py-1 text-right ${m.dt != null && m.dt < 0 ? 'text-good' : 'text-warn'}`}>{m.dt != null ? delta(m.dt) : '–'}</td>
                    ),
                  ];
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ChartCard>
  );
}
