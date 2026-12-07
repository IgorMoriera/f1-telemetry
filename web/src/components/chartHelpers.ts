// Shared helpers to build ECharts options from query results.
import { useMemo } from 'react';
import { chartTheme } from './EChart';

export type Theme = ReturnType<typeof chartTheme>;

/** Build an ECharts option once the rows have arrived; `null` while loading or when the query is empty. */
export function useOption<T>(rows: T[] | undefined, build: (rows: T[], th: Theme) => Record<string, unknown>, extra: unknown[] = []) {
  // `build` is a fresh closure on every render; the rows (and `extra`, e.g. a mode switch) are what really change.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => (rows && rows.length ? build(rows, chartTheme()) : null), [rows, ...extra]);
}

/** Common option keys: transparent background, theme text colour, shadow tooltip, no animation. */
export const baseOption = (th: Theme) => ({
  animation: false,
  backgroundColor: 'transparent',
  textStyle: { color: th.fg },
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: th.panel, borderColor: th.grid, textStyle: { color: th.fg, fontSize: 12 } },
});

export const valueAxis = (th: Theme, extra: Record<string, unknown> = {}) => ({
  type: 'value',
  axisLabel: { color: th.muted },
  nameTextStyle: { color: th.muted },
  splitLine: { lineStyle: { color: th.grid, opacity: 0.5 } },
  ...extra,
});

export const categoryAxis = (th: Theme, data: (string | number)[], extra: Record<string, unknown> = {}) => ({
  type: 'category',
  data,
  axisLabel: { color: th.muted },
  axisLine: { lineStyle: { color: th.grid } },
  nameTextStyle: { color: th.muted },
  ...extra,
});
