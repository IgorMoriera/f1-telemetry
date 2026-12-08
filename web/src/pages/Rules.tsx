// Rules Hub: every published edition of the FIA Formula 1 regulations, listed by season and linked to the official PDF.
// The documents are never re-hosted: the page only holds titles, dates and links to fia.com.
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChartCard } from '../components/ChartCard';
import { EChart } from '../components/EChart';
import { baseOption, categoryAxis, useOption, valueAxis } from '../components/chartHelpers';
import { Empty, PageHeader, Panel, Select, Spinner, useAsync } from '../components/ui';
import { getRegs, type RegKind, type RegsIndex } from '../data/api';
import { useDims } from '../data/dims';
import { dateLong } from '../lib/format';
import { groupDocs, groupTitle, KIND_BLURB, KIND_LABEL, perYear, seasonsOf } from '../lib/regs';

const FIA_REGS = 'https://www.fia.com/regulation/category/110';
/** Value of the season selector for the documents that name no season. */
const NO_SEASON = 'any';

const KIND_COLOR: Record<RegKind, string> = {
  general: '#8b9bb4',
  sporting: '#4fa3ff',
  technical: '#f5a524',
  financial_teams: '#3ecf8e',
  financial_pu: '#b58cff',
  operational: '#ff7a90',
  other: '#6b7280',
};

export default function Rules() {
  const dims = useDims();
  const [params, setParams] = useSearchParams();
  const { data, error, loading } = useAsync(getRegs, []);
  const seasons = useMemo(() => (data ? seasonsOf(data.editions) : []), [data]);
  const hasUndated = !!data?.editions.some((e) => e.season == null);
  const current = dims.years[dims.years.length - 1];
  const selected = params.get('s') ?? (seasons.includes(current) ? String(current) : String(seasons[0] ?? NO_SEASON));
  const options = [
    ...seasons.map((s) => ({ value: String(s), label: String(s) })),
    ...(hasUndated ? [{ value: NO_SEASON, label: 'No season (financial)' }] : []),
  ];

  return (
    <>
      <PageHeader
        title="Rules Hub"
        subtitle="Every edition of the Formula 1 regulations the FIA has published, newest first, with a link to the official PDF. The documents stay on fia.com: read the original before relying on any summary."
        right={options.length > 0 ? <Select label="Season" value={selected} onChange={(v) => setParams({ s: String(v) })} options={options} /> : undefined}
      />
      <Link to="/rules/car" className="mb-4 block rounded-xl border border-line bg-panel px-4 py-3 text-sm hover:bg-panel2">
        <span className="font-semibold text-accent">Car evolution →</span>{' '}
        <span className="text-muted">What the rules changed on the car from 2020 on, shown on a technical drawing.</span>
      </Link>
      {loading && <Spinner />}
      {error ? (
        <Empty>
          The index of regulations could not be loaded. It is refreshed once a day. Meanwhile you can browse the originals on{' '}
          <a className="text-accent hover:underline" href={FIA_REGS} target="_blank" rel="noopener noreferrer">fia.com</a>.
        </Empty>
      ) : null}
      {data && (
        <div className="space-y-4">
          <Overview data={data} />
          <Season data={data} season={selected === NO_SEASON ? null : Number(selected)} />
        </div>
      )}
    </>
  );
}

function Overview({ data }: { data: RegsIndex }) {
  const stats = useMemo(() => {
    const dates = data.editions.map((e) => e.published).filter((d): d is string => !!d).sort();
    return { total: data.editions.length, seasons: seasonsOf(data.editions), newest: dates[dates.length - 1] ?? null };
  }, [data]);
  const years = useMemo(() => perYear(data.editions), [data]);
  const option = useOption(years.years.length ? [years] : undefined, ([y], th) => ({
    ...baseOption(th),
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { top: 0, textStyle: { color: th.fg } },
    grid: { left: 40, right: 16, top: 34, bottom: 28 },
    xAxis: categoryAxis(th, y.years.map(String)),
    yAxis: valueAxis(th, { minInterval: 1 }),
    series: y.kinds.map((k) => ({
      name: KIND_LABEL[k], type: 'bar', stack: 'n', data: y.counts[k], itemStyle: { color: KIND_COLOR[k] },
    })),
  }));
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <Panel title="At a glance">
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-muted">Editions listed</dt><dd className="num text-xl font-semibold">{stats.total}</dd></div>
          <div>
            <dt className="text-muted">Seasons</dt>
            <dd className="num text-xl font-semibold">{stats.seasons.length ? `${stats.seasons[stats.seasons.length - 1]}–${stats.seasons[0]}` : '–'}</dd>
          </div>
          <div className="col-span-2"><dt className="text-muted">Newest edition published</dt><dd className="num text-xl font-semibold">{stats.newest ? dateLong(stats.newest) : '–'}</dd></div>
        </dl>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-accent">How to read this page</summary>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-muted">
            <li>Each season has one document per subject. From the 2026 rules they are called Sections A to F; before that there were separate sporting, technical and financial regulations.</li>
            <li>The <em>issue</em> number counts the editions of one document. The newest issue is the current text, but an edition can take effect on a different date than it was published: the PDF says so.</li>
            <li>The financial regulations of 2021 and 2022 name no season, so they sit under &ldquo;No season&rdquo;.</li>
            <li>Titles and dates are copied from the FIA page; each link opens the original PDF on fia.com in a new tab.</li>
          </ul>
        </details>
        <p className="mt-3 text-xs text-muted">
          Index updated {dateLong(data.generated_at)} from{' '}
          <a className="text-accent hover:underline" href={FIA_REGS} target="_blank" rel="noopener noreferrer">the FIA regulations page</a>.
        </p>
      </Panel>
      {option ? (
        <ChartCard id="reg_editions"><EChart option={option} height={260} /></ChartCard>
      ) : (
        <Panel title="Regulation editions per year"><Empty>No dated editions in the index yet.</Empty></Panel>
      )}
    </div>
  );
}

function Season({ data, season }: { data: RegsIndex; season: number | null }) {
  const groups = useMemo(() => groupDocs(data.editions, season), [data, season]);
  if (!groups.length) return <Empty>No editions are listed for this selection.</Empty>;
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {groups.map((g) => (
        <Panel key={g.key} title={groupTitle(g)} right={<span className="text-xs text-muted">{g.editions.length} edition{g.editions.length > 1 ? 's' : ''}</span>}>
          <p className="mb-2 text-xs text-muted">{KIND_BLURB[g.kind]}</p>
          <ul className="divide-y divide-line">
            {g.editions.map((e) => (
              <li key={e.url} className="flex items-start gap-2 py-1.5 text-sm">
                <span className="num w-24 shrink-0 text-xs text-muted">{e.published ? dateLong(e.published) : '–'}</span>
                <div className="min-w-0 flex-1">
                  <a href={e.url} target="_blank" rel="noopener noreferrer" className="break-words text-accent hover:underline">{e.title}</a>
                  <span className="sr-only"> (opens the FIA PDF in a new tab)</span>
                </div>
                {e.issue != null && <span className="num shrink-0 text-xs text-muted">Issue {e.issue}</span>}
                {e.latest && <span className="shrink-0 rounded bg-accent/15 px-1.5 py-0.5 text-[10px] font-medium text-accent">Newest</span>}
              </li>
            ))}
          </ul>
        </Panel>
      ))}
    </div>
  );
}
