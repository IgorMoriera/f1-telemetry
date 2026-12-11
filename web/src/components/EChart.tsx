// Minimal React wrapper around Apache ECharts (canvas renderer, tree-shaken).
import { BarChart, BoxplotChart, CustomChart, LineChart, RadarChart, ScatterChart, HeatmapChart, TreemapChart } from 'echarts/charts';
import {
  AxisPointerComponent, BrushComponent, DataZoomComponent, GridComponent, LegendComponent, MarkLineComponent, MarkAreaComponent,
  RadarComponent, TitleComponent, ToolboxComponent, TooltipComponent, VisualMapComponent,
} from 'echarts/components';
import * as echarts from 'echarts/core';
import type { EChartsCoreOption } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { useEffect, useRef } from 'react';

echarts.use([
  LineChart, ScatterChart, BarChart, BoxplotChart, CustomChart, HeatmapChart, RadarChart, TreemapChart, GridComponent, TooltipComponent, LegendComponent, DataZoomComponent,
  MarkLineComponent, MarkAreaComponent, BrushComponent, ToolboxComponent, TitleComponent, AxisPointerComponent, VisualMapComponent,
  RadarComponent, CanvasRenderer,
]);

export type ChartInstance = echarts.ECharts;

interface Props {
  option: EChartsCoreOption;
  height?: number;
  /** Called once with the chart instance (for cross-chart cursors, click handlers, ...). */
  onReady?: (chart: ChartInstance) => void;
  /** Group id: charts in one group share their axis pointer and zoom. */
  group?: string;
  className?: string;
}

export function EChart({ option, height = 280, onReady, group, className = '' }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const chart = useRef<ChartInstance | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const c = echarts.init(ref.current, undefined, { renderer: 'canvas' });
    chart.current = c;
    if (group) {
      c.group = group;
      echarts.connect(group);
    }
    onReady?.(c);
    const ro = new ResizeObserver(() => c.resize());
    ro.observe(ref.current);
    return () => {
      ro.disconnect();
      c.dispose();
      chart.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    chart.current?.setOption(option, { notMerge: true, lazyUpdate: true });
  }, [option]);

  return <div ref={ref} className={className} style={{ width: '100%', height }} role="img" aria-label="chart" />;
}

/** Theme-aware colours for chart text, grid lines and tooltips. */
export function chartTheme() {
  const css = getComputedStyle(document.documentElement);
  const v = (n: string) => css.getPropertyValue(n).trim();
  return { fg: v('--fg'), muted: v('--muted'), grid: v('--border'), panel: v('--panel'), bg: v('--bg') };
}
