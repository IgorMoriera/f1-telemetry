// Renders the typed blocks of a Learn article. Rules always show their official source next to them.
import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { SOURCES } from '../content/learn/sources';
import type { Block, Ref } from '../content/learn/types';
import { Anim } from './registry';

/** Minimal inline markup: **bold** and `code`. Nothing else is interpreted, and no HTML is injected. */
export function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') ? <strong key={i} className="font-semibold text-fg">{p.slice(2, -2)}</strong>
        : p.startsWith('`') ? <code key={i} className="rounded bg-panel2 px-1 py-0.5 font-mono text-[0.85em]">{p.slice(1, -1)}</code>
        : <Fragment key={i}>{p}</Fragment>,
      )}
    </>
  );
}

export function SourceChips({ refs }: { refs: Ref[] }) {
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      {refs.map((r) => {
        const doc = SOURCES[r.doc];
        if (!doc) return null;
        return (
          <a
            key={`${r.doc}-${r.article}`}
            href={doc.url}
            target="_blank"
            rel="noopener noreferrer"
            title={`${doc.title}, ${doc.edition} (${doc.published}). Opens the FIA’s PDF.`}
            className="rounded-full border border-line bg-panel2 px-2 py-0.5 text-[11px] text-muted no-underline hover:border-accent hover:text-fg"
          >
            {doc.short} · {r.article}
          </a>
        );
      })}
    </span>
  );
}

const CALLOUT: Record<'note' | 'tip' | 'reported', { box: string; badge: string; label: string }> = {
  note: { box: 'border-line bg-panel2', badge: 'bg-line text-fg', label: 'Note' },
  tip: { box: 'border-good/50 bg-good/10', badge: 'bg-good/20 text-good', label: 'Good to know' },
  reported: { box: 'border-warn/50 bg-warn/10', badge: 'bg-warn/20 text-warn', label: 'Not official' },
};

export function Blocks({ blocks }: { blocks: Block[] }): ReactNode {
  return blocks.map((b, i) => <BlockView key={i} block={b} />);
}

function BlockView({ block: b }: { block: Block }) {
  switch (b.type) {
    case 'h2':
      return <h2 id={b.id} className="mt-9 scroll-mt-6 border-b border-line pb-1.5 text-lg font-semibold tracking-tight">{b.text}</h2>;
    case 'h3':
      return <h3 className="mt-5 text-base font-semibold">{b.text}</h3>;
    case 'p':
      return <p className="mt-3 text-[15px] leading-relaxed text-fg/90"><Inline text={b.text} /></p>;
    case 'list': {
      const Tag = b.ordered ? 'ol' : 'ul';
      return (
        <Tag className={`mt-3 space-y-2 pl-5 text-[15px] leading-relaxed text-fg/90 ${b.ordered ? 'list-decimal' : 'list-disc'}`}>
          {b.items.map((it, i) => <li key={i}><Inline text={it} /></li>)}
        </Tag>
      );
    }
    case 'callout': {
      const c = CALLOUT[b.tone];
      return (
        <aside className={`mt-4 rounded-lg border p-3 ${c.box}`}>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${c.badge}`}>{c.label}</span>
            {b.title}
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-fg/90"><Inline text={b.text} /></p>
        </aside>
      );
    }
    case 'rule':
      return (
        <div className="mt-3 rounded-r-lg border-l-4 border-accent bg-panel px-4 py-3">
          <p className="text-[15px] leading-relaxed"><Inline text={b.text} /></p>
          {b.quote && <p className="mt-1.5 text-xs italic text-muted">“{b.quote}”</p>}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted">
            <span>Official source</span>
            <SourceChips refs={b.refs} />
          </div>
        </div>
      );
    case 'detail':
      return (
        <details className="group mt-5 rounded-lg border border-line bg-panel">
          <summary className="cursor-pointer select-none px-4 py-2.5 text-sm font-medium marker:text-muted hover:text-accent">{b.summary}</summary>
          <div className="border-t border-line px-4 pb-4"><Blocks blocks={b.blocks} /></div>
        </details>
      );
    case 'anim':
      return <Anim id={b.id} caption={b.caption} />;
    case 'table':
      return (
        <figure className="mt-4">
          {b.caption && <figcaption className="mb-1.5 text-xs text-muted">{b.caption}</figcaption>}
          <div className="overflow-x-auto rounded-lg border border-line">
            {/* Only wide tables keep a minimum width and scroll; narrow ones wrap so a phone shows every column. */}
            <table className={`w-full text-left text-sm ${b.head.length > 3 ? 'min-w-[32rem]' : ''}`}>
              <thead className="bg-panel2 text-xs text-muted">
                <tr>{b.head.map((h) => <th key={h} scope="col" className="px-3 py-2 font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {b.rows.map((row, r) => (
                  <tr key={r} className="border-t border-line align-top">
                    {row.map((cell, c) => (
                      <td key={c} className={`px-3 py-2 ${c === 0 ? 'font-medium' : 'text-fg/90'}`}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {b.refs && (
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
              <span>Official source</span>
              <SourceChips refs={b.refs} />
            </div>
          )}
        </figure>
      );
    case 'link':
      return <p className="mt-5 text-sm"><Link to={b.to} className="text-accent hover:underline">{b.text}</Link></p>;
  }
}
