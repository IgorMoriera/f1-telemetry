import { useMemo, useState } from 'react';
import { DATA_BASE_URL, HF_DATASET_URL } from '../config';
import { ErrorBox, PageHeader, Panel, Spinner, useAsync } from '../components/ui';
import { fetchJson, getManifest } from '../data/api';
import { ago, bytes } from '../lib/format';

interface Dict { [table: string]: { columns: { name: string; type: string; description: string }[]; rows?: number } }

export default function DataPage() {
  const manifest = useAsync(getManifest, []);
  const dict = useAsync(() => fetchJson<Dict>('dictionary.json').catch(() => ({}) as Dict), []);
  const [open, setOpen] = useState<string | null>(null);

  const groups = useMemo(() => {
    const g: Record<string, { path: string; bytes: number; rows: number | null }[]> = {};
    for (const [path, f] of Object.entries(manifest.data?.files ?? {})) {
      const top = path.split('/')[0];
      (g[top] ??= []).push({ path, ...f });
    }
    return g;
  }, [manifest.data]);

  if (manifest.loading) return <Spinner />;
  if (manifest.error || !manifest.data) return <ErrorBox error={manifest.error} />;
  const m = manifest.data;
  const total = Object.values(m.files).reduce((s, f) => s + f.bytes, 0);

  return (
    <>
      <PageHeader title="Data" subtitle="Everything on this site is computed from these open Parquet files. Download them, query them with DuckDB, pandas or R."
        right={<a className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white" href={HF_DATASET_URL}>Open on Hugging Face ↗</a>} />
      <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-4">
        {[['Files', String(Object.keys(m.files).length)], ['Total size', bytes(total)], ['Schema version', m.schema_version], ['Updated', ago(m.generated_at)]].map(([k, v]) => (
          <Panel key={k}><div className="text-xs text-muted">{k}</div><div className="num mt-1 text-lg font-semibold">{v}</div></Panel>
        ))}
      </div>
      <Panel title="Files by folder">
        {Object.entries(groups).map(([top, files]) => (
          <details key={top} className="border-t border-line py-2 first:border-0" open={top === 'dim' || top === 'history'}>
            <summary className="cursor-pointer text-sm font-medium">
              {top}/ <span className="ml-2 text-xs font-normal text-muted">{files.length} files · {bytes(files.reduce((s, f) => s + f.bytes, 0))}</span>
            </summary>
            <table className="mt-2 w-full text-xs">
              <tbody>
                {files.slice(0, 60).map((f) => {
                  const key = f.path.replace(/\.(parquet|json)$/, '');
                  const info = dict.data?.[key];
                  return (
                    <tr key={f.path} className="border-t border-line/60 align-top">
                      <td className="py-1 pr-3"><a className="text-accent hover:underline" href={`${DATA_BASE_URL}/${f.path}`}>{f.path}</a>
                        {info && <button type="button" className="ml-2 text-muted hover:text-fg" onClick={() => setOpen(open === key ? null : key)}>columns</button>}
                        {open === key && info && (
                          <ul className="mt-1 space-y-0.5 pl-2 text-muted">
                            {info.columns.map((c) => <li key={c.name}><code className="text-fg">{c.name}</code> <span className="opacity-70">{c.type}</span> {c.description}</li>)}
                          </ul>
                        )}
                      </td>
                      <td className="num py-1 text-right text-muted">{f.rows != null ? `${f.rows.toLocaleString()} rows` : ''}</td>
                      <td className="num py-1 pl-3 text-right text-muted">{bytes(f.bytes)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {files.length > 60 && <p className="mt-1 text-xs text-muted">… and {files.length - 60} more files.</p>}
          </details>
        ))}
      </Panel>
      <Panel title="Use it in Python" className="mt-4">
        <pre className="overflow-x-auto rounded-lg bg-bg p-3 text-xs"><code>{`import duckdb
duckdb.sql("""
  SELECT driver, min(lap_ms) / 1000.0 AS best_s
  FROM read_parquet('${DATA_BASE_URL}/sessions/laps/2026.parquet')
  WHERE session_id = '2026-23-Q' AND is_valid
  GROUP BY driver ORDER BY best_s
""").show()`}</code></pre>
      </Panel>
    </>
  );
}
