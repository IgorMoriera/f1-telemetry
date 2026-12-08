import { HF_DATASET_URL, REPO_URL } from '../config';
import { PageHeader, Panel } from '../components/ui';

const CREDITS: { name: string; url: string; what: string; license: string }[] = [
  { name: 'OpenF1', url: 'https://openf1.org', what: 'Laps, stints, pit stops, weather, race control and car telemetry (2023 onwards)', license: 'Free historical API, unofficial' },
  { name: 'TracingInsights', url: 'https://github.com/TracingInsights', what: 'Laps, stints, pit stops, weather, race control and car telemetry for 2018-2022 (FastF1-processed files)', license: 'MIT (2019-2022), Apache-2.0 (2018)' },
  { name: 'f1db', url: 'https://github.com/f1db/f1db', what: 'Results, standings, drivers, teams, circuits and the calendar since 1950', license: 'CC BY 4.0' },
  { name: 'MultiViewer circuit API', url: 'https://multiviewer.app', what: 'Corner numbers and positions, pit-lane time loss', license: 'Unofficial API' },
  { name: 'flag-icons', url: 'https://github.com/lipis/flag-icons', what: 'Country flags', license: 'MIT' },
  { name: 'Apache ECharts', url: 'https://echarts.apache.org', what: 'Charts', license: 'Apache-2.0' },
  { name: 'DuckDB-WASM', url: 'https://duckdb.org/docs/api/wasm/overview', what: 'SQL engine that runs in your browser', license: 'MIT' },
  { name: 'FIA', url: 'https://www.fia.com/documents/championships/fia-formula-one-world-championship-14', what: 'Official decisions and regulations are linked, never re-hosted; news headlines', license: '© FIA' },
  { name: 'BBC Sport', url: 'https://www.bbc.co.uk/sport/formula1', what: 'News headlines and summaries, linked to the stories', license: '© BBC' },
];

export default function About() {
  return (
    <>
      <PageHeader title="About" subtitle="An open, non-commercial project that turns public Formula 1 data into engineering-style analysis." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="What this is">
          <p className="text-sm leading-relaxed text-muted">
            Every chart is computed from open Parquet files in a public dataset. Your browser reads only the columns it needs, runs the
            SQL itself and draws the result, so there is no server and nothing to log in to. The whole pipeline (code, schedule and
            methods) is open source, and each chart explains how to read it, how to use it and how it was calculated.
          </p>
          <p className="mt-3 text-sm">
            <a className="text-accent hover:underline" href={REPO_URL}>Source code on GitHub</a> ·{' '}
            <a className="text-accent hover:underline" href={HF_DATASET_URL}>Dataset on Hugging Face</a>
          </p>
        </Panel>
        <Panel title="Legal notice">
          <p className="text-sm leading-relaxed text-muted">
            Unofficial project. It is not affiliated with, endorsed by or connected to Formula 1, the FIA, or any team or driver. F1,
            FORMULA ONE, FORMULA 1 and related marks are trademarks of Formula One Licensing B.V. Team names and logos belong to their
            owners and are shown for identification only; they will be removed on request. The site is non-commercial: no ads and no
            payments.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Analyses are descriptive and have measurement error; they are not official results. FIA documents are linked to the
            original PDFs on fia.com.
          </p>
        </Panel>
      </div>
      <Panel title="Data sources and credits" className="mt-4">
        <table className="w-full text-sm">
          <tbody>
            {CREDITS.map((c) => (
              <tr key={c.name} className="border-t border-line first:border-0">
                <td className="py-2 pr-4 font-medium"><a className="text-accent hover:underline" href={c.url}>{c.name}</a></td>
                <td className="pr-4 text-muted">{c.what}</td>
                <td className="text-right text-xs text-muted">{c.license}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-muted">
          The f1db data is used under CC BY 4.0 (© the f1db contributors). Changes: converted to Parquet and reshaped into the tables
          described on the Data page.
        </p>
      </Panel>
    </>
  );
}
