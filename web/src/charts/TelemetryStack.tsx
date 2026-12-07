import { useMemo } from 'react';
import { chartTheme, EChart, type ChartInstance } from '../components/EChart';
import { ChartCard } from '../components/ChartCard';
import { delta } from '../lib/format';
import type { DriverStyle } from '../lib/styles';
import { deltaSeries, type LapTel } from '../lib/telemetry';

interface Props {
  laps: LapTel[];
  styles: Record<string, DriverStyle>;
  refKey: string | null;
  corners: { n: number; d_m: number }[];
  onCursor: (d: number | null) => void;
  expert: boolean;
}

type Channel = { id: string; label: string; get: (l: LapTel) => number[]; min?: number; max?: number; step?: boolean; unit?: string };

const CHANNELS: Channel[] = [
  { id: 'speed', label: 'Speed (km/h)', get: (l) => l.speed },
  { id: 'throttle', label: 'Throttle (%)', get: (l) => l.throttle, min: 0, max: 100 },
  { id: 'brake', label: 'Brake', get: (l) => l.brake, min: 0, max: 1, step: true },
  { id: 'gear', label: 'Gear', get: (l) => l.gear, min: 1, max: 8, step: true },
  { id: 'rpm', label: 'RPM', get: (l) => l.rpm },
];

export function TelemetryStack({ laps, styles, corners, onCursor, expert }: Omit<Props, 'refKey'>) {
  const channels = useMemo(() => (expert ? CHANNELS : CHANNELS.slice(0, 3)), [expert]);

  const options = useMemo(() => {
    const th = chartTheme();
    const lapLen = laps.length ? Math.max(...laps.map((l) => l.d[l.d.length - 1])) : 0;
    // Same driver can have several laps: lap number goes in the name, later laps get a thinner line.
    const perDriver: Record<string, number> = {};
    const seriesStyle = (l: LapTel) => {
      const st = styles[l.driver];
      const n = (perDriver[l.driver] = (perDriver[l.driver] ?? -1) + 1);
      return { color: st?.color ?? '#999', type: st?.dash ?? 'solid', width: n === 0 ? 2.2 : 1.6, opacity: n === 0 ? 1 : 0.85 };
    };
    const base = (showAxisLabel: boolean, name: string, extra: Record<string, unknown> = {}) => ({
      animation: false, backgroundColor: 'transparent', textStyle: { color: th.fg },
      grid: { left: 64, right: 18, top: 12, bottom: showAxisLabel ? 34 : 8 },
      axisPointer: { link: [{ xAxisIndex: 'all' }], lineStyle: { color: th.muted } },
      tooltip: {
        trigger: 'axis', backgroundColor: th.panel, borderColor: th.grid, textStyle: { color: th.fg, fontSize: 12 },
        axisPointer: { type: 'line' },
        formatter: (ps: { seriesName: string; value: number[]; color: string }[]) =>
          `<span style="color:${th.muted}">${Math.round(ps[0].value[0])} m</span><br/>` +
          ps.map((p) => `<span style="color:${p.color}">●</span> ${p.seriesName}: <b>${Math.round(p.value[1] * 10) / 10}</b>`).join('<br/>'),
      },
      xAxis: {
        type: 'value', min: 0, max: lapLen, name: showAxisLabel ? 'Distance (m)' : '', nameLocation: 'middle', nameGap: 22,
        axisLabel: { show: showAxisLabel, color: th.muted }, axisLine: { lineStyle: { color: th.grid } },
        splitLine: { show: true, lineStyle: { color: th.grid, opacity: 0.35 } }, nameTextStyle: { color: th.muted },
      },
      yAxis: { type: 'value', name, nameTextStyle: { color: th.muted, fontSize: 11, align: 'left' }, scale: true, axisLabel: { color: th.muted }, splitLine: { lineStyle: { color: th.grid, opacity: 0.4 } }, ...extra },
      dataZoom: [{ type: 'inside', xAxisIndex: 0, filterMode: 'none' }],
    });

    const cornerLines = corners.map((c) => ({
      xAxis: c.d_m, label: { formatter: `T${c.n}`, color: th.muted, fontSize: 10, position: 'insideEndTop' },
      lineStyle: { color: th.grid, type: 'dashed', opacity: 0.7 },
    }));

    const out: Record<string, Record<string, unknown>> = {};
    channels.forEach((ch, idx) => {
      for (const k of Object.keys(perDriver)) delete perDriver[k];
      const series = laps.map((l) => {
        const s = seriesStyle(l);
        return {
          name: `${l.driver} L${l.lap}`, type: 'line', showSymbol: false, step: ch.step ? 'end' : false,
          data: l.d.map((d, i) => [d, ch.get(l)[i]]), lineStyle: { color: s.color, type: s.type, width: s.width, opacity: s.opacity },
          itemStyle: { color: s.color }, emphasis: { disabled: true },
          ...(idx === 0 ? { markLine: { silent: true, symbol: 'none', data: cornerLines } } : {}),
        };
      });
      out[ch.id] = { ...base(false, ch.label, { min: ch.min, max: ch.max }), series };
    });

    return out;
  }, [laps, styles, corners, channels]);

  const attach = (c: ChartInstance, first: boolean) => {
    if (first) {
      c.on('updateAxisPointer', (e) => {
        const info = (e as { axesInfo?: { value: number }[] }).axesInfo?.[0];
        onCursor(info ? Number(info.value) : null);
      });
      c.getZr().on('globalout', () => onCursor(null));
    }
  };

  return (
    <ChartCard id="speed_trace" footer="Hover moves one cursor across every chart and the track map. Drag to zoom into a corner, double-click to reset.">
      <div className="space-y-1">
        {channels.map((ch, i) => (
          <div key={ch.id} className="relative">
            <EChart option={options[ch.id]} height={i === 0 ? 190 : 120} group="tel" onReady={(c) => attach(c, i === 0)} />
          </div>
        ))}
      </div>
    </ChartCard>
  );
}

