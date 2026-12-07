import { useEffect, useMemo, useRef } from 'react';
import { chartTheme, EChart, type ChartInstance } from '../components/EChart';
import { COMPOUND_COLORS } from '../lib/colors';
import { lapTime } from '../lib/format';
import type { DriverStyle } from '../lib/styles';
import type { LapRow } from '../data/session';

interface Props {
  laps: LapRow[];
  styles: Record<string, DriverStyle>;
  selected: string[]; // "NOR:18"
  withTelemetry: Set<string>;
  onToggle: (key: string) => void;
  hideSlow: boolean;
  fuelCorrect: boolean;
  totalLaps: number;
  isRace: boolean;
}

/** Fuel-load correction in ms (documented in content/charts.ts): 0.03 s per kg with a 100 kg start load. */
export function fuelCorrection(lap: number, totalLaps: number): number {
  const remaining = Math.max(totalLaps - lap + 1, 0) / Math.max(totalLaps, 1);
  return 0.03 * 100 * remaining * 1000;
}

export function LapTimesChart({ laps, styles, selected, withTelemetry, onToggle, hideSlow, fuelCorrect, totalLaps, isRace }: Props) {
  const handler = useRef(onToggle);
  handler.current = onToggle;
  const chart = useRef<ChartInstance | null>(null);

  const option = useMemo(() => {
    const th = chartTheme();
    const drivers = [...new Set(laps.map((l) => l.driver))];
    const sel = new Set(selected);
    const series = drivers.map((drv) => {
      const st = styles[drv];
      const rows = laps.filter((l) => l.driver === drv && l.lap_ms != null && (!hideSlow || l.is_valid));
      return {
        name: drv, type: 'scatter', symbol: st?.symbol ?? 'circle', z: 3,
        // Series-level colour so the legend swatch matches the driver's line colour (points override it per item).
        itemStyle: { color: st?.color ?? '#999' },
        data: rows.map((l) => {
          const key = `${l.driver}:${l.lap}`;
          const y = (l.lap_ms as number) - (fuelCorrect && isRace ? fuelCorrection(l.lap, totalLaps) : 0);
          const isSel = sel.has(key);
          const hasTel = withTelemetry.has(key);
          return {
            value: [l.lap, y], key, lap: l,
            symbolSize: isSel ? 15 : hasTel ? 9 : 6,
            itemStyle: {
              color: st?.color ?? '#999', opacity: hasTel || isSel ? 1 : 0.45,
              borderColor: isSel ? th.fg : l.compound ? COMPOUND_COLORS[l.compound] ?? 'transparent' : 'transparent',
              borderWidth: isSel ? 2.5 : 1.6,
            },
          };
        }),
      };
    });
    return {
      animation: false, backgroundColor: 'transparent', textStyle: { color: th.fg },
      grid: { left: 64, right: 18, top: 34, bottom: 44 },
      legend: { top: 0, textStyle: { color: th.muted, fontSize: 11 } },
      tooltip: {
        trigger: 'item', backgroundColor: th.panel, borderColor: th.grid, textStyle: { color: th.fg, fontSize: 12 },
        formatter: (p: { data: { lap: LapRow; value: number[]; key: string } }) => {
          const l = p.data.lap;
          const extra = [l.compound ? `${l.compound} · age ${l.tyre_age ?? '?'}` : null, l.track_status !== 'green' ? l.track_status.toUpperCase() : null,
            withTelemetry.has(p.data.key) ? 'click to load telemetry' : 'no telemetry for this lap'].filter(Boolean).join('<br/>');
          return `<b>${l.driver}</b> lap ${l.lap}<br/>${lapTime(p.data.value[1])}<br/><span style="color:${th.muted}">${extra}</span>`;
        },
      },
      xAxis: { type: 'value', name: 'Lap', nameLocation: 'middle', nameGap: 26, min: 0, axisLabel: { color: th.muted }, splitLine: { lineStyle: { color: th.grid, opacity: 0.4 } }, nameTextStyle: { color: th.muted } },
      yAxis: { type: 'value', scale: true, axisLabel: { color: th.muted, formatter: (v: number) => lapTime(v) }, splitLine: { lineStyle: { color: th.grid, opacity: 0.5 } } },
      toolbox: { right: 8, top: 0, feature: { dataZoom: { yAxisIndex: 'none', title: { zoom: 'Zoom', back: 'Undo' } }, restore: { title: 'Reset' } }, iconStyle: { borderColor: th.muted } },
      series,
    };
  }, [laps, styles, selected, withTelemetry, hideSlow, fuelCorrect, totalLaps, isRace]);

  useEffect(() => {
    // Drag-to-zoom is on by default so "drag to zoom" in the help text works without picking the tool first.
    chart.current?.dispatchAction({ type: 'takeGlobalCursor', key: 'dataZoomSelect', dataZoomSelectActive: true });
  }, [option]);

  return (
    <EChart
      option={option}
      height={330}
      onReady={(c) => {
        chart.current = c;
        c.on('click', (p) => {
          const d = p.data as { key?: string } | undefined;
          if (d?.key) handler.current(d.key);
        });
      }}
    />
  );
}
