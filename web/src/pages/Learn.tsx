// Learn hub: explanatory articles built from the official regulations, then the data-reading guide and glossary.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Empty, PageHeader, Panel } from '../components/ui';
import { GLOSSARY, GUIDE } from '../content/glossary';
import { ARTICLES, TOPICS, isInteractive, searchArticles } from '../content/learn';
import type { TopicId } from '../content/learn/types';

export default function Learn() {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<TopicId | 'all'>('all');
  const found = useMemo(() => searchArticles(query), [query]);
  const shown = found.filter((a) => topic === 'all' || a.topic === topic);

  return (
    <>
      <PageHeader
        title="Learn"
        subtitle="Formula 1 explained from the official regulations: how a race works, how points and penalties are decided, and how to read the data on this site."
        right={
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search: Monaco, safety car, tie-break…"
            aria-label="Search the articles"
            className="w-64 rounded-md border border-line bg-panel2 px-3 py-1.5 text-sm"
          />
        }
      />

      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Topic">
        {([{ id: 'all', title: 'All topics' }, ...TOPICS] as { id: TopicId | 'all'; title: string }[]).map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={topic === t.id}
            onClick={() => setTopic(t.id)}
            className={`rounded-full border px-3 py-1 text-xs pointer-coarse:py-2 ${topic === t.id ? 'border-accent bg-accent text-white' : 'border-line bg-panel2 text-muted hover:text-fg'}`}
          >
            {t.title}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <Empty>No article matches “{query}”{topic !== 'all' ? ' in this topic' : ''}. Try a shorter word.</Empty>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((a) => (
            <li key={a.slug}>
              <Link to={`/learn/${a.slug}`} className="press flex h-full flex-col rounded-xl border border-line bg-panel p-4 transition-colors hover:border-accent">
                <span className="text-[11px] font-medium uppercase tracking-wide text-accent">{TOPICS.find((t) => t.id === a.topic)?.title}</span>
                <span className="mt-1 text-base font-semibold leading-snug">{a.title}</span>
                <span className="mt-2 flex-1 text-sm text-muted">{a.summary}</span>
                <span className="mt-3 flex flex-wrap gap-x-3 text-[11px] text-muted">
                  <span>{a.minutes} min</span>
                  <span>{a.level === 'beginner' ? 'Beginner friendly' : 'Some technical detail'}</span>
                  {isInteractive(a) && <span>Interactive</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Panel title="How these articles are written" className="mt-6">
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
          <li>Every statement of a rule is followed by the document and article it comes from, with a link to the FIA’s own PDF. The PDF always wins.</li>
          <li>Each article has a plain reading first and a collapsible “Technical detail” for people who want the exact mechanics.</li>
          <li>Figures that are not in an official document (an average lap time, a press report) are labelled “Not official”.</li>
          <li>The animations use the same code that the unit tests check against the regulation’s own examples.</li>
          <li>The articles about rules describe the {ARTICLES[0]?.edition.split(' (')[0]}. Rules change between seasons, so check the edition date on each article.</li>
        </ul>
      </Panel>

      <Panel title="How to compare two laps in five steps" className="mt-4">
        <ol className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {GUIDE.map((g) => (
            <li key={g.title} className="rounded-lg border border-line p-3">
              <div className="text-sm font-semibold">{g.title}</div>
              <p className="mt-1 text-sm text-muted">{g.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm">
          Ready? <Link to="/analysis" className="text-accent hover:underline">Open the analysis dashboard →</Link>
        </p>
      </Panel>
      <Panel title="Glossary" className="mt-4">
        <dl className="grid grid-cols-1 gap-x-8 gap-y-3 md:grid-cols-2">
          {GLOSSARY.map((g) => (
            <div key={g.term}>
              <dt className="text-sm font-semibold">{g.term}</dt>
              <dd className="text-sm text-muted">{g.meaning}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </>
  );
}
