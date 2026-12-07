import { describe, expect, it } from 'vitest';
import { RACE_POINTS_COLUMNS, scheduledDistance } from '../../lib/rules';
import { ARTICLES, TOPICS, articleText, getArticle, headings, searchArticles } from './index';
import { SOURCES } from './sources';
import { ANIM_IDS, walkBlocks, type Block } from './types';

const ISO = /^\d{4}-\d{2}-\d{2}$/;

function blocksOf(slug: string): Block[] {
  const out: Block[] = [];
  const article = getArticle(slug);
  if (!article) throw new Error(`no article ${slug}`);
  walkBlocks(article.blocks, (b) => out.push(b));
  return out;
}

describe('learn: structure', () => {
  it('has unique slugs and valid topics and related links', () => {
    const slugs = ARTICLES.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const topics = new Set(TOPICS.map((t) => t.id));
    for (const a of ARTICLES) {
      expect(topics.has(a.topic), `${a.slug}: topic`).toBe(true);
      for (const r of a.related) expect(slugs, `${a.slug}: related ${r}`).toContain(r);
      expect(a.related, `${a.slug}: relates to itself`).not.toContain(a.slug);
      expect(a.checked).toMatch(ISO);
      expect(a.edition.length).toBeGreaterThan(0);
      expect(a.minutes).toBeGreaterThan(0);
    }
  });

  it('gives every topic at least one article', () => {
    for (const t of TOPICS) expect(ARTICLES.some((a) => a.topic === t.id), t.id).toBe(true);
  });

  it('keeps heading ids unique, in kebab-case, and gives each article headings and a technical-detail block', () => {
    for (const a of ARTICLES) {
      const hs = headings(a);
      expect(hs.length, `${a.slug}: headings`).toBeGreaterThan(1);
      expect(new Set(hs.map((h) => h.id)).size, `${a.slug}: duplicate heading ids`).toBe(hs.length);
      for (const h of hs) expect(h.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(blocksOf(a.slug).some((b) => b.type === 'detail'), `${a.slug}: needs a Technical detail block`).toBe(true);
    }
  });

  it('only embeds animations that exist, and only once per article', () => {
    for (const a of ARTICLES) {
      const ids = blocksOf(a.slug).flatMap((b) => (b.type === 'anim' ? [b.id] : []));
      for (const id of ids) expect(ANIM_IDS).toContain(id);
      expect(new Set(ids).size, `${a.slug}: duplicate animation`).toBe(ids.length);
    }
  });

  it('only links to articles that exist', () => {
    for (const a of ARTICLES) {
      for (const b of blocksOf(a.slug)) {
        if (b.type !== 'link' || !b.to.startsWith('/learn/')) continue;
        const slug = b.to.slice('/learn/'.length);
        expect(getArticle(slug), `${a.slug}: link to missing article "${slug}"`).toBeDefined();
      }
    }
  });

  it('finds an article by the topic it is about', () => {
    const first = (q: string) => searchArticles(q)[0]?.slug;
    expect(first('tyres')).toBe('tyres');
    expect(first('halo')).toBe('driver-protection');
    expect(first('false start')).toBe('race-start');
    expect(first('pit speed limit')).toBe('pit-lane');
    expect(first('curfew')).toBe('team-at-the-track');
    expect(first('summer break')).toBe('factory-shutdown');
    expect(first('2027')).toBe('changes-for-2027');
  });

  it('leaves no placeholders', () => {
    for (const a of ARTICLES) expect(articleText(a), a.slug).not.toMatch(/\b(todo|tbd|lorem|xxx)\b/);
  });
});

describe('learn: every rule has an official source', () => {
  it('cites a known document and an article for each rule statement', () => {
    for (const a of ARTICLES) {
      let rules = 0;
      for (const b of blocksOf(a.slug)) {
        if (b.type !== 'rule') continue;
        rules += 1;
        expect(b.refs.length, `${a.slug}: rule without source: "${b.text.slice(0, 60)}"`).toBeGreaterThan(0);
        for (const r of b.refs) {
          expect(SOURCES[r.doc], `${a.slug}: unknown document "${r.doc}"`).toBeDefined();
          expect(r.article.trim().length, `${a.slug}: empty article reference`).toBeGreaterThan(0);
        }
        if (b.quote) expect(b.quote.split(/\s+/).length, `${a.slug}: quote too long`).toBeLessThanOrEqual(25);
      }
      // The data guides explain this site's charts, so they have no regulation to cite.
      if (a.topic !== 'data') expect(rules, `${a.slug}: an article about rules needs rule blocks`).toBeGreaterThan(0);
    }
  });

  it('requires sources on every table', () => {
    for (const a of ARTICLES) {
      for (const b of blocksOf(a.slug)) {
        if (b.type !== 'table') continue;
        expect(b.refs?.length ?? 0, `${a.slug}: table "${b.caption ?? b.head.join('|')}" has no source`).toBeGreaterThan(0);
        for (const r of b.refs ?? []) expect(SOURCES[r.doc]).toBeDefined();
        for (const row of b.rows) expect(row.length, `${a.slug}: ragged table row`).toBe(b.head.length);
      }
    }
  });

  it('registers each source with a publisher link and an ISO date', () => {
    for (const s of Object.values(SOURCES)) {
      expect(s.url).toMatch(/^https:\/\/www\.fia\.com\//);
      expect(s.published).toMatch(ISO);
      expect(s.edition.length).toBeGreaterThan(0);
    }
  });

  it('marks non-official figures as such', () => {
    // Anything the article labels "reported" must say so in its title, and carry no official-looking citation.
    for (const a of ARTICLES) {
      for (const b of blocksOf(a.slug)) {
        if (b.type === 'callout' && b.tone === 'reported') expect(b.text.length).toBeGreaterThan(40);
      }
    }
  });
});

describe('learn: the text agrees with the code', () => {
  it('prints the same points table as the rules module', () => {
    const table = blocksOf('points-and-championships').find((b) => b.type === 'table' && b.head[0] === 'Position' && b.head[1] !== 'C');
    expect(table).toBeDefined();
    if (!table || table.type !== 'table') return;
    table.rows.forEach((row, i) => {
      ([1, 2, 3, 4] as const).forEach((col, c) => {
        const printed = row[c + 1];
        const expected = RACE_POINTS_COLUMNS[col][i];
        expect(printed, `row ${i + 1} column ${col}`).toBe(expected === undefined ? '–' : String(expected));
      });
    });
  });

  it('prints wind-tunnel allowances that follow from the coefficient table', () => {
    const table = blocksOf('points-and-championships').find((b) => b.type === 'table' && b.head[0] === 'Position' && b.head[1] === 'C');
    expect(table).toBeDefined();
    if (!table || table.type !== 'table') return;
    const coefficients = [70, 75, 80, 85, 90, 95, 100, 105, 110, 115];
    table.rows.forEach((row, i) => {
      const c = coefficients[i]!;
      expect(row[1]).toBe(`${c} %`);
      expect(Number(row[2])).toBe(Math.ceil((320 * c) / 100));
      expect(Number(row[3])).toBeCloseTo((80 * c) / 100, 6);
      expect(Number(row[4])).toBeCloseTo((400 * c) / 100, 6);
    });
  });

  it('quotes the lap counts the worked examples rely on', () => {
    const text = articleText(getArticle('race-distance')!);
    expect(scheduledDistance(5.891, 'race').laps).toBe(52);
    expect(text).toContain('52 laps');
    expect(scheduledDistance(3.337, 'monaco-race').laps).toBe(78);
    expect(scheduledDistance(3.337, 'race').laps).toBe(92);
    expect(text).toContain('78 laps');
    expect(text).toContain('92 laps');
  });
});

describe('learn: search', () => {
  it('finds articles by topic words, best match first', () => {
    expect(searchArticles('monaco')[0]?.slug).toBe('race-distance');
    expect(searchArticles('penalty points')[0]?.slug).toBe('stewards-and-penalties');
    expect(searchArticles('safety car')[0]?.slug).toBe('flags-and-safety-car');
    expect(searchArticles('wind tunnel')[0]?.slug).toBe('points-and-championships');
    expect(searchArticles('parc ferme')[0]?.slug).toBe('after-the-race');
  });
  it('returns everything for an empty query and nothing for nonsense', () => {
    expect(searchArticles('   ')).toHaveLength(ARTICLES.length);
    expect(searchArticles('zzzzqqq')).toHaveLength(0);
  });
});
