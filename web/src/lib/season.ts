// What the calendar means at a given moment: which season is on, which weekend is next, how long until it starts.
// Pure functions of (calendar, now), so the site moves to a new year by the visitor's clock with no rebuild.
import type { Calendar, CalendarEvent, CalendarSeason, CalendarSession } from '../data/api';

const ms = (iso: string): number => Date.parse(iso);

/** The events that are (or were) really raced. */
export const racing = (season: CalendarSeason): CalendarEvent[] => season.events.filter((e) => !e.cancelled);

export const seasonStart = (season: CalendarSeason): number => Math.min(...racing(season).map((e) => ms(e.start)));
export const seasonEnd = (season: CalendarSeason): number => Math.max(...racing(season).map((e) => ms(e.end)));

/** Calendar to show: the first season that still has something to come, otherwise the last one published. */
export function upcomingSeason(calendar: Calendar, now: number): CalendarSeason | null {
  const seasons = calendar.seasons.filter((s) => racing(s).length > 0).sort((a, b) => a.season - b.season);
  return seasons.find((s) => seasonEnd(s) > now) ?? seasons[seasons.length - 1] ?? null;
}

/** The championship the home page is about: a new year takes over when its first session starts. */
export function championshipSeason(calendar: Calendar | null, now: number, resultsSeason: number): number {
  const started = (calendar?.seasons ?? []).filter((s) => s.season > resultsSeason && racing(s).length > 0 && seasonStart(s) <= now);
  return Math.max(resultsSeason, ...started.map((s) => s.season));
}

export const nextEvent = (season: CalendarSeason, now: number): CalendarEvent | null =>
  racing(season).find((e) => ms(e.end) > now) ?? null;

export const nextSession = (event: CalendarEvent, now: number): CalendarSession | null =>
  event.sessions.find((s) => ms(s.end) > now) ?? null;

export function countdown(duration: number): { days: number; hours: number; minutes: number; seconds: number } {
  const total = Math.max(0, Math.floor(duration / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

/** The instant moved to the circuit's clock. Read it with timeZone 'UTC'. */
export const atTrack = (iso: string, offsetMin: number | null): Date => new Date(ms(iso) + (offsetMin ?? 0) * 60_000);

const day = (d: Date): string => d.toLocaleDateString('en-GB', { day: 'numeric', timeZone: 'UTC' });
const month = (d: Date): string => d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }).slice(0, 3);

/** "12–14 Mar", or "30 Apr – 2 May" across months, in the days of the circuit. */
export function dateRange(start: string, end: string, offsetMin: number | null = 0): string {
  const a = atTrack(start, offsetMin);
  const b = atTrack(end, offsetMin);
  if (month(a) !== month(b)) return `${day(a)} ${month(a)} – ${day(b)} ${month(b)}`;
  return day(a) === day(b) ? `${day(a)} ${month(a)}` : `${day(a)}–${day(b)} ${month(a)}`;
}

const stamp = (d: Date): string => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const escapeText = (s: string): string => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
/** iCalendar lines are at most 75 characters: longer ones continue on a line that starts with a space. */
const fold = (line: string): string => line.match(/.{1,73}/gu)?.join('\r\n ') ?? line;

/**
 * An .ics file for the given events. With official times there is one entry per session; before that, one all-day
 * entry per weekend, so nobody gets an alarm at a made-up hour.
 */
export function ics(season: CalendarSeason, events: CalendarEvent[], now: number): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//F1 Telemetry Analytics//Season calendar//EN', 'CALSCALE:GREGORIAN'];
  const dtstamp = stamp(new Date(now));
  for (const e of events.filter((x) => !x.cancelled)) {
    const where = [...new Set([e.circuit, e.place])].filter(Boolean).join(', ');
    const id = `${season.season}-r${e.round}`;
    const entry = (uid: string, body: string[]) =>
      lines.push('BEGIN:VEVENT', `UID:${uid}@f1-telemetry`, `DTSTAMP:${dtstamp}`, ...body, `LOCATION:${escapeText(where)}`, 'END:VEVENT');
    if (season.times_confirmed && e.sessions.length) {
      for (const s of e.sessions) {
        entry(`${id}-${s.code}`, [`DTSTART:${stamp(new Date(s.start))}`, `DTEND:${stamp(new Date(s.end))}`, `SUMMARY:${escapeText(`F1 ${e.name} – ${s.name}`)}`]);
      }
    } else {
      const first = atTrack(e.start, e.utc_offset_min);
      const after = new Date(atTrack(e.end, e.utc_offset_min).getTime() + 86_400_000); // DTEND is exclusive
      const date = (d: Date) => stamp(d).slice(0, 8);
      entry(id, [
        `DTSTART;VALUE=DATE:${date(first)}`,
        `DTEND;VALUE=DATE:${date(after)}`,
        `SUMMARY:${escapeText(`F1 ${e.name}${e.sprint ? ' (Sprint)' : ''}`)}`,
        `DESCRIPTION:${escapeText('Session times are not published yet.')}`,
      ]);
    }
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
