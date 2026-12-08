import { describe, expect, it } from 'vitest';
import type { Calendar, CalendarEvent, CalendarSeason } from '../data/api';
import { championshipSeason, countdown, dateRange, ics, nextEvent, nextSession, upcomingSeason } from './season';

const event = (round: number | null, name: string, friday: string, extra: Partial<CalendarEvent> = {}): CalendarEvent => {
  const sunday = new Date(Date.parse(`${friday}T00:00:00Z`) + 2 * 86_400_000).toISOString().slice(0, 10);
  return {
    round, name, circuit_id: null, circuit: 'Circuit, one', place: 'Town', country: null, utc_offset_min: 120,
    start: `${friday}T10:00:00Z`, end: `${sunday}T15:00:00Z`, sprint: false, cancelled: round == null, new: false, returns: false,
    sessions: [
      { code: 'FP1', name: 'Practice 1', start: `${friday}T10:00:00Z`, end: `${friday}T11:00:00Z` },
      { code: 'R', name: 'Race', start: `${sunday}T13:00:00Z`, end: `${sunday}T15:00:00Z` },
    ],
    last_winner: null, ...extra,
  };
};

const y2026: CalendarSeason = { season: 2026, times_confirmed: true, testing: [], events: [event(1, 'Alpha Grand Prix', '2026-12-04')] };
const y2027: CalendarSeason = {
  season: 2027, times_confirmed: false, testing: [],
  events: [event(1, 'Beta Grand Prix', '2027-03-12', { sprint: true }), event(null, 'Gone Grand Prix', '2027-03-19'), event(2, 'Gamma Grand Prix', '2027-04-30')],
};
const calendar: Calendar = { source: 'OpenF1', generated_at: '2026-12-08T00:00:00Z', seasons: [y2026, y2027] };
const at = (iso: string) => Date.parse(iso);

describe('season', () => {
  it('shows the next calendar as soon as the running one is over', () => {
    expect(upcomingSeason(calendar, at('2026-12-05T00:00:00Z'))?.season).toBe(2026);
    expect(upcomingSeason(calendar, at('2026-12-08T00:00:00Z'))?.season).toBe(2027);
    expect(upcomingSeason(calendar, at('2028-01-01T00:00:00Z'))?.season).toBe(2027);
  });

  it('moves the championship to the new year only when its first session starts', () => {
    expect(championshipSeason(calendar, at('2027-03-12T09:59:00Z'), 2026)).toBe(2026);
    expect(championshipSeason(calendar, at('2027-03-12T10:00:00Z'), 2026)).toBe(2027);
    expect(championshipSeason(calendar, at('2027-06-01T00:00:00Z'), 2027)).toBe(2027);
    expect(championshipSeason(null, at('2027-06-01T00:00:00Z'), 2026)).toBe(2026);
  });

  it('skips cancelled events and finished sessions', () => {
    expect(nextEvent(y2027, at('2027-03-15T00:00:00Z'))?.name).toBe('Gamma Grand Prix');
    expect(nextEvent(y2027, at('2027-05-03T00:00:00Z'))).toBeNull();
    expect(nextSession(y2027.events[0], at('2027-03-12T11:00:00Z'))?.code).toBe('R');
  });

  it('counts down and never goes negative', () => {
    expect(countdown((2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000 + 900)).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5 });
    expect(countdown(-5000)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  });

  it('writes the days of a weekend', () => {
    expect(dateRange('2027-03-12T08:00:00Z', '2027-03-14T13:00:00Z', 180)).toBe('12–14 Mar');
    expect(dateRange('2027-04-30T17:00:00Z', '2027-05-02T22:00:00Z', -240)).toBe('30 Apr – 2 May');
    // A night race ends on the next day in UTC but not at the circuit.
    expect(dateRange('2027-11-18T20:00:00Z', '2027-11-21T06:00:00Z', -480)).toBe('18–20 Nov');
  });

  it('exports all-day weekends while the times are not official, and sessions once they are', () => {
    const days = ics(y2027, y2027.events, at('2026-12-08T00:00:00Z'));
    expect(days.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(days).toContain('DTSTART;VALUE=DATE:20270312\r\nDTEND;VALUE=DATE:20270315');
    expect(days).toContain('SUMMARY:F1 Beta Grand Prix (Sprint)');
    expect(days).toContain('LOCATION:Circuit\\, one\\, Town');
    const timed = ics({ ...y2027, times_confirmed: true }, y2027.events, at('2026-12-08T00:00:00Z'));
    expect(timed.match(/BEGIN:VEVENT/g)).toHaveLength(4);
    expect(timed).toContain('DTSTART:20270314T130000Z');
  });
});
