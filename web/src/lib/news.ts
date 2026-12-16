// What the News page shows: the dates coming up, and the headlines filtered and grouped by day.
import type { KeyDate } from '../content/keyDates';
import type { Calendar, NewsItem } from '../data/api';
import { dateRange, nextEvent, seasonStart, upcomingSeason } from './season';

const DAY = 86_400_000;

export const TOPICS = [
  { value: 'all', label: 'All' },
  { value: 'drivers', label: 'Drivers & teams' },
  { value: 'cars', label: 'Cars & testing' },
  { value: 'rules', label: 'Rules' },
  { value: 'weekend', label: 'Race weekends' },
  { value: 'business', label: 'Business' },
  { value: 'analysis', label: 'Analysis' },
] as const;
export type Topic = (typeof TOPICS)[number]['value'];

export interface Upcoming {
  name: string;
  place: string;
  when: string;
  /** Whole days until the first day; 0 once it has begun. */
  days: number;
  url?: string;
  note?: string;
}

/** Hand-written dates, testing and the next Grand Prix that are not over yet, soonest first. */
export function comingUp(calendar: Calendar | null, keyDates: KeyDate[], now: number): Upcoming[] {
  const found: (Upcoming & { start: number })[] = [];
  const add = (start: number, end: number, entry: Omit<Upcoming, 'days'>) => {
    if (end > now) found.push({ ...entry, start, days: Math.max(0, Math.ceil((start - now) / DAY)) });
  };
  for (const k of keyDates) {
    // Whole days: the event is over when its last day is.
    add(Date.parse(k.start), Date.parse(k.end) + DAY, { name: k.name, place: k.place, when: dateRange(k.start, k.end), url: k.url, note: k.note });
  }
  const season = calendar && upcomingSeason(calendar, now);
  if (season) {
    for (const t of season.testing) {
      add(Date.parse(t.start), Date.parse(t.end), { name: t.name, place: t.circuit ?? '', when: dateRange(t.start, t.end) });
    }
    const race = nextEvent(season, now);
    if (race) {
      const opener = seasonStart(season) > now;
      add(Date.parse(race.start), Date.parse(race.end), {
        name: opener ? `Season opener: ${race.name}` : race.name,
        place: race.circuit ?? race.place ?? '',
        when: dateRange(race.start, race.end, race.utc_offset_min),
      });
    }
  }
  return found.sort((a, b) => a.start - b.start).map(({ start: _start, ...entry }) => entry);
}

/** A story that two sister sites both ran is listed once, and in full only when one of the two is chosen. */
export const filterNews = (items: NewsItem[], topic: Topic, source: string): NewsItem[] =>
  items.filter((i) => (topic === 'all' || i.topics.includes(topic)) && (source === 'all' ? !i.same_as : i.source === source));

/** Headlines under the visitor's own calendar day, keeping their order. */
export function groupByDay(items: NewsItem[], now: number): { label: string; items: NewsItem[] }[] {
  const dayOf = (t: number) => new Date(t).toDateString();
  const groups: { label: string; items: NewsItem[] }[] = [];
  for (const item of items) {
    const at = Date.parse(item.published);
    const label =
      dayOf(at) === dayOf(now) ? 'Today'
      : dayOf(at) === dayOf(now - DAY) ? 'Yesterday'
      : new Date(at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    const last = groups[groups.length - 1];
    if (last?.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}
