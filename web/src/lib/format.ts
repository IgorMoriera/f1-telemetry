/** Lap time in ms -> "1:27.335" (or "27.335" under a minute). */
export function lapTime(ms: number | null | undefined): string {
  if (ms == null || Number.isNaN(ms)) return '–';
  const total = Math.round(ms);
  const m = Math.floor(total / 60000);
  const s = Math.floor((total % 60000) / 1000);
  const milli = total % 1000;
  const ss = `${m ? String(s).padStart(2, '0') : s}.${String(milli).padStart(3, '0')}`;
  return m ? `${m}:${ss}` : ss;
}

/** Signed seconds with millisecond precision: +0.123 / -0.045. */
export function delta(ms: number | null | undefined, digits = 3): string {
  if (ms == null || Number.isNaN(ms)) return '–';
  const sign = ms > 0 ? '+' : ms < 0 ? '−' : '';
  return `${sign}${(Math.abs(ms) / 1000).toFixed(digits)}`;
}

/** Race duration in ms -> "1:27:36.635" (hours only when needed). */
export function hms(ms: number | null | undefined): string {
  if (ms == null || Number.isNaN(ms)) return '–';
  const total = Math.round(ms);
  const h = Math.floor(total / 3_600_000);
  const m = Math.floor((total % 3_600_000) / 60_000);
  const s = Math.floor((total % 60_000) / 1000);
  const milli = total % 1000;
  const tail = `${String(s).padStart(2, '0')}.${String(milli).padStart(3, '0')}`;
  return h ? `${h}:${String(m).padStart(2, '0')}:${tail}` : `${m}:${tail}`;
}

/** Plain seconds with 3 decimals: 2.412 s. */
export const secs = (ms: number | null | undefined, digits = 3): string =>
  ms == null || Number.isNaN(ms) ? '–' : `${(ms / 1000).toFixed(digits)}`;

export const pts = (v: number): string => (Number.isInteger(v) ? String(v) : v.toFixed(1));

/** Age on a given day, counted the way people say it: "18 years, 228 days". Both dates are "YYYY-MM-DD". */
export function exactAge(born: string, on: string): string {
  const b = new Date(`${born}T00:00:00Z`);
  const d = new Date(`${on}T00:00:00Z`);
  const birthday = (year: number) => Date.UTC(year, b.getUTCMonth(), b.getUTCDate());
  let years = d.getUTCFullYear() - b.getUTCFullYear();
  if (birthday(b.getUTCFullYear() + years) > d.getTime()) years--;
  const days = Math.round((d.getTime() - birthday(b.getUTCFullYear() + years)) / 86_400_000);
  return `${years} years, ${days} days`;
}

/** Compact number formatting: 1.2 MB, 340 KB. */
export function bytes(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} GB`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)} MB`;
  if (n >= 1e3) return `${Math.round(n / 1e3)} KB`;
  return `${n} B`;
}

export const dateLong = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const ago = (iso: string): string => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return `${Math.max(mins, 0)} min ago`;
  if (mins < 60 * 48) return `${Math.round(mins / 60)} h ago`;
  return `${Math.round(mins / 1440)} days ago`;
};

/** f1db circuit types in plain words (a "race" track is a permanent circuit). */
const CIRCUIT_TYPES: Record<string, string> = { RACE: 'Permanent', STREET: 'Street', ROAD: 'Road' };
export const circuitType = (type: string | null | undefined): string => CIRCUIT_TYPES[type ?? ''] ?? type ?? '–';
