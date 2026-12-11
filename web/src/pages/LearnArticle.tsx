// A single Learn article: table of contents, the content blocks, the documents it cites and related reading.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ARTICLES, getArticle, headings, topicTitle } from '../content/learn';
import { SOURCES } from '../content/learn/sources';
import { walkBlocks } from '../content/learn/types';
import { Blocks } from '../learn/Prose';
import { DoneMark, Empty, useSeen } from '../components/ui';

/** Highlights the heading the reader is currently on. */
function useActiveHeading(ids: string[]): string | undefined {
  const [active, setActive] = useState<string | undefined>(ids[0]);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const seen = new Map<string, boolean>();
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        const first = ids.find((id) => seen.get(id));
        if (first) setActive(first);
      },
      { rootMargin: '0px 0px -70% 0px' },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    }
    return () => obs.disconnect();
  }, [ids]);
  return active;
}

/** The end of the article: a tick when the reader gets there, and where to go next. */
function Finished({ next }: { next?: { slug: string; title: string } }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  return (
    <div ref={ref} className="mt-10 flex items-center gap-4 rounded-xl border border-good/50 bg-good/10 p-4">
      <span className="grid h-10 w-10 shrink-0 place-items-center">{seen && <DoneMark size={36} />}</span>
      <div className="min-w-0">
        <div className="text-sm font-semibold">You made it to the end</div>
        {next && (
          <Link to={`/learn/${next.slug}`} className="text-sm text-accent hover:underline">
            Next: {next.title} →
          </Link>
        )}
      </div>
    </div>
  );
}

export default function LearnArticle() {
  const { slug } = useParams();
  const article = getArticle(slug);
  const toc = useMemo(() => (article ? headings(article) : []), [article]);
  const active = useActiveHeading(toc.map((h) => h.id));

  useEffect(() => {
    const previous = document.title;
    if (article) document.title = `${article.title} · Learn`;
    window.scrollTo(0, 0);
    return () => {
      document.title = previous;
    };
  }, [article]);

  const docs = useMemo(() => {
    const ids = new Set<string>();
    if (article) {
      walkBlocks(article.blocks, (b) => {
        if (b.type === 'rule') b.refs.forEach((r) => ids.add(r.doc));
        if (b.type === 'table') b.refs?.forEach((r) => ids.add(r.doc));
      });
    }
    return [...ids].map((id) => SOURCES[id]).filter((d): d is NonNullable<typeof d> => d !== undefined);
  }, [article]);

  if (!article) {
    return (
      <Empty>
        No article called “{slug}”. <Link className="text-accent hover:underline" to="/learn">Back to Learn</Link>
      </Empty>
    );
  }
  const related = article.related.map((s) => ARTICLES.find((a) => a.slug === s)).filter((a) => a !== undefined);

  return (
    <article className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
      <div className="min-w-0 max-w-3xl">
        <nav aria-label="Breadcrumb" className="mb-2 text-xs text-muted">
          <Link to="/learn" className="hover:text-fg">Learn</Link> <span aria-hidden>/</span> {topicTitle(article.topic)}
        </nav>
        <h1 className="text-2xl font-semibold tracking-tight">{article.title}</h1>
        <p className="mt-2 text-base text-muted">{article.summary}</p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          <span>{article.minutes} min read</span>
          <span>{article.level === 'beginner' ? 'Beginner friendly' : 'Some technical detail'}</span>
          <span>Describes the {article.edition}</span>
          <span>{docs.length > 0 ? 'Checked against the PDFs' : 'Checked'} on {article.checked}</span>
        </div>
        <Blocks blocks={article.blocks} />
        <Finished key={article.slug} next={related[0]} />

        {docs.length > 0 && (
          <section aria-labelledby="sources-title" className="mt-10 rounded-xl border border-line bg-panel p-4">
            <h2 id="sources-title" className="text-sm font-semibold">Official documents used in this article</h2>
            <ul className="mt-2 space-y-1.5 text-sm">
              {docs.map((d) => (
                <li key={d.id}>
                  <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">{d.title}</a>
                  <span className="text-muted"> · {d.edition}, published {d.published}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted">
              The text above paraphrases the regulations in plain words and quotes only very short phrases. The FIA’s PDF is always the authoritative text, and
              rules change between editions. If anything here disagrees with the PDF, the PDF wins.
            </p>
          </section>
        )}

        {related.length > 0 && (
          <section aria-labelledby="related-title" className="mt-8">
            <h2 id="related-title" className="text-sm font-semibold">Keep reading</h2>
            <ul className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {related.map((r) => (
                <li key={r.slug}>
                  <Link to={`/learn/${r.slug}`} className="block rounded-xl border border-line bg-panel p-3 hover:border-accent">
                    <div className="text-sm font-semibold">{r.title}</div>
                    <div className="mt-1 text-xs text-muted">{r.summary}</div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <aside className="hidden lg:block">
        <nav aria-label="On this page" className="sticky top-6 text-sm">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">On this page</div>
          <ul className="space-y-1 border-l border-line">
            {toc.map((h) => (
              <li key={h.id}>
                <a
                  href={`#${h.id}`}
                  onClick={(e) => {
                    // The app uses hash routing, so a plain #anchor would be taken as a route. Scroll instead.
                    e.preventDefault();
                    document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className={`-ml-px block border-l-2 py-1 pl-3 ${active === h.id ? 'border-accent font-medium text-fg' : 'border-transparent text-muted hover:text-fg'}`}
                >
                  {h.text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </article>
  );
}
