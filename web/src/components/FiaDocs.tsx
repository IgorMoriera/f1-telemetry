// FIA documents for one event: grouped by type, penalties first, each linking to the official PDF.
import { useMemo } from 'react';
import { getFia, type FiaDoc } from '../data/api';
import { Panel, Spinner, useAsync } from './ui';
import { dateLong } from '../lib/format';

export const FIA_HOME = 'https://www.fia.com/documents/championships/fia-formula-one-world-championship-14';

export const DOC_TYPES: Record<string, { label: string; order: number }> = {
  decision: { label: 'Decisions and penalties', order: 0 },
  infringement: { label: 'Infringements', order: 1 },
  summons: { label: 'Summons', order: 2 },
  classification: { label: 'Classifications', order: 3 },
  technical: { label: 'Technical', order: 4 },
  sporting: { label: 'Sporting', order: 5 },
  notes: { label: 'Event notes', order: 6 },
  other: { label: 'Other', order: 7 },
};

export const PENALTY_LABEL: Record<string, string> = {
  time_penalty: 'time penalty', drive_through: 'drive-through', stop_and_go: 'stop-and-go', grid_penalty: 'grid penalty',
  fine: 'fine', reprimand: 'reprimand', disqualification: 'disqualification',
};

/** True when a document is a decision that imposed something on a driver or team. */
export const isPenalty = (d: FiaDoc): boolean => d.penalty != null;

export function DocRow({ doc }: { doc: FiaDoc }) {
  return (
    <li className="flex items-start gap-2 py-1.5 text-sm">
      <span className={`mt-0.5 w-4 text-center ${isPenalty(doc) ? 'text-warn' : 'text-muted'}`} aria-hidden>
        {isPenalty(doc) ? '⚠' : '▤'}
      </span>
      <div className="min-w-0 flex-1">
        <a href={doc.url} target="_blank" rel="noopener noreferrer" className="break-words text-accent hover:underline">
          {doc.title}
        </a>
        <span className="sr-only"> (opens the FIA PDF in a new tab)</span>
        <div className="text-xs text-muted">
          {doc.number && <span>{doc.number} · </span>}
          {doc.published && <span>{dateLong(doc.published)}</span>}
          {doc.penalty && (
            <span className="ml-1 text-warn">
              {[doc.penalty.driver ?? (doc.penalty.car ? `Car ${doc.penalty.car}` : null), PENALTY_LABEL[doc.penalty.kind] ?? doc.penalty.kind, doc.penalty.value].filter(Boolean).join(' · ')}
            </span>
          )}
          {doc.outcome === 'no_further_action' && <span className="ml-1">· no further action</span>}
        </div>
      </div>
    </li>
  );
}

export function groupDocs(docs: FiaDoc[]): { type: string; label: string; docs: FiaDoc[] }[] {
  const by = new Map<string, FiaDoc[]>();
  for (const d of docs) by.set(d.type in DOC_TYPES ? d.type : 'other', [...(by.get(d.type in DOC_TYPES ? d.type : 'other') ?? []), d]);
  return [...by.entries()]
    .sort((a, b) => DOC_TYPES[a[0]].order - DOC_TYPES[b[0]].order)
    .map(([type, list]) => ({ type, label: DOC_TYPES[type].label, docs: list }));
}

/** Documents of one race weekend. Shows a graceful message when the season file does not exist yet. */
export function FiaPanel({ year, round }: { year: number; round: number }) {
  const { data, loading } = useAsync(() => getFia(year).catch(() => null), [year]);
  const ev = useMemo(() => data?.events.find((e) => e.round === round) ?? null, [data, round]);
  return (
    <Panel title="FIA documents" right={<a className="text-xs text-accent hover:underline" href={FIA_HOME} target="_blank" rel="noopener noreferrer">FIA site ↗</a>}>
      {loading && <Spinner />}
      {!loading && !ev && (
        <p className="text-sm text-muted">
          No documents are indexed for this event yet. The index is refreshed during race weekends; you can always browse the originals on the FIA website.
        </p>
      )}
      {ev && (
        <div className="space-y-3">
          {groupDocs(ev.docs).map((g) => (
            <div key={g.type}>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{g.label} <span className="num">({g.docs.length})</span></h3>
              <ul className="divide-y divide-line">{g.docs.map((d) => <DocRow key={d.url} doc={d} />)}</ul>
            </div>
          ))}
          <p className="text-xs text-muted">Documents are linked to fia.com, not copied. Penalty details are read automatically from the PDF text: always check the original.</p>
        </div>
      )}
    </Panel>
  );
}
