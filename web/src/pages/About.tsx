import { useState } from 'react';
import { HF_DATASET_URL, REPO_URL } from '../config';
import { ErrorBox, PageHeader, Panel, Spinner, useAsync } from '../components/ui';
import { archiveCredits } from '../data/archivePhotos';
import { useDims } from '../data/dims';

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
  { name: 'Sky Sports', url: 'https://www.skysports.com/f1', what: 'News headlines, linked to the stories', license: '© Sky' },
  { name: 'Autosport', url: 'https://www.autosport.com/f1/', what: 'News headlines, linked to the stories', license: '© Motorsport Network' },
  { name: 'Motorsport.com', url: 'https://www.motorsport.com/f1/', what: 'News headlines, linked to the stories', license: '© Motorsport Network' },
  { name: 'The Race', url: 'https://www.the-race.com/formula-1/', what: 'News headlines, linked to the stories', license: '© The Race' },
  { name: 'PlanetF1', url: 'https://www.planetf1.com/', what: 'News headlines, linked to the stories', license: '© PlanetF1' },
  { name: 'RacingNews365', url: 'https://racingnews365.com/', what: 'News headlines, linked to the stories', license: '© RacingNews365' },
  { name: 'Motorsport.com Brasil', url: 'https://motorsport.uol.com.br/f1/', what: 'News headlines in Portuguese, linked to the stories', license: '© Motorsport Network' },
  { name: 'Boletim do Paddock', url: 'https://boletimdopaddock.com.br/category/formula-1/', what: 'News headlines in Portuguese, linked to the stories', license: '© Boletim do Paddock' },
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
      <ArchiveCredits />
    </>
  );
}

/** Who took the archive portraits of past drivers, and under which licence. Read only when the list is opened. */
function ArchiveCredits() {
  const dims = useDims();
  const [open, setOpen] = useState(false);
  const credits = useAsync(() => (open ? archiveCredits() : Promise.resolve(null)), [open]);
  const rows = (credits.data ?? []).map((c) => ({ ...c, name: dims.drivers[c.driverId]?.n ?? c.driverId })).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Panel title="Archive portraits" className="mt-4">
      <p className="text-sm leading-relaxed text-muted">
        Drivers from before the official photo feed are shown in black and white with a picture from Wikimedia Commons, linked from
        there and not copied. Each one has its own free licence; the author and licence are below and in the tooltip of the photo.
        A driver with no free picture shows the three-letter code instead.
      </p>
      <details className="mt-3 text-sm" onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary className="cursor-pointer text-accent hover:underline">{rows.length ? `Credits for ${rows.length} portraits` : 'Show the credits'}</summary>
        {credits.error ? <ErrorBox error={credits.error} /> : credits.loading ? <Spinner /> : (
          <table className="mt-2 w-full text-xs">
            <tbody>
              {rows.map((r) => (
                <tr key={r.driverId} className="border-t border-line">
                  <td className="py-1.5 pr-3 font-medium">{r.name}</td>
                  <td className="pr-3 text-muted">{r.photo.author || 'Unknown author'}</td>
                  <td className="pr-3 text-muted">{r.photo.licence}</td>
                  <td className="text-right"><a className="text-accent hover:underline" href={r.photo.page} rel="noreferrer">Commons</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </details>
    </Panel>
  );
}
