// Small-file access (JSON) and typed shapes of the documents the pipeline publishes.
import { dataUrl } from '../config';

const cache = new Map<string, Promise<unknown>>();

/** Fetch a JSON file from the dataset (memoised for the lifetime of the page). */
export function fetchJson<T>(path: string): Promise<T> {
  let p = cache.get(path) as Promise<T> | undefined;
  if (!p) {
    p = fetch(dataUrl(path)).then((r) => {
      if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
      return r.json() as Promise<T>;
    });
    p.catch(() => cache.delete(path)); // do not cache failures
    cache.set(path, p);
  }
  return p;
}

export interface DriverStanding {
  pos: number; driver_id: string; code: string; name: string; country: string | null;
  team_id: string | null; points: number; gap: number; wins: number; podiums: number;
}
export interface TeamStanding {
  pos: number; team_id: string; name: string; points: number; wins: number; country: string | null; color: string;
}
export interface PodiumEntry {
  pos: number; driver_id: string; code: string; name: string; team_id: string; time: string | null;
}
export interface RaceSummary {
  round: number; name: string; official_name?: string; date: string; circuit_id: string; circuit?: string;
  country: string | null; laps?: number | null; podium?: PodiumEntry[];
  fastest_lap?: { driver_id: string; code: string; time: string | null; lap: number } | null;
  pole?: { driver_id: string; code: string; time: string | null } | null;
}
export interface Current {
  season: number; status: 'complete' | 'in_progress'; rounds_total: number; rounds_done: number;
  drivers: DriverStanding[]; constructors: TeamStanding[];
  progression: { rounds: { round: number; name: string; date: string }[]; drivers: Record<string, number[]>; constructors: Record<string, number[]> };
  last_race: RaceSummary | null; next_race: { round: number; name: string; date: string; time_utc: string | null; circuit_id: string; country: string | null } | null;
  champion: DriverStanding | null; champion_team: TeamStanding | null;
  calendar: { round: number; name: string; date: string; circuit_id: string; country: string | null }[];
  last_update: string; pipeline_version: string; f1db_release: string | null;
}
export interface Track {
  circuit_id: string; year: number; source_session: string; ref_length_m: number; x: number[]; y: number[]; step_m: number;
  start: [number, number]; sectors_m: number[]; rotation: number; pit_loss: { normal: string; sc: string; vsc: string } | null;
  corners: { n: number; letter: string; d_m: number; x: number; y: number; angle: number; fit: number }[];
}
export interface Manifest {
  schema_version: string; pipeline_version: string; generated_at: string;
  files: Record<string, { bytes: number; rows: number | null; sha256: string }>;
}

/** One FIA document. Documents are linked to the FIA site, never re-hosted. */
export interface FiaDoc {
  title: string;
  /** decision | infringement | summons | classification | technical | sporting | notes | other */
  type: string;
  published: string | null;
  url: string;
  number: string | null;
  /** Filled when the PDF text says a penalty was imposed (regex based, see pipeline/sources/fia.py). */
  penalty: { driver: string | null; car: number | null; kind: string; value: string | null; reason: string | null } | null;
  /** penalty | no_further_action | unclear, or null when the PDF was not read. */
  outcome: string | null;
}
export interface FiaYear {
  year: number;
  generated_at: string;
  source: string;
  events: { event: string; round: number | null; docs: FiaDoc[] }[];
}

export type RegKind = 'general' | 'sporting' | 'technical' | 'financial_teams' | 'financial_pu' | 'operational' | 'other';

/** One published edition of an FIA regulation: a title and a link, the documents themselves stay on fia.com. */
export interface RegEdition {
  /** Season the regulation applies to; null for documents that name none (the financial regulations of 2021 and 2022). */
  season: number | null;
  kind: RegKind;
  /** Letter A-F of the 2026 structure, null for the older documents. */
  section: string | null;
  /** True for the power-unit specific documents. */
  pu: boolean;
  issue: number | null;
  /** Date the FIA published the edition (ISO). */
  published: string | null;
  /** Date written in the title; sometimes mistyped, so `published` is the one to show. */
  edition_date: string | null;
  title: string;
  url: string;
  /** Newest edition of its document (same season, kind and power-unit flag). */
  latest: boolean;
}
export interface RegsIndex { generated_at: string; source: string; editions: RegEdition[] }

/** Race weekends of this season and the next (hot/calendar.json, built from OpenF1). All timestamps are UTC. */
export interface CalendarSession { code: string; name: string; start: string; end: string }
export interface CalendarEvent {
  /** Null for a cancelled event. */
  round: number | null; name: string; circuit_id: string | null; circuit: string | null; place: string | null;
  country: string | null; utc_offset_min: number | null; start: string; end: string;
  sprint: boolean; cancelled: boolean;
  /** First time on the calendar / back after at least one season away. */
  new: boolean; returns: boolean;
  sessions: CalendarSession[];
  last_winner: { year: number; driver_id: string; name: string; code: string; team_id: string } | null;
}
export interface CalendarSeason {
  season: number;
  /** False while Formula 1 has published the days but not the session times (the hours are placeholders). */
  times_confirmed: boolean;
  events: CalendarEvent[];
  testing: { name: string; circuit: string | null; country: string | null; start: string; end: string }[];
}
export interface Calendar { source: string; generated_at: string; seasons: CalendarSeason[] }

export const getCurrent = () => fetchJson<Current>('hot/current.json');
export const getCalendar = () => fetchJson<Calendar>('hot/calendar.json');

/** A headline: the publisher's title and a short extract, linking to the story on their site. */
export interface NewsItem {
  source: string; title: string; summary: string; url: string; published: string; topics: string[];
  /** Address of the same story on the source's sister site, which is the one shown when all sources are listed. */
  same_as?: string;
}
export interface News { generated_at: string; sources: { id: string; name: string; home: string; lang?: string }[]; items: NewsItem[] }
export const getNews = () => fetchJson<News>('news/news.json');
export const getRegs = () => fetchJson<RegsIndex>('regs/editions.json');
export const getFia = (year: number) => fetchJson<FiaYear>(`fia/${year}.json`);
export const getManifest = () => fetchJson<Manifest>('manifest.json');
export const getTrack = (circuitId: string) => fetchJson<Track>(`tracks/${circuitId}.json`);
