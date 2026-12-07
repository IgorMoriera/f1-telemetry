// Learn content registry: topics, articles and a small search over their text.
import { afterTheRace } from './articles/after-the-race';
import { flagsAndSafetyCar } from './articles/flags-and-safety-car';
import { pointsAndChampionships } from './articles/points-and-championships';
import { raceDistance } from './articles/race-distance';
import { stewardsAndPenalties } from './articles/stewards-and-penalties';
import { weekendAndQualifying } from './articles/weekend-and-qualifying';
import { walkBlocks, type Article, type Block, type Topic, type TopicId } from './types';

export const TOPICS: Topic[] = [
  { id: 'races', title: 'How races work', blurb: 'Weekend format, qualifying, distance, time limits and the starting grid.' },
  { id: 'points', title: 'Points and championships', blurb: 'How points are scored, how ties are broken and what a title is worth.' },
  { id: 'rules', title: 'Rules on track', blurb: 'Flags, the Virtual Safety Car and the Safety Car.' },
  { id: 'stewards', title: 'Stewards and penalties', blurb: 'How incidents are judged and what every penalty means.' },
  { id: 'cars', title: 'The cars after the race', blurb: 'Parc fermé, the scales and what the FIA measures.' },
];

export const ARTICLES: Article[] = [
  raceDistance,
  weekendAndQualifying,
  pointsAndChampionships,
  flagsAndSafetyCar,
  stewardsAndPenalties,
  afterTheRace,
];

export const getArticle = (slug: string | undefined): Article | undefined => ARTICLES.find((a) => a.slug === slug);
export const topicTitle = (id: TopicId): string => TOPICS.find((t) => t.id === id)?.title ?? id;

/** Headings of an article, used to build its table of contents. */
export function headings(article: Article): { id: string; text: string }[] {
  const out: { id: string; text: string }[] = [];
  walkBlocks(article.blocks, (b) => {
    if (b.type === 'h2') out.push({ id: b.id, text: b.text });
  });
  return out;
}

function blockText(b: Block): string {
  switch (b.type) {
    case 'p':
    case 'h2':
    case 'h3':
      return b.type === 'p' ? b.text : b.type === 'h2' ? b.text : b.text;
    case 'list':
      return b.items.join(' ');
    case 'callout':
      return `${b.title} ${b.text}`;
    case 'rule':
      return b.text;
    case 'table':
      return [b.caption ?? '', ...b.head, ...b.rows.flat()].join(' ');
    case 'detail':
      return b.summary;
    case 'anim':
      return b.caption;
    case 'link':
      return b.text;
  }
}

/** Plain text of an article for searching. */
export function articleText(article: Article): string {
  const parts: string[] = [article.title, article.summary, article.keywords.join(' ')];
  walkBlocks(article.blocks, (b) => parts.push(blockText(b)));
  return parts.join(' ').toLowerCase();
}

/**
 * Articles that contain every word of the query, best matches first. A match in the title or the
 * keywords outranks a match in the body.
 */
export function searchArticles(query: string): Article[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ARTICLES;
  const scored: { article: Article; score: number }[] = [];
  for (const article of ARTICLES) {
    const body = articleText(article);
    if (!words.every((w) => body.includes(w))) continue;
    const head = `${article.title} ${article.keywords.join(' ')}`.toLowerCase();
    const score = words.reduce((s, w) => s + (head.includes(w) ? 3 : 1), 0);
    scored.push({ article, score });
  }
  return scored.sort((a, b) => b.score - a.score).map((s) => s.article);
}
