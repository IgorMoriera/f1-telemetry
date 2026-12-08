// Dates of the off-season that no data feed carries, written by hand with a link to the announcement.
// Testing and races are not listed here: they come from the season calendar. A past event hides itself.
export interface KeyDate {
  name: string;
  place: string;
  /** First and last day, YYYY-MM-DD. */
  start: string;
  end: string;
  url: string;
  note?: string;
}

export const KEY_DATES: KeyDate[] = [
  {
    name: '2027 season launch (F1 Live Milan)',
    place: 'Milan, Italy',
    start: '2027-02-18',
    end: '2027-02-20',
    url: 'https://corp.formula1.com/22-drivers-11-teams-f1s-biggest-ever-season-opener-in-milan-tickets-for-f1-the-show-go-live-on-thursday-10-december/',
    note: 'The show with all 11 teams and their new liveries is on 18 February.',
  },
];
