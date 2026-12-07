// Match a three-letter driver code to an entry of the driver catalogue.
import type { Dims } from '../data/dims';

const plain = (s: string | null | undefined): string =>
  (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();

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
  return (exact ?? partial ?? hits.find(([, d]) => d.h) ?? hits[0])[0];
}
