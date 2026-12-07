import type { Article, Ref } from '../types';

const B = (article: string): Ref => ({ doc: 'sec-b', article });

export const teamAtTheTrack: Article = {
  slug: 'team-at-the-track',
  title: 'Behind the garage door: staff limits and curfews',
  summary: 'A team cannot bring as many people as it likes, or work through the night before practice. The rules cap the headcount and lock the paddock for set periods.',
  topic: 'teams',
  level: 'beginner',
  minutes: 5,
  checked: '2026-12-07',
  edition: '2026 regulations (Section B, Issue 09)',
  keywords: ['team', 'personnel', 'mechanics', 'engineers', 'curfew', 'restricted period', 'paddock', 'pass', 'headcount', 'night work', 'trainee'],
  related: ['pit-lane', 'drivers-and-reserves'],
  blocks: [
    { type: 'h2', id: 'headcount', text: 'How many people may work on the cars' },
    {
      type: 'rule',
      text: 'From 29 hours before first practice until two hours after the race starts, a team may have no more than 60 “operational personnel” inside the circuit, meaning people connected in any way with running the cars.',
      refs: [B('B9.2.1')],
    },
    {
      type: 'rule',
      text: 'The cap is lifted from 45 minutes before the first formation lap until 15 minutes after the scheduled start of the race, so that more people can help on the grid and during the opening laps.',
      refs: [B('B9.2.1')],
    },
    {
      type: 'rule',
      text: 'The race drivers and staff who only do hospitality, marketing, media, security or truck driving do not count.',
      refs: [B('B9.2.2')],
    },
    {
      type: 'rule',
      text: 'On top of the 60, a team has 16 individual places for trainees across a season, and no trainee may attend more than three events in that role.',
      refs: [B('B9.3.1')],
    },

    { type: 'h2', id: 'curfew', text: 'The curfews' },
    {
      type: 'p',
      text: 'The regulations call them Restricted Periods. During them, operational staff and trainees are not allowed inside the circuit at all.',
    },
    {
      type: 'table',
      caption: 'When each Restricted Period runs',
      head: ['Period', 'Starts', 'Ends'],
      rows: [
        ['One', '42 hours before first practice', '29 hours before first practice'],
        ['Two', '18 hours before first practice', '4 hours before first practice'],
        ['Three, standard weekend', '14 hours before third practice', '3 hours before third practice'],
        ['Three, sprint weekend', '14 hours before the sprint formation lap', '3 hours before the sprint formation lap'],
      ],
      refs: [B('B9.5.1')],
    },
    {
      type: 'rule',
      text: 'Each team may break a curfew a limited number of times in a season: six times for Period One, five for Period Two and four for Period Three. The exceptions cannot be used one after another at the same event.',
      refs: [B('B9.5.3')],
    },
    {
      type: 'rule',
      text: 'A breach has a sporting price: both of the team’s drivers must start the race from the pit lane.',
      refs: [B('B9.5.3')],
    },
    { type: 'link', to: '/learn/changes-for-2027', text: 'The number of exceptions goes down in 2027 →' },
    {
      type: 'callout',
      tone: 'tip',
      title: 'When you hear that a team “used a curfew”',
      text: 'It means mechanics stayed late, usually to rebuild a car after a crash or a failure, and the team spent one of its season exceptions. No penalty follows while exceptions remain.',
    },

    { type: 'h2', id: 'passes', text: 'Passes' },
    {
      type: 'rule',
      text: 'Everyone in the paddock, pit lane or on the track must wear an appropriate pass, and a pass may be used only by the person it was issued to and for its purpose.',
      refs: [B('B9.1.1')],
    },
    {
      type: 'detail',
      summary: 'Technical detail: grace periods and declared lists',
      blocks: [
        {
          type: 'rule',
          text: 'Staff may enter the paddock 30 minutes before a Restricted Period ends, only to ease the queue at the turnstiles. They may stay up to an hour after Periods One and Two begin, or 30 minutes after Period Three begins, for meals, exercise and socialising, but may not do any work.',
          refs: [B('B9.5.2')],
        },
        {
          type: 'rule',
          text: 'Each team must send the FIA the list of its operational, trainee, shared and guest personnel before Restricted Period One begins.',
          refs: [B('B9.4.1')],
        },
      ],
    },
  ],
};
