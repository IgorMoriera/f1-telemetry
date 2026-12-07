import { describe, expect, it } from 'vitest';
import { CHARTS } from './charts';

// Every source file of the app, read as plain text, so the test can see which chart ids the pages use.
const sources = import.meta.glob('../**/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/**
 * Ids of all charts in the source. Pages pass a literal `id="..."` to <ChartCard> directly or through a wrapper
 * (<SqlChart> on the history page), so every literal `id="snake_case"` attribute counts as a chart id.
 * Chart ids are snake_case; plain HTML ids (e.g. a datalist) use hyphens and are ignored.
 */
function usedChartIds(): { id: string; file: string }[] {
  const found: { id: string; file: string }[] = [];
  for (const [file, text] of Object.entries(sources)) {
    for (const m of text.matchAll(/(?<![\w-])id="([a-z0-9_]+)"/g)) found.push({ id: m[1], file });
  }
  return found;
}

describe('chart documentation', () => {
  const used = usedChartIds();

  it('finds the charts of the app (guards against the regular expression silently matching nothing)', () => {
    expect(used.length).toBeGreaterThanOrEqual(15);
  });

  it('documents every chart that is on a page', () => {
    const missing = used.filter(({ id }) => !(id in CHARTS)).map(({ id, file }) => `${id} (${file})`);
    expect(missing, `charts without an entry in content/charts.ts: ${missing.join(', ')}`).toEqual([]);
  });

  it('every chart has the three parts a reader needs: how to read, how to use, method', () => {
    for (const [id, doc] of Object.entries(CHARTS)) {
      expect(doc.title.trim(), `${id}: title`).not.toBe('');
      for (const part of ['how_to_read', 'how_to_use', 'method'] as const) {
        expect(doc[part].trim().length, `${id}: ${part} is too short`).toBeGreaterThan(40);
      }
    }
  });

  it('does not keep documentation of charts that no longer exist', () => {
    const everything = Object.entries(sources)
      .map(([, text]) => text)
      .join('\n');
    const stale = Object.keys(CHARTS).filter((id) => !everything.includes(`"${id}"`) && !everything.includes(`'${id}'`));
    expect(stale, `entries in content/charts.ts that no page uses: ${stale.join(', ')}`).toEqual([]);
  });
});
