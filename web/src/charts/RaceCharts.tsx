// Race-level charts: tyre stints, running positions, pit lane time, qualifying gap.
import { useMemo } from 'react';
import { ChartCard } from '../components/ChartCard';
import { chartTheme, EChart } from '../components/EChart';
import type { LapRow, PitRow, ResultRow, StintRow } from '../data/session';
import { COMPOUND_COLORS, COMPOUND_LETTER, textOn } from '../lib/colors';
import { lapTime } from '../lib/format';
import type { DriverStyle } from '../lib/styles';

export function StintsChart({ stints, order }: { stints: StintRow[]; order: string[] }) {
  const option = useMemo(() => {
    const th = chartTheme();
    const drivers = order.filter((d) => stints.some((s) => s.driver === d));
    const maxStint = Math.max(...stints.map((s) => s.stint), 1);
    const series = Array.from({ length: maxStint }, (_, i) => i + 1).map((n) => ({
      name: `Stint ${n}`, type: 'bar', stack: 'laps', barWidth: '62%',
      data: drivers.map((d) => {
        const s = stints.find((x) => x.driver === d && x.stint === n);
        const c = s?.compound ?? 'UNKNOWN';
        return s ? { value: s.lap_end - s.lap_start + 1, s, itemStyle: { color: COMPOUND_COLORS[c] ?? '#777', borderColor: th.panel, borderWidth: 1.5 },
          label: { show: true, formatter: COMPOUND_LETTER[c] ?? '?', color: textOn(COMPOUND_COLORS[c] ?? '#777'), fontSize: 10 } } : { value: 0 };
      }),
    }));
    return {
      animation: false, backgroundColor: 'transparent', textStyle: { color: th.fg },
      grid: { left: 52, right: 16, top: 10, bottom: 28 },
      tooltip: {
        trigger: 'item', backgroundColor: th.panel, borderColor: th.grid, textStyle: { color: th.fg, fontSize: 12 },
        formatter: (p: { data: { s?: StintRow } }) => {
          const s = p.data.s;
          return s ? `<b>${s.driver}</b> stint ${s.stint}<br/>${s.compound ?? '?'} · laps ${s.lap_start}–${s.lap_end}<br/>tyre age at start: ${s.tyre_age_start ?? 0}` : '';
        },
      },
      xAxis: { type: 'value', name: 'Lap', nameLocation: 'middle', nameGap: 20, nameTextStyle: { color: th.muted }, axisLabel: { color: th.muted }, splitLine: { lineStyle: { color: th.grid, opacity: 0.4 } } },
      yAxis: { type: 'category', data: drivers, inverse: true, axisLabel: { color: th.fg, fontSize: 11 }, axisLine: { show: false }, axisTick: { show: false } },
      series,
    };
  }, [stints, order]);
  return (
    <ChartCard id="stints">
      <EChart option={option} height={Math.max(260, order.length * 22 + 50)} />
    </ChartCard>
  );
}

export function PositionsChart({ laps, styles, selected }: { laps: LapRow[]; styles: Record<string, DriverStyle>; selected: string[] }) {
  const option = useMemo(() => {
    const th = chartTheme();
    const drivers = [...new Set(laps.map((l) => l.driver))];
    const series = drivers.map((d) => {
      const st = styles[d];
      const on = selected.length === 0 || selected.includes(d);
      return {
        name: d, type: 'line', showSymbol: false, symbol: st?.symbol, z: on ? 3 : 1,
        data: laps.filter((l) => l.driver === d && l.position != null).map((l) => [l.lap, l.position]),
        lineStyle: { color: st?.color ?? '#888', type: st?.dash ?? 'solid', width: on ? 2.4 : 1, opacity: on ? 1 : 0.35 }, itemStyle: { color: st?.color },
        emphasis: { focus: 'series' },
        endLabel: { show: on, formatter: d, color: st?.color, fontSize: 10 },
      };
    });
    return {
      animation: false, backgroundColor: 'transparent', textStyle: { color: th.fg },
      grid: { left: 40, right: 44, top: 10, bottom: 28 },
      tooltip: { trigger: 'item', backgroundColor: th.panel, borderColor: th.grid, textStyle: { color: th.fg, fontSize: 12 }, formatter: (p: { seriesName: string; value: number[] }) => `<b>${p.seriesName}</b> lap ${p.value[0]}: P${p.value[1]}` },
      xAxis: { type: 'value', name: 'Lap', nameLocation: 'middle', nameGap: 20, nameTextStyle: { color: th.muted }, axisLabel: { color: th.muted }, splitLine: { lineStyle: { color: th.grid, opacity: 0.3 } } },
      yAxis: { type: 'value', inverse: true, min: 1, max: Math.max(20, drivers.length), interval: 1, axisLabel: { color: th.muted, formatter: (v: number) => `P${v}` }, splitLine: { lineStyle: { color: th.grid, opacity: 0.3 } } },
      series,
    };
  }, [laps, styles, selected]);
  return (
    <ChartCard id="positions" footer="Selected drivers are highlighted; the others fade into the background.">
      <EChart option={option} height={420} />
    </ChartCard>
  );
}

