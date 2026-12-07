// Lookup tables (teams, drivers, circuits) shared by every page. Loaded once from hot/dims.json.
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { fetchJson } from './api';

export interface TeamDim { n: string; c: string; i: string | null; l: string }
export interface DriverDim { n: string; c: string; i: string | null; num: number | null; h?: string }
export interface CircuitDim { n: string; i: string | null; len: number | null; turns: number | null; type: string; races: number }
export interface Dims {
  teams: Record<string, TeamDim>;
  drivers: Record<string, DriverDim>;
  circuits: Record<string, CircuitDim>;
  years: number[];
}

const Ctx = createContext<Dims | null>(null);

export function DimsProvider({ children }: { children: ReactNode }) {
  const [dims, setDims] = useState<Dims | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetchJson<Dims>('hot/dims.json').then(setDims).catch((e) => setError(String(e)));
  }, []);
  if (error) return <div className="p-8 text-warn">Could not load the data catalogue: {error}</div>;
  if (!dims) return <div className="p-8 text-muted">Loading data catalogue…</div>;
  return <Ctx.Provider value={dims}>{children}</Ctx.Provider>;
}

export function useDims(): Dims {
  const d = useContext(Ctx);
  if (!d) throw new Error('useDims outside DimsProvider');
  return d;
}

/** Team colour with a neutral fallback. */
export const teamColor = (dims: Dims, id: string | null | undefined): string => (id && dims.teams[id]?.c) || '#8b93a7';
export const teamName = (dims: Dims, id: string | null | undefined): string => (id && dims.teams[id]?.n) || id || '–';
export const driverName = (dims: Dims, id: string | null | undefined): string => (id && dims.drivers[id]?.n) || id || '–';
