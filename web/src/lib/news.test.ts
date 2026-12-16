import { describe, expect, it } from 'vitest';
import type { Calendar, NewsItem } from '../data/api';
import { comingUp, filterNews, groupByDay } from './news';

const calendar: Calendar = {
  source: 'test',
  generated_at: '2026-12-08T00:00:00Z',
  seasons: [{
    season: 2027,
    times_confirmed: false,
    testing: [{ name: 'Pre-season testing', circuit: 'Sakhir', country: 'bh', start: '2027-02-24T07:00:00Z', end: '2027-02-27T16:00:00Z' }],
    events: [{
      round: 1, name: 'Bahrain Grand Prix', circuit_id: 'bahrain', circuit: 'Sakhir', place: 'Sakhir', country: 'bh',
      utc_offset_min: 180, start: '2027-03-12T09:00:00Z', end: '2027-03-14T17:00:00Z', sprint: false, cancelled: false,
      new: false, returns: false, sessions: [], last_winner: null,
    }],
  }],
};
const launch = { name: 'Launch', place: 'Milan', start: '2027-02-18', end: '2027-02-20', url: 'https://example.org' };

const story = (published: string, source: string, topics: string[]): NewsItem => ({
  source, topics, published, title: published, summary: '', url: `https://example.org/${published}`,
});

describe('coming up', () => {
  it('lists hand-written dates, testing and the opener, soonest first, with the days left', () => {
    const list = comingUp(calendar, [launch], Date.parse('2027-02-08T00:00:00Z'));
    expect(list.map((e) => [e.name, e.days])).toEqual([
      ['Launch', 10],
      ['Pre-season testing', 17],
      ['Season opener: Bahrain Grand Prix', 33],
    ]);
    expect(list[0].when).toBe('18–20 Feb');
  });

  it('keeps an event until its last day is over, then drops it', () => {
    expect(comingUp(null, [launch], Date.parse('2027-02-20T22:00:00Z'))[0].days).toBe(0);
    expect(comingUp(null, [launch], Date.parse('2027-02-21T00:00:01Z'))).toEqual([]);
  });
});

describe('headlines', () => {
  const items = [
    story('2026-12-08T10:00:00Z', 'bbc', ['drivers']),
    story('2026-12-07T12:00:00Z', 'fia', ['rules', 'weekend']),
    story('2026-12-01T12:00:00Z', 'bbc', []),
  ];

  it('filters by subject and by source', () => {
    expect(filterNews(items, 'all', 'all')).toHaveLength(3);
    expect(filterNews(items, 'weekend', 'all')).toEqual([items[1]]);
    expect(filterNews(items, 'all', 'bbc')).toEqual([items[0], items[2]]);
    expect(filterNews(items, 'drivers', 'fia')).toEqual([]);
  });

  it('lists a story of two sister sites once, and under each of them when chosen', () => {
    const original = story('2026-12-08T09:00:00Z', 'autosport', []);
    const twin = { ...story('2026-12-08T09:01:00Z', 'motorsport', []), same_as: original.url };
    expect(filterNews([twin, original], 'all', 'all')).toEqual([original]);
    expect(filterNews([twin, original], 'all', 'motorsport')).toEqual([twin]);
    expect(filterNews([twin, original], 'all', 'autosport')).toEqual([original]);
  });

  it('groups by day', () => {
    const groups = groupByDay(items, Date.parse('2026-12-08T12:00:00Z'));
    expect(groups.map((g) => g.label)).toEqual(['Today', 'Yesterday', 'Tuesday 1 December']);
  });
});
