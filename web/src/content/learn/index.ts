// Learn content registry: topics, articles and a small search over their text.
import { aeroTesting } from './articles/aero-testing';
import { afterTheRace } from './articles/after-the-race';
import { brakes } from './articles/brakes';
import { changesFor2027 } from './articles/changes-for-2027';
import { costCap } from './articles/cost-cap';
import { costCapBreaches } from './articles/cost-cap-breaches';
import { driverAids } from './articles/driver-aids';
import { driverProtection } from './articles/driver-protection';
import { driversAndReserves } from './articles/drivers-and-reserves';
import { engineParts } from './articles/engine-parts-and-grid-penalties';
import { engineSupply } from './articles/engine-supply';
import { factoryShutdown } from './articles/factory-shutdown';
import { finishAndPodium } from './articles/finish-and-podium';
import { flagsAndSafetyCar } from './articles/flags-and-safety-car';
import { flexibleWings } from './articles/flexible-wings';
import { fuel } from './articles/fuel';
import { gearbox } from './articles/gearbox';
import { materials } from './articles/materials';
import { overtakingAndActiveAero } from './articles/overtaking-and-active-aero';
import { parcFermeBeforeRace } from './articles/parc-ferme-before-race';
import { pitLane } from './articles/pit-lane';
import { pointsAndChampionships } from './articles/points-and-championships';
import { powerUnitAndEnergy } from './articles/power-unit-and-energy';
import { protestsAndAppeals } from './articles/protests-and-appeals';
import { raceDistance } from './articles/race-distance';
import { raceStart } from './articles/race-start';
import { rainAndHeat } from './articles/rain-and-heat';
import { radioAndTelemetry } from './articles/radio-and-telemetry';
import { redFlagsAndRestarts } from './articles/red-flags-and-restarts';
import { safetyCarInDetail } from './articles/safety-car-in-detail';
import { sprintWeekend } from './articles/sprint-weekend';
import { stewardsAndPenalties } from './articles/stewards-and-penalties';
import { suspensionAndSteering } from './articles/suspension-and-steering';
import { teamAtTheTrack } from './articles/team-at-the-track';
import { testing } from './articles/testing';
import { tyres } from './articles/tyres';
import { weekendAndQualifying } from './articles/weekend-and-qualifying';
import { weightAndSize } from './articles/weight-and-size';
import { whoMakesTheRules } from './articles/who-makes-the-rules';
import { whoRunsARace } from './articles/who-runs-a-race';
import { comparingTwoDrivers } from './articles/comparing-two-drivers';
import { dataLimits } from './articles/data-limits';
import { racePaceAndStints } from './articles/race-pace-and-stints';
import { readingASpeedTrace } from './articles/reading-a-speed-trace';
import { walkBlocks, type Article, type Block, type Topic, type TopicId } from './types';

export const TOPICS: Topic[] = [
  { id: 'races', title: 'How races work', blurb: 'Weekend and Sprint formats, the start, distance, the finish and what changes next.' },
  { id: 'points', title: 'Points and championships', blurb: 'How points are scored, how ties are broken and what a title is worth.' },
  { id: 'rules', title: 'Rules on track', blurb: 'Flags, the Safety Car, red flags, wet and hot races, and the pit lane.' },
  { id: 'stewards', title: 'Stewards and penalties', blurb: 'How incidents are judged, what every penalty means and how a result is challenged.' },
  { id: 'cars', title: 'The cars', blurb: 'Tyres, wings, power, fuel, brakes, electronics, protection and what the FIA checks.' },
  { id: 'teams', title: 'Teams, drivers and money', blurb: 'Drivers, staff limits, testing, the cost cap, engine supply and who makes the rules.' },
  { id: 'data', title: 'Reading the data', blurb: 'Speed traces, driver comparisons, race pace and the limits of public data.' },
];

// Listed in topic order: the hub shows them like this, and search ties keep this order.
export const ARTICLES: Article[] = [
  raceDistance,
  weekendAndQualifying,
  sprintWeekend,
  raceStart,
  finishAndPodium,
  changesFor2027,
  pointsAndChampionships,
  flagsAndSafetyCar,
  safetyCarInDetail,
  redFlagsAndRestarts,
  rainAndHeat,
  pitLane,
  stewardsAndPenalties,
  protestsAndAppeals,
  whoRunsARace,
  tyres,
  overtakingAndActiveAero,
  flexibleWings,
  powerUnitAndEnergy,
  engineParts,
  fuel,
  gearbox,
  brakes,
  suspensionAndSteering,
  weightAndSize,
  materials,
  driverAids,
  radioAndTelemetry,
  driverProtection,
  afterTheRace,
  parcFermeBeforeRace,
  driversAndReserves,
  teamAtTheTrack,
  factoryShutdown,
  testing,
  aeroTesting,
  costCap,
  costCapBreaches,
  engineSupply,
  whoMakesTheRules,
  readingASpeedTrace,
  comparingTwoDrivers,
  racePaceAndStints,
  dataLimits,
];

export const getArticle = (slug: string | undefined): Article | undefined => ARTICLES.find((a) => a.slug === slug);
export const topicTitle = (id: TopicId): string => TOPICS.find((t) => t.id === id)?.title ?? id;

/** True when the article embeds at least one animation. */
export function isInteractive(article: Article): boolean {
  let found = false;
  walkBlocks(article.blocks, (b) => {
    if (b.type === 'anim') found = true;
  });
  return found;
}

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
