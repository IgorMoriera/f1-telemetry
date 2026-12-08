// FIA documents archive: every document of a season grouped by race weekend, with a penalty tracker.
// Documents are linked to fia.com (never re-hosted).
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChartCard } from '../components/ChartCard';
import { EChart } from '../components/EChart';
import { baseOption, categoryAxis, useOption, valueAxis } from '../components/chartHelpers';
import { DOC_TYPES, DocRow, FIA_HOME, groupDocs, PENALTY_LABEL } from '../components/FiaDocs';
import { Check, Empty, ErrorBox, PageHeader, Panel, Select, Spinner, useAsync } from '../components/ui';
import { getFia, getManifest, type FiaDoc, type FiaYear } from '../data/api';
import { useDims } from '../data/dims';
import { driverIdByCode } from '../lib/drivers';
import { dateLong } from '../lib/format';

/** "2 time penalties", "5 reprimands". */
const plural = (word: string, n: number) => (n === 1 ? word : word.endsWith('y') ? `${word.slice(0, -1)}ies` : `${word}s`);

export default function Fia() {
  const dims = useDims();
  const [params, setParams] = useSearchParams();
  const manifest = useAsync(getManifest, []);
  const years = useMemo(
    () => Object.keys(manifest.data?.files ?? {}).map((k) => /^fia\/(\d{4})\.json$/.exec(k)?.[1]).filter((y): y is string => !!y).map(Number).sort((a, b) => b - a),
    [manifest.data],
  );
  const latest = years[0] ?? dims.years[dims.years.length - 1];
  const year = Number(params.get('y') ?? latest);
  const [q, setQ] = useState('');
  const [onlyPenalties, setOnlyPenalties] = useState(false);
  const [types, setTypes] = useState<Set<string>>(new Set());

  const { data, error, loading } = useAsync(() => (manifest.loading || !years.length ? Promise.resolve(null) : getFia(year)), [year, manifest.loading, years.length]);

  return (
    <>
      <PageHeader
        title="FIA documents"
        subtitle="Stewards' decisions, classifications and technical documents of every race weekend, linked to the official PDFs on fia.com. Penalties are read automatically from the decision text: always check the original."
        right={
          years.length > 0 ? (
            <Select label="Season" value={year} onChange={(v) => setParams({ y: String(v) })} options={years.map((y) => ({ value: y, label: String(y) }))} />
          ) : undefined
        }
      />
      {(manifest.loading || loading) && <Spinner />}
      {error ? <ErrorBox error={error} /> : null}
      {!manifest.loading && !years.length && (
        <Empty>
          The documents index has not been published yet. It is refreshed during race weekends. Meanwhile you can browse the originals on{' '}
          <a className="text-accent hover:underline" href={FIA_HOME} target="_blank" rel="noopener noreferrer">fia.com</a>.
        </Empty>
      )}
      {data && (
        <div className="space-y-4">
          <Summary data={data} />
          <div className="flex flex-wrap items-center gap-3">
            <input
              value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search titles (e.g. Car 44, track limits)" aria-label="Search documents"
              className="w-72 rounded-md border border-line bg-panel2 px-3 py-1.5 text-sm"
            />
            <Check checked={onlyPenalties} onChange={setOnlyPenalties}>Only documents with a penalty</Check>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Document types">
              {Object.entries(DOC_TYPES).map(([k, v]) => (
                <button
                  key={k} type="button" aria-pressed={types.has(k)}
                  onClick={() => setTypes((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; })}
                  className={`rounded-full border px-2.5 py-0.5 text-xs ${types.has(k) ? 'border-accent bg-accent text-white' : 'border-line text-muted hover:text-fg'}`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
          <Events data={data} q={q} onlyPenalties={onlyPenalties} types={types} />
        </div>
      )}
    </>
  );
}

const allDocs = (d: FiaYear): (FiaDoc & { event: string; round: number | null })[] =>
  d.events.flatMap((e) => e.docs.map((x) => ({ ...x, event: e.event, round: e.round })));

function Summary({ data }: { data: FiaYear }) {
  const dims = useDims();
  const docs = useMemo(() => allDocs(data), [data]);
  const pens = docs.filter((d) => d.penalty);
  const byDriver = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of pens) {
      const key = d.penalty?.driver ?? (d.penalty?.car ? `Car ${d.penalty.car}` : 'Unknown');
      m.set(key, (m.get(key) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
  }, [pens]);
  const byKind = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of pens) m.set(d.penalty?.kind ?? 'other', (m.get(d.penalty?.kind ?? 'other') ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [pens]);
  const option = useOption(byDriver, (rows, th) => ({
    ...baseOption(th),
    grid: { left: 70, right: 30, top: 8, bottom: 24 },
    xAxis: valueAxis(th, { minInterval: 1 }),
    yAxis: categoryAxis(th, rows.map(([k]) => dims.drivers[driverIdByCode(dims, k) ?? '']?.n ?? k), { inverse: true, axisLabel: { color: th.fg, fontSize: 11 } }),
    series: [{ type: 'bar', data: rows.map(([, n]) => n), itemStyle: { color: '#f5a524' }, label: { show: true, position: 'right', color: th.fg } }],
  }));
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <Panel title="Season at a glance">
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-muted">Race weekends</dt><dd className="num text-xl font-semibold">{data.events.filter((e) => e.round != null).length}</dd></div>
          <div><dt className="text-muted">Documents</dt><dd className="num text-xl font-semibold">{docs.length}</dd></div>
          <div><dt className="text-muted">Penalties read</dt><dd className="num text-xl font-semibold">{pens.length}</dd></div>
          <div><dt className="text-muted">No further action</dt><dd className="num text-xl font-semibold">{docs.filter((d) => d.outcome === 'no_further_action').length}</dd></div>
        </dl>
        {byKind.length > 0 && (
          <p className="mt-3 text-sm text-muted">
            {byKind.map(([k, n]) => `${n} ${plural(PENALTY_LABEL[k] ?? k, n)}`).join(' · ')}
          </p>
        )}
        <p className="mt-3 text-xs text-muted">Index updated {dateLong(data.generated_at)}. Penalties are extracted from decisions the pipeline has already read: a weekend still being processed can show fewer.</p>
      </Panel>
      {option ? (
        <ChartCard id="fia_penalties">
          <EChart option={option} height={Math.max(180, byDriver.length * 24 + 40)} />
        </ChartCard>
      ) : (
        <Panel title="Penalties by driver"><Empty>No penalties have been read for this season yet.</Empty></Panel>
      )}
    </div>
  );
}

function Events({ data, q, onlyPenalties, types }: { data: FiaYear; q: string; onlyPenalties: boolean; types: Set<string> }) {
  const needle = q.trim().toLowerCase();
  const events = data.events
    .map((e) => ({
      ...e,
      docs: e.docs.filter((d) => (!needle || d.title.toLowerCase().includes(needle)) && (!onlyPenalties || d.penalty) && (types.size === 0 || types.has(d.type in DOC_TYPES ? d.type : 'other'))),
    }))
    .filter((e) => e.docs.length > 0);
  if (events.length === 0) return <Empty>No document matches the filters.</Empty>;
  return (
    <div className="space-y-2">
      {events.map((e, i) => (
        <details key={e.event} className="rounded-xl border border-line bg-panel" open={i === 0 || !!needle || onlyPenalties}>
          <summary className="flex cursor-pointer flex-wrap items-center gap-x-3 px-4 py-2.5 text-sm font-semibold">
            {e.event}
            <span className="num text-xs font-normal text-muted">{e.docs.length} documents{e.docs.some((d) => d.penalty) ? ` · ${e.docs.filter((d) => d.penalty).length} with a penalty` : ''}</span>
            {e.round != null && <Link className="ml-auto text-xs font-normal text-accent hover:underline" to={`/races/${data.year}/${e.round}`} onClick={(ev) => ev.stopPropagation()}>Open race hub →</Link>}
          </summary>
          <div className="space-y-3 border-t border-line px-4 py-3">
            {groupDocs(e.docs).map((g) => (
              <div key={g.type}>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{g.label} <span className="num">({g.docs.length})</span></h3>
                <ul className="divide-y divide-line">{g.docs.map((d) => <DocRow key={d.url} doc={d} />)}</ul>
              </div>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}