/** Time delta vs the reference lap, linked (cursor + zoom) to the telemetry stack through the "tel" group. */
export function DeltaChart({ laps, styles, refKey }: Pick<Props, 'laps' | 'styles' | 'refKey'>) {
  const option = useMemo(() => {
    const th = chartTheme();
    const ref = laps.find((l) => l.key === refKey) ?? laps[0];
    const seen: Record<string, number> = {};
    const series = ref
      ? laps
          .filter((l) => l !== ref)
          .map((l) => {
            const st = styles[l.driver];
            const n = (seen[l.driver] = (seen[l.driver] ?? -1) + 1);
            const color = st?.color ?? '#999';
            const dl = deltaSeries(ref, l);
            return {
              name: `${l.driver} L${l.lap} vs ${ref.driver} L${ref.lap}`, type: 'line', showSymbol: false,
              data: dl.map((v, i) => [ref.d[i], v / 1000]),
              lineStyle: { color, type: st?.dash ?? 'solid', width: n === 0 ? 2.4 : 1.8 }, itemStyle: { color },
              markLine: { silent: true, symbol: 'none', data: [{ yAxis: 0 }], lineStyle: { color: th.muted, opacity: 0.6 }, label: { show: false } },
            };
          })
      : [];
    const lapLen = laps.length ? Math.max(...laps.map((l) => l.d[l.d.length - 1])) : 0;
    return {
      animation: false, backgroundColor: 'transparent', textStyle: { color: th.fg },
      grid: { left: 64, right: 18, top: 14, bottom: 34 },
      axisPointer: { link: [{ xAxisIndex: 'all' }], lineStyle: { color: th.muted } },
      tooltip: {
        trigger: 'axis', backgroundColor: th.panel, borderColor: th.grid, textStyle: { color: th.fg, fontSize: 12 },
        formatter: (ps: { seriesName: string; value: number[]; color: string }[]) =>
          `<span style="color:${th.muted}">${Math.round(ps[0].value[0])} m</span><br/>` +
          ps.map((p) => `<span style="color:${p.color}">●</span> ${p.seriesName}: <b>${delta(p.value[1] * 1000)} s</b>`).join('<br/>'),
      },
      xAxis: { type: 'value', min: 0, max: lapLen, name: 'Distance (m)', nameLocation: 'middle', nameGap: 22, nameTextStyle: { color: th.muted }, axisLabel: { color: th.muted }, axisLine: { lineStyle: { color: th.grid } }, splitLine: { lineStyle: { color: th.grid, opacity: 0.35 } } },
      yAxis: { type: 'value', name: 'Delta (s)', nameTextStyle: { color: th.muted, fontSize: 11, align: 'left' }, scale: true, axisLabel: { color: th.muted }, splitLine: { lineStyle: { color: th.grid, opacity: 0.4 } } },
      dataZoom: [{ type: 'inside', xAxisIndex: 0, filterMode: 'none' }],
      series,
    };
  }, [laps, styles, refKey]);
  return (
    <ChartCard id="delta_time" footer={laps.length < 2 ? 'Select at least two laps to see a delta.' : 'The first selected lap is the reference; the line rises where the other lap loses time.'}>
      <EChart option={option} height={190} group="tel" />
    </ChartCard>
  );
}
