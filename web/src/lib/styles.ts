import type { Dims } from '../data/dims';
import { ensureContrast, TEAMMATE_STYLES } from './colors';

export interface DriverStyle { color: string; dash: 'solid' | 'dashed' | 'dotted'; symbol: string; teamId: string | null }

/**
 * Colour and line style per driver. Teammates share the team colour, so the second and third driver of a team
 * get a different dash and marker (colour alone is not accessible).
 */
export function driverStyles(
  drivers: { driver: string; team_id: string | null; team_colour?: string | null }[],
  dims: Dims,
  bg: string,
): Record<string, DriverStyle> {
  const seen: Record<string, number> = {};
  const out: Record<string, DriverStyle> = {};
  for (const d of drivers) {
    const k = (seen[d.team_id ?? d.driver] = (seen[d.team_id ?? d.driver] ?? -1) + 1);
    const base = (d.team_id && dims.teams[d.team_id]?.c) || (d.team_colour ? `#${d.team_colour}` : '#8b93a7');
    const st = TEAMMATE_STYLES[k % TEAMMATE_STYLES.length];
    out[d.driver] = { color: ensureContrast(base, bg), dash: st.type, symbol: st.symbol, teamId: d.team_id };
  }
  return out;
}
