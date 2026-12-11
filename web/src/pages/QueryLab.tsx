// SQL Lab: run DuckDB SQL in the browser over every published Parquet file.
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DoneMark, ErrorBox, PageHeader, Panel, Spinner, useAsync } from '../components/ui';
import { getManifest } from '../data/api';
import { query } from '../data/duck';
import { ensureViews, VIEWS } from '../data/views';

const SAVED: { name: string; sql: string }[] = [
  { name: 'Wins by driver (all time)', sql: "SELECT d.name, count(*) AS wins\nFROM results r JOIN drivers d USING (driver_id)\nWHERE r.session = 'R' AND r.position = 1\nGROUP BY 1 ORDER BY wins DESC LIMIT 15" },
  { name: 'Pole-to-win rate by decade', sql: "SELECT (year // 10) * 10 AS decade, round(100.0 * avg(CASE WHEN position = 1 THEN 1 ELSE 0 END), 1) AS pole_win_pct, count(*) AS poles\nFROM results WHERE session = 'R' AND grid = 1 GROUP BY 1 ORDER BY 1" },
  { name: 'Fastest laps of the latest season', sql: "SELECT year, round, driver_id, time_ms / 1000.0 AS seconds\nFROM fastest_laps WHERE year = (SELECT max(year) FROM fastest_laps)\nORDER BY round" },
  { name: 'Points per team, latest season', sql: "SELECT t.name, max(points) AS points\nFROM standings_constructors s JOIN teams t USING (team_id)\nWHERE year = (SELECT max(year) FROM standings_constructors) GROUP BY 1 ORDER BY 2 DESC" },
];


export default function QueryLab() {
  const [params, setParams] = useSearchParams();
  const initial = params.get('q') ?? SAVED[0].sql;
  const [sql, setSql] = useState(initial);
  const [result, setResult] = useState<{ rows: Record<string, unknown>[]; ms: number; run: number } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [running, setRunning] = useState(false);
  const ready = useAsync(ensureViews, []);
  const manifest = useAsync(getManifest, []);

  const run = async () => {
    setRunning(true);
    setError(null);
    const t0 = performance.now();
    try {
      const rows = await query(sql);
      setResult({ rows, ms: performance.now() - t0, run: t0 });
      setParams({ q: sql }, { replace: true });
    } catch (e) {
      setError(e);
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    if (ready.data !== undefined || (!ready.loading && !ready.error)) void run();
    // run once when the views are ready
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready.loading]);

  const cols = useMemo(() => (result?.rows[0] ? Object.keys(result.rows[0]) : []), [result]);
  const download = () => {
    if (!result) return;
    const csv = [cols.join(','), ...result.rows.map((r) => cols.map((c) => JSON.stringify(r[c] ?? '')).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'query.csv';
    a.click();
  };

  return (
    <>
      <PageHeader title="SQL Lab" subtitle="Run SQL over the published Parquet files, right in your browser. Nothing is sent to a server except the file reads." />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <Panel title="Query" right={<span className="text-xs text-muted">Ctrl+Enter to run</span>}>
            <textarea value={sql} onChange={(e) => setSql(e.target.value)} spellCheck={false} rows={9}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void run(); } }}
              className="num w-full rounded-lg border border-line bg-bg p-3 font-mono text-[13px]" aria-label="SQL query" />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => void run()} disabled={running || ready.loading} className="rounded-md bg-accent px-4 py-1.5 text-sm font-medium text-white disabled:opacity-50 pointer-coarse:py-2.5">
                {running ? 'Running…' : 'Run'}
              </button>
              <button type="button" onClick={download} disabled={!result} className="rounded-md border border-line px-3 py-1.5 text-sm text-muted hover:text-fg disabled:opacity-40 pointer-coarse:py-2.5">Download CSV</button>
              {result && (
                <span role="status" className="flex items-center gap-1.5 text-xs text-muted">
                  {/* A new key for each run, so the tick draws itself again. */}
                  {!running && !error && <DoneMark key={result.run} size={18} />}
                  {result.rows.length.toLocaleString()} rows · {result.ms.toFixed(0)} ms
                </span>
              )}
            </div>
          </Panel>
          {ready.loading && <Spinner label="Starting the SQL engine (first time only)…" />}
          {ready.error ? <ErrorBox error={ready.error} /> : null}
          {error ? <ErrorBox error={error} /> : null}
          {result && (
            <Panel title="Result">
              <div className="max-h-[480px] overflow-auto">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-panel text-left text-muted"><tr>{cols.map((c) => <th key={c} className="px-2 py-1.5 font-medium">{c}</th>)}</tr></thead>
                  <tbody>
                    {result.rows.slice(0, 500).map((r, i) => (
                      <tr key={i} className="border-t border-line">
                        {cols.map((c) => <td key={c} className="num px-2 py-1">{String(r[c] ?? '')}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {result.rows.length > 500 && <p className="mt-2 text-xs text-muted">Showing the first 500 rows. Download the CSV for all of them.</p>}
            </Panel>
          )}
        </div>
        <div className="space-y-4">
          <Panel title="Saved queries">
            <ul className="space-y-1.5">
              {SAVED.map((s) => (
                <li key={s.name}><button type="button" className="text-left text-sm text-accent hover:underline" onClick={() => setSql(s.sql)}>{s.name}</button></li>
              ))}
            </ul>
          </Panel>
          <Panel title="Tables">
            <ul className="space-y-0.5 text-xs text-muted">
              {Object.keys(VIEWS).map((v) => <li key={v}><code className="text-fg">{v}</code></li>)}
            </ul>
            <p className="mt-3 text-xs text-muted">
              Session tables (laps, stints, pit, weather, telemetry) are separate files per year or session: read them with{' '}
              <code className="break-all text-fg">read_parquet('https://…/sessions/laps/2026.parquet')</code>. See the Data page for every file.
              {manifest.data && ` Dataset schema ${manifest.data.schema_version}.`}
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}
