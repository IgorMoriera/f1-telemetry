// Match a three-letter driver code to an entry of the driver catalogue.
import type { Dims } from '../data/dims';

const plain = (s: string | null | undefined): string =>
  (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();

const words = (s: string): string[] => plain(s).split(' ').filter(Boolean);

/**
 * The official portrait of a driver, or null. The catalogue pairs portraits with drivers by three-letter code, so a
 * retired driver can carry a modern namesake's picture (Jos Verstappen with Max's, Michael Schumacher with Mick's).
 * The address of a portrait names its subject ("…/MAXVER01_Max_Verstappen/…"); the portrait is used only when that
 * name and the driver's name agree.
 */
export function officialPhoto(d: { n: string; h?: string | null } | undefined): string | null {
  const url = d?.h;
  if (!d || !url || !/^https?:\/\//.test(url)) return null;
  const named = /\/drivers\/[A-Za-z]\/[A-Za-z0-9]+_([^/]+)\//.exec(url);
  if (!named) return url; // Nothing in the address to check it against.
  let shown: string[];
  try {
    shown = words(decodeURIComponent(named[1]).replace(/_/g, ' '));
  } catch {
    return url;
  }
  const own = words(d.n);
  return shown.every((w) => own.includes(w)) || own.every((w) => shown.includes(w)) ? url : null;
}

/**
 * The catalogue covers every season since 1950, and old drivers reuse the codes of modern ones
 * (HAM is Hamilton and also Hampshire). With the driver's full name, the entry with that name wins;
 * without it, an entry with a portrait (a recent driver) wins over one without.
 */
export function driverIdByCode(dims: Pick<Dims, 'drivers'>, code: string, fullName?: string | null): string | null {
  const hits = Object.entries(dims.drivers).filter(([, d]) => d.c === code);
  if (hits.length === 0) return null;
  if (hits.length === 1) return hits[0][0];
  const want = plain(fullName);
  // Exact name first, then one name that continues the other ("Carlos Sainz" and "Carlos Sainz Jr.").
  const exact = want ? hits.find(([, d]) => plain(d.n) === want) : undefined;
  const partial = want ? hits.find(([, d]) => plain(d.n).startsWith(`${want} `) || want.startsWith(`${plain(d.n)} `)) : undefined;
  return (exact ?? partial ?? hits.find(([, d]) => officialPhoto(d)) ?? hits[0])[0];
}
