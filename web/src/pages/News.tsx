// News: what is coming up, and Formula 1 headlines that open on the publisher's own site (see docs/news.md).
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Empty, PageHeader, Panel, riseAt, Segmented, Select, Spinner, useAsync } from '../components/ui';
import { KEY_DATES } from '../content/keyDates';
import { getCalendar, getNews, type News as NewsDoc } from '../data/api';
import { comingUp, filterNews, groupByDay, TOPICS, type Topic } from '../lib/news';

const PAGE = 25;

const OFFICIAL = [
  { label: 'Formula 1: latest news', url: 'https://www.formula1.com/en/latest' },
  { label: 'FIA: news', url: 'https://www.fia.com/news' },
  { label: 'BBC Sport: Formula 1', url: 'https://www.bbc.co.uk/sport/formula1' },
];

function ComingUp() {
  const calendar = useAsync(getCalendar, []);
  const [now] = useState(() => Date.now());
  // Without the calendar the hand-written dates still show.
  const list = comingUp(calendar.data ?? null, KEY_DATES, now);
  if (!list.length) return null;
  return (
    <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
      {list.slice(0, 3).map((e, i) => (
        <div key={e.name} style={riseAt(i)} className="rise rounded-xl border border-line border-l-4 border-l-accent bg-panel px-3 py-2 sm:px-4 sm:py-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-base font-semibold sm:text-lg">{e.when}</span>
            <span className="num shrink-0 text-xs text-muted">{e.days === 0 ? 'on now' : e.days === 1 ? 'tomorrow' : `in ${e.days} days`}</span>
          </div>
          <div className="text-sm font-medium sm:mt-1">{e.name}</div>
          <div className="hidden text-xs text-muted sm:block">{e.place}</div>
          {e.note && <div className="mt-1 hidden text-xs text-muted sm:block">{e.note}</div>}
          {e.url && <a className="inline-block text-xs text-accent hover:underline sm:mt-1" href={e.url} target="_blank" rel="noreferrer">Announcement ↗</a>}
        </div>
      ))}
    </div>
  );
}

function Headlines({ news }: { news: NewsDoc }) {
  const [params, setParams] = useSearchParams();
  const [shown, setShown] = useState(PAGE);
  const [now] = useState(() => Date.now());
  const topic = TOPICS.find((t) => t.value === params.get('topic'))?.value ?? 'all';
  const source = news.sources.find((s) => s.id === params.get('source'))?.id ?? 'all';
  const names = Object.fromEntries(news.sources.map((s) => [s.id, s.name]));
  const portuguese = new Set(news.sources.filter((s) => s.lang === 'pt').map((s) => s.id));
  const found = filterNews(news.items, topic, source);
  const visible = found.slice(0, shown);

  const pick = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value === 'all') next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
    setShown(PAGE);
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Segmented<Topic> value={topic} onChange={(v) => pick('topic', v)} options={[...TOPICS]} />
        <Select label="Source" value={source} onChange={(v) => pick('source', v)}
          options={[{ value: 'all', label: 'All sources' }, ...news.sources.map((s) => ({ value: s.id, label: s.lang === 'pt' ? `${s.name} (PT)` : s.name }))]} />
      </div>
      {found.length === 0 && <Empty>No headline matches this filter right now.</Empty>}
      {groupByDay(visible, now).map((group) => (
        <section key={group.label} className="mb-4">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{group.label}</h2>
          <ul className="divide-y divide-line rounded-xl border border-line bg-panel">
            {group.items.map((i) => (
              // Counted over the whole page, and from zero again for each batch that "Show more" adds.
              <li key={i.url} style={riseAt(visible.indexOf(i) % PAGE)} className="rise">
                <a href={i.url} target="_blank" rel="noreferrer" className="group block px-4 py-3 hover:bg-panel2">
                  <div className="flex items-center gap-2 text-xs text-muted">
                    <span className="rounded border border-line px-1.5 py-px font-semibold text-fg">{names[i.source] ?? i.source}</span>
                    <time dateTime={i.published}>{new Date(i.published).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</time>
                    {portuguese.has(i.source) && <span title="In Portuguese">PT</span>}
                  </div>
                  <h3 lang={portuguese.has(i.source) ? 'pt-BR' : undefined} className="mt-1 font-semibold leading-snug group-hover:text-accent">{i.title} <span className="text-muted">↗</span></h3>
                  {i.summary && <p className="mt-1 text-sm leading-relaxed text-muted">{i.summary}</p>}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {found.length > shown && (
        <button type="button" onClick={() => setShown(shown + PAGE)} className="w-full rounded-lg border border-line bg-panel py-2 text-sm font-medium hover:bg-panel2 pointer-coarse:py-3">
          Show more ({found.length - shown})
        </button>
      )}
    </div>
  );
}

export default function News() {
  const news = useAsync(getNews, []);
  return (
    <>
      <PageHeader
        title="News"
        subtitle="Formula 1 headlines from the FIA and nine news sites, checked every three hours. Each one opens on the publisher's own site."
      />
      <ComingUp />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
        <div>
          {news.loading && <Spinner label="Loading the headlines…" />}
          {news.error ? <Empty>The headlines are not available right now. The official sites are linked beside this box.</Empty> : null}
          {news.data && <Headlines news={news.data} />}
        </div>
        <Panel title="Official sites" className="self-start">
          <ul className="space-y-2 text-sm">
            {OFFICIAL.map((o) => (
              <li key={o.url}>
                <a className="text-accent hover:underline" href={o.url} target="_blank" rel="noreferrer">{o.label} ↗</a>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Headlines and summaries belong to their publishers. This page only points to their stories.
          </p>
        </Panel>
      </div>
    </>
  );
}
