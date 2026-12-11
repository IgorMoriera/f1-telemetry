// Pieces shared by the Statistics pages: number tiles, "what this says" notes, a picker for several drivers,
// teams or seasons, and the two chart shapes used everywhere: a distribution with its normal curve, and a box plot.
import { useRef, useState, type ReactNode } from 'react';
import { ColorDot } from '../../components/badges';
import { baseOption, categoryAxis, valueAxis, type Theme } from '../../components/chartHelpers';
import { EChart } from '../../components/EChart';
import { Empty, ErrorBox, Panel, riseAt, Spinner, useSeen } from '../../components/ui';
import { ensureContrast } from '../../lib/colors';
import { box, histogram, normalCurve, summary } from '../../lib/distributions';

export function Tile({ value, label, note, index = 0 }: { value: ReactNode; label: string; note?: ReactNode; index?: number }) {
  return (
    <div className="rise rounded-xl border border-line bg-panel p-4" style={riseAt(index)}>
      <div className="num text-2xl font-semibold tracking-tight sm:text-3xl">{value}</div>
      <div className="mt-1 text-sm">{label}</div>
      {note && <div className="mt-1 text-xs text-muted">{note}</div>}
    </div>
  );
}

/** Mounts its content only once scrolled to, so heavy data further down does not hold up the top of the page. */
export function WhenSeen({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  return <div ref={ref} className={seen ? undefined : 'min-h-64'}>{seen ? children : <Spinner />}</div>;
}

/** The plain-language reading of the chart above it. */
export function Insight({ children }: { children: ReactNode }) {
  return <p className="mt-3 rounded-md border-l-2 border-accent bg-panel2 px-3 py-2 text-sm">{children}</p>;
}

/** Which way a value has been moving: `change` above zero is rising, below is falling, zero is about the same. */
export interface Trend { change: number; hint: string }

export interface CompareRow<T> {
  label: string;
  /** One line under the label saying how to read the numbers. */
  hint?: string;
  value: (item: T) => number;
  show: (v: number, item: T) => ReactNode;
  /** Which end of the scale earns the star; null when neither is better. */
  best: 'high' | 'low' | null;
  /** An arrow in front of the value, for the items it can be worked out for. */
  trend?: (item: T) => Trend | null;
}

/** ▲ rising, ▼ falling, = about the same. Green when that is the better direction for the row, amber when worse. */
function TrendMark({ trend, best }: { trend: Trend; best: 'high' | 'low' | null }) {
  const flat = trend.change === 0;
  const tone = flat || !best ? 'text-muted' : (best === 'high') === trend.change > 0 ? 'text-good' : 'text-warn';
  const word = flat ? 'about the same' : trend.change > 0 ? 'rising' : 'falling';
  return (
    <span className={`mr-1.5 inline-block w-3 text-center text-[10px] ${tone}`} title={`${word} · ${trend.hint}`} role="img" aria-label={`${word}. ${trend.hint}`}>
      {flat ? '=' : trend.change > 0 ? '▲' : '▼'}
    </span>
  );
}

/** Drivers, teams or seasons side by side: one column each, with a star on the best value of a row. */
export function CompareTable<T>({ info, title, note, legend, items, keyOf, head, rows }: {
  info: string;
  title: string;
  note: string;
  /** Explains the arrows, shown under the table when any row has them. */
  legend?: ReactNode;
  items: T[];
  keyOf: (item: T) => string;
  head: (item: T) => ReactNode;
  rows: CompareRow<T>[];
}) {
  const arrows = rows.some((row) => items.some((item) => row.trend?.(item)));
  return (
    <Panel title={title} info={info} right={<span className="text-xs text-muted">{note}</span>}>
      <div className="-m-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="px-4 py-3"><span className="sr-only">Measure</span></th>
              {items.map((item) => <th key={keyOf(item)} className="px-3 py-3 text-right align-bottom">{head(item)}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const values = items.map(row.value);
              const valid = values.filter(Number.isFinite);
              // A tie between everyone earns no star: it would not tell the columns apart.
              const best = row.best && valid.some((v) => v !== valid[0]) ? (row.best === 'high' ? Math.max(...valid) : Math.min(...valid)) : null;
              return (
                <tr key={row.label} className="border-t border-line">
                  <th className="px-4 py-2 text-left font-normal text-muted">
                    {row.label}
                    {row.hint && <span className="block text-xs opacity-70">{row.hint}</span>}
                  </th>
                  {items.map((item, i) => {
                    const trend = Number.isFinite(values[i]) ? row.trend?.(item) : null;
                    return (
                      <td key={keyOf(item)} className={`num px-3 py-2 text-right ${values[i] === best ? 'font-bold' : ''}`}>
                        {trend && <TrendMark trend={trend} best={row.best} />}
                        {Number.isFinite(values[i]) ? row.show(values[i], item) : '–'}
                        {values[i] === best && <span className="ml-1 text-accent" title="Best of those compared">★</span>}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
        {arrows && legend && <p className="border-t border-line px-4 py-2.5 text-xs text-muted">{legend}</p>}
      </div>
    </Panel>
  );
}

/**
 * Loading, error and empty states around one chart. While `loading` the old picture is never left on screen: it
 * would belong to the previous choice, under the new one's label.
 */
export function Chart({ option, loading, error, height = 320, empty = 'No data for this selection.', loadingLabel }: {
  option: Record<string, unknown> | null;
  loading?: boolean;
  error?: unknown;
  height?: number;
  empty?: string;
  loadingLabel?: string;
}) {
  if (error) return <ErrorBox error={error} />;
  if (loading) return <div className="grid place-items-center" style={{ height }}><Spinner label={loadingLabel} /></div>;
  return option ? <EChart option={option} height={height} /> : <Empty>{empty}</Empty>;
}

export interface Choice { value: string; label: string }

/** The strip of choices at the top of a section, in the same box as on the Analysis page. `right` holds the years. */
export function FilterBar({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-panel px-4 py-3">
      {children}
      {right && <div className="ml-auto flex flex-wrap items-center gap-3">{right}</div>}
    </div>
  );
}

/** Pick up to `max` items by typing a name; each choice becomes a chip, in its own colour, that can be removed. */
export function MultiPicker({ noun, choices, value, onChange, colors, listId, mark, hideName = false, max = 4 }: {
  noun: string;
  choices: Choice[];
  value: string[];
  onChange: (v: string[]) => void;
  colors: string[];
  listId: string;
  /** The picture in a chip: a driver's photo or a team's symbol. */
  mark?: (value: string) => ReactNode;
  /** For teams, whose symbol says enough on its own. */
  hideName?: boolean;
  max?: number;
}) {
  const [text, setText] = useState('');
  const labelOf = (v: string) => choices.find((c) => c.value === v)?.label ?? v;
  const type = (next: string) => {
    const hit = choices.find((c) => c.label.toLowerCase() === next.trim().toLowerCase());
    if (hit && !value.includes(hit.value)) {
      onChange([...value, hit.value]);
      setText('');
    } else setText(next);
  };
  return (
    <>
      {value.map((v, i) => (
        <span
          key={v}
          className="inline-flex items-center gap-1.5 rounded-full py-0.5 pl-1 pr-1 text-sm"
          style={{ background: `${colors[i]}33`, boxShadow: `inset 0 0 0 1.5px ${colors[i]}` }}
        >
          {mark ? mark(v) : <ColorDot color={colors[i]} className="ml-2" />}
          {!hideName && <span className="font-medium">{labelOf(v)}</span>}
          <button
            type="button"
            aria-label={`Remove ${labelOf(v)}`}
            disabled={value.length === 1}
            onClick={() => onChange(value.filter((x) => x !== v))}
            className="grid h-6 w-6 place-items-center rounded-full text-muted hover:text-fg disabled:opacity-30 pointer-coarse:h-8 pointer-coarse:w-8"
          >
            ×
          </button>
        </span>
      ))}
      {value.length < max ? (
        <>
          <input
            list={listId}
            value={text}
            onChange={(e) => type(e.target.value)}
            placeholder={`Add a ${noun} to compare…`}
            aria-label={`Add a ${noun}`}
            className="w-56 rounded-md border border-line bg-panel2 px-2 py-1.5 text-sm text-fg pointer-coarse:py-2.5"
          />
          <datalist id={listId}>
            {choices.filter((c) => !value.includes(c.value)).map((c) => <option key={c.value} value={c.label} />)}
          </datalist>
        </>
      ) : (
        <span className="text-xs text-muted">Remove one to add another.</span>
      )}
    </>
  );
}

const SPARE = ['#4da3ff', '#ffd33d', '#3ddc84', '#ff7ad9', '#ff9f43', '#b18cff', '#e8eaf0'];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const apart = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));

/** One colour per compared item: its own colour when no earlier item looks like it, otherwise a spare one. */
export function distinctColors(own: (string | null | undefined)[], panel: string): string[] {
  const used: string[] = [];
  for (const colour of own) {
    const options = [colour, ...SPARE].filter((c): c is string => !!c && /^#[0-9a-f]{6}$/i.test(c)).map((c) => ensureContrast(c, panel));
    used.push(options.find((c) => used.every((u) => apart(u, c) > 100)) ?? options[0]);
  }
  return used;
}

export interface Series { name: string; color: string; values: number[] }

/** Share of values per bin (stepped area) with the normal curve of the same mean and spread (dashed). */
export function distributionOption(th: Theme, series: Series[], o: {
  min: number; max: number; width: number; xName: string;
  format?: (v: number) => string;
  /** Name of one bin in the tooltip, when "from x to y" would read badly. */
  binLabel?: (x0: number) => string;
}) {
  const fmt = o.format ?? ((v: number) => String(Math.round(v * 100) / 100));
  const filled = series.filter((s) => s.values.length > 1);
  if (!filled.length) return null;
  const bins = filled.map((s) => histogram(s.values, o.min, o.max, o.width));
  return {
    ...baseOption(th),
    tooltip: {
      ...baseOption(th).tooltip,
      axisPointer: { type: 'line' },
      formatter: (p: { axisValue: number }[]) => {
        const i = Math.min(bins[0].length - 1, Math.max(0, Math.floor((p[0].axisValue - o.min) / o.width)));
        const head = o.binLabel ? o.binLabel(bins[0][i].x0) : `${o.xName}: ${fmt(bins[0][i].x0)} to ${fmt(bins[0][i].x1)}`;
        return [head, ...filled.map((s, k) => `${s.name}: ${(100 * bins[k][i].share).toFixed(1)}% (${bins[k][i].count})`)].join('<br/>');
      },
    },
    legend: { top: 0, textStyle: { color: th.muted, fontSize: 11 }, data: filled.map((s) => s.name) },
    grid: { left: 44, right: 16, top: 34, bottom: 44 },
    xAxis: valueAxis(th, { min: o.min, max: o.max, name: o.xName, nameLocation: 'middle', nameGap: 28, axisLabel: { color: th.muted, formatter: fmt } }),
    yAxis: valueAxis(th, { axisLabel: { color: th.muted, formatter: '{value}%' } }),
    series: filled.flatMap((s, k) => {
      const steps = bins[k].map((b) => [b.x0, 100 * b.share]);
      steps.push([o.max, steps[steps.length - 1][1]]);
      const curve = normalCurve(summary(s.values), o.min, o.max, o.width).map(([x, y]) => [x, 100 * y]);
      return [
        { name: s.name, type: 'line', step: 'end', data: steps, symbol: 'none', lineStyle: { color: s.color, width: 1.5 }, itemStyle: { color: s.color }, areaStyle: { color: s.color, opacity: filled.length === 1 ? 0.45 : 0.14 } },
        { name: s.name, type: 'line', data: curve, symbol: 'none', smooth: true, lineStyle: { color: filled.length === 1 ? th.fg : s.color, width: 2, type: 'dashed' }, itemStyle: { color: s.color } },
      ];
    }),
  };
}

/** One box per item: middle half of the values, the median line, whiskers and the outliers as dots. */
export function boxOption(th: Theme, items: Series[], o: { yName: string; format?: (v: number) => string; inverse?: boolean; zeroLine?: boolean; min?: number; hideOutliers?: boolean }) {
  const fmt = o.format ?? ((v: number) => String(Math.round(v * 100) / 100));
  const filled = items.map((s) => ({ ...s, box: box(s.values) })).filter((s) => s.box !== null);
  if (!filled.length) return null;
  const crowded = filled.length > 6;
  return {
    ...baseOption(th),
    tooltip: {
      ...baseOption(th).tooltip,
      trigger: 'item',
      formatter: (p: { seriesType: string; dataIndex: number; value: number[] }) => {
        if (p.seriesType === 'scatter') return `${filled[p.value[0]].name}: ${fmt(p.value[1])} (outlier)`;
        const s = filled[p.dataIndex];
        const b = s.box!;
        return `<b>${s.name}</b><br/>Median: ${fmt(b.median)}<br/>Middle half: ${fmt(b.q1)} to ${fmt(b.q3)}<br/>Whiskers: ${fmt(b.lo)} to ${fmt(b.hi)}<br/>${b.n} values`;
      },
    },
    grid: { left: 52, right: 12, top: 30, bottom: crowded ? 62 : 30 },
    xAxis: categoryAxis(th, filled.map((s) => s.name), { axisLabel: { color: th.fg, interval: 0, rotate: crowded ? 45 : 0, fontSize: 11 } }),
    yAxis: valueAxis(th, { name: o.yName, scale: true, inverse: o.inverse, min: o.min, axisLabel: { color: th.muted, formatter: fmt } }),
    series: [
      {
        type: 'boxplot',
        boxWidth: [8, 46],
        data: filled.map((s) => ({
          value: [s.box!.lo, s.box!.q1, s.box!.median, s.box!.q3, s.box!.hi],
          itemStyle: { color: `${s.color}40`, borderColor: s.color, borderWidth: 2 },
        })),
        ...(o.zeroLine ? { markLine: { silent: true, symbol: 'none', label: { show: false }, lineStyle: { color: th.muted, type: 'dashed' }, data: [{ yAxis: 0 }] } } : {}),
      },
      {
        type: 'scatter',
        symbolSize: 4,
        data: o.hideOutliers ? [] : filled.flatMap((s, i) => s.box!.outliers.slice(0, 150).map((v) => ({ value: [i, v], itemStyle: { color: s.color, opacity: 0.5 } }))),
      },
    ],
  };
}