export function PitChart({ pit, styles, teamOf }: { pit: PitRow[]; styles: Record<string, DriverStyle>; teamOf: (d: string) => string | null }) {
  const option = useMemo(() => {
    const th = chartTheme();
    const rows = pit.filter((p) => p.lane_ms != null && p.lane_ms < 90000).sort((a, b) => (a.lane_ms as number) - (b.lane_ms as number));
    return {
      animation: false, backgroundColor: 'transparent', textStyle: { color: th.fg },
      grid: { left: 52, right: 16, top: 10, bottom: 56 },
      tooltip: { trigger: 'item', backgroundColor: th.panel, borderColor: th.grid, textStyle: { color: th.fg, fontSize: 12 }, formatter: (p: { data: { p: PitRow } }) => `<b>${p.data.p.driver}</b> lap ${p.data.p.lap}<br/>pit lane ${((p.data.p.lane_ms as number) / 1000).toFixed(2)} s${p.data.p.stop_ms ? `<br/>stationary ${(p.data.p.stop_ms / 1000).toFixed(2)} s` : ''}<br/>${teamOf(p.data.p.driver) ?? ''}` },
      xAxis: { type: 'category', data: rows.map((r) => `${r.driver} L${r.lap}`), axisLabel: { color: th.muted, rotate: 60, fontSize: 10 } },
      yAxis: { type: 'value', name: 's', scale: true, axisLabel: { color: th.muted }, splitLine: { lineStyle: { color: th.grid, opacity: 0.4 } } },
      series: [{ type: 'bar', data: rows.map((r) => ({ value: (r.lane_ms as number) / 1000, p: r, itemStyle: { color: styles[r.driver]?.color ?? '#888' } })) }],
    };
  }, [pit, styles, teamOf]);
  return (
    <ChartCard id="pit_stops" footer="Time from pit-lane entry to exit. Stops under a red flag are very long and not representative.">
      <EChart option={option} height={300} />
    </ChartCard>
  );
}

export function QualiGapChart({ results, styles }: { results: ResultRow[]; styles: Record<string, DriverStyle> }) {
  const option = useMemo(() => {
    const th = chartTheme();
    const rows = results.filter((r) => r.duration_ms != null).sort((a, b) => (a.duration_ms as number) - (b.duration_ms as number));
    const pole = rows[0]?.duration_ms ?? 0;
    return {
      animation: false, backgroundColor: 'transparent', textStyle: { color: th.fg },
      grid: { left: 52, right: 40, top: 10, bottom: 28 },
      tooltip: { trigger: 'item', backgroundColor: th.panel, borderColor: th.grid, textStyle: { color: th.fg, fontSize: 12 }, formatter: (p: { data: { r: ResultRow } }) => `<b>${p.data.r.driver}</b> ${lapTime(p.data.r.duration_ms)}<br/>+${(((p.data.r.duration_ms as number) - pole) / 1000).toFixed(3)} s (${((((p.data.r.duration_ms as number) - pole) / pole) * 100).toFixed(2)}%)` },
      xAxis: { type: 'value', name: '% slower than pole', nameLocation: 'middle', nameGap: 20, nameTextStyle: { color: th.muted }, axisLabel: { color: th.muted }, splitLine: { lineStyle: { color: th.grid, opacity: 0.4 } } },
      yAxis: { type: 'category', data: rows.map((r) => r.driver), inverse: true, axisLabel: { color: th.fg, fontSize: 11 }, axisLine: { show: false }, axisTick: { show: false } },
      series: [{ type: 'bar', barWidth: '60%', data: rows.map((r) => ({ value: (((r.duration_ms as number) - pole) / pole) * 100, r, itemStyle: { color: styles[r.driver]?.color ?? '#888' } })), label: { show: true, position: 'right', color: th.muted, fontSize: 10, formatter: (p: { value: number }) => `${p.value.toFixed(2)}%` } }],
    };
  }, [results, styles]);
  return (
    <ChartCard id="quali_gap">
      <EChart option={option} height={Math.max(260, results.length * 20 + 40)} />
    </ChartCard>
  );
}
