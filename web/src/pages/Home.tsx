import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChartCard } from '../components/ChartCard';
import { chartTheme, EChart } from '../components/EChart';
import { DriverAvatar, Flag, TeamLogo } from '../components/badges';
import { ErrorBox, PageHeader, Panel, Segmented, Spinner, useAsync } from '../components/ui';
import { getCurrent, type Current } from '../data/api';
import { teamColor, teamName, useDims, type Dims } from '../data/dims';
import { ensureContrast, TEAMMATE_STYLES } from '../lib/colors';
import { dateLong, pts } from '../lib/format';

export default function Home() {
  const { data, error, loading } = useAsync(getCurrent, []);
  if (loading) return <Spinner label="Loading the championship…" />;
  if (error || !data) return <ErrorBox error={error} hint="The data update may be running. Try again in a few minutes." />;
  return <Championship cur={data} />;
}

function Championship({ cur }: { cur: Current }) {
  const dims = useDims();
  const [tab, setTab] = useState<'drivers' | 'constructors'>('drivers');
  const done = cur.status === 'complete';

  return (
    <>
      <PageHeader
        title={`${cur.season} championship`}
        subtitle={
          done
            ? `Final standings after round ${cur.rounds_done} of ${cur.rounds_total}.`
            : `After round ${cur.rounds_done} of ${cur.rounds_total}.`
        }
        right={<span className="rounded-full border border-line px-3 py-1 text-xs text-muted">{done ? 'Season complete' : 'Season in progress'}</span>}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {cur.champion && (
          <Panel title="Drivers' champion">
            <div className="flex items-center gap-4">
              <DriverAvatar driverId={cur.champion.driver_id} size={64} color={teamColor(dims, cur.champion.team_id)} />
              <div>
                <div className="flex items-center gap-2 text-lg font-semibold">
                  <Flag iso2={cur.champion.country} />
                  {cur.champion.name}
                </div>
                <div className="mt-1 flex items-center gap-2 text-sm text-muted">
                  <TeamLogo teamId={cur.champion.team_id} size={18} />
                  {teamName(dims, cur.champion.team_id)}
                </div>
                <div className="num mt-1 text-sm">
                  {pts(cur.champion.points)} pts · {cur.champion.wins} wins
                </div>
              </div>
            </div>
          </Panel>
        )}
        {cur.champion_team && (
          <Panel title="Constructors' champion">
            <div className="flex items-center gap-4">
              <TeamLogo teamId={cur.champion_team.team_id} size={64} />
              <div>
                <div className="text-lg font-semibold">{cur.champion_team.name}</div>
                <div className="num mt-1 text-sm">
                  {pts(cur.champion_team.points)} pts · {cur.champion_team.wins} wins
                </div>
              </div>
            </div>
          </Panel>
        )}
        {cur.last_race && <LastRace cur={cur} />}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <Panel
          title="Standings"
          right={
            <Segmented
              value={tab}
              onChange={setTab}
              options={[
                { value: 'drivers', label: 'Drivers' },
                { value: 'constructors', label: 'Constructors' },
              ]}
            />
          }
        >
          {tab === 'drivers' ? <DriversTable cur={cur} dims={dims} /> : <TeamsTable cur={cur} />}
        </Panel>
        <Progression cur={cur} dims={dims} mode={tab} />
      </div>

      <NextRace cur={cur} />
    </>
  );
}

function DriversTable({ cur, dims }: { cur: Current; dims: Dims }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-xs text-muted">
          <tr className="text-left">
            <th className="w-8 py-1.5">#</th>
            <th>Driver</th>
            <th>Team</th>
            <th className="num text-right">Wins</th>
            <th className="num text-right">Gap</th>
            <th className="num text-right">Pts</th>
          </tr>
        </thead>
        <tbody>
          {cur.drivers.map((d) => (
            <tr key={d.driver_id} className="border-t border-line">
              <td className="num py-1.5 text-muted">{d.pos}</td>
              <td>
                <span className="flex items-center gap-2">
                  <span className="h-5 w-1 rounded" style={{ background: teamColor(dims, d.team_id) }} />
                  <Flag iso2={d.country} />
                  <span className="font-medium">{d.name}</span>
                  <span className="text-xs text-muted">{d.code}</span>
                </span>
              </td>
              <td>
                <span className="flex items-center gap-2 text-muted">
                  <TeamLogo teamId={d.team_id} size={18} />
                  {teamName(dims, d.team_id)}
                </span>
              </td>
              <td className="num text-right">{d.wins}</td>
              <td className="num text-right text-muted">{d.gap ? `−${pts(d.gap)}` : '–'}</td>
              <td className="num text-right font-semibold">{pts(d.points)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TeamsTable({ cur }: { cur: Current }) {
  const lead = cur.constructors[0]?.points ?? 0;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-xs text-muted">
          <tr className="text-left">
            <th className="w-8 py-1.5">#</th>
            <th>Team</th>
            <th className="num text-right">Wins</th>
            <th className="num text-right">Gap</th>
            <th className="num text-right">Pts</th>
          </tr>
        </thead>
        <tbody>
          {cur.constructors.map((t) => (
            <tr key={t.team_id} className="border-t border-line">
              <td className="num py-1.5 text-muted">{t.pos}</td>
              <td>
                <span className="flex items-center gap-2">
                  <span className="h-5 w-1 rounded" style={{ background: t.color }} />
                  <TeamLogo teamId={t.team_id} size={20} />
                  <Flag iso2={t.country} />
                  <span className="font-medium">{t.name}</span>
                </span>
              </td>
              <td className="num text-right">{t.wins}</td>
              <td className="num text-right text-muted">{lead - t.points ? `−${pts(lead - t.points)}` : '–'}</td>
              <td className="num text-right font-semibold">{pts(t.points)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Progression({ cur, dims, mode }: { cur: Current; dims: Dims; mode: 'drivers' | 'constructors' }) {
  const [view, setView] = useState<'points' | 'gap'>('points');
  const option = useMemo(() => {
    const th = chartTheme();
    const rounds = cur.progression.rounds.map((r) => `R${r.round}`);
    const prog = mode === 'drivers' ? cur.progression.drivers : cur.progression.constructors;
    const order = mode === 'drivers' ? cur.drivers.map((d) => d.driver_id) : cur.constructors.map((c) => c.team_id);
    const teamOf = (id: string) => (mode === 'drivers' ? cur.drivers.find((d) => d.driver_id === id)?.team_id ?? null : id);
    const leaderAt = rounds.map((_, i) => Math.max(...order.map((id) => prog[id]?.[i] ?? 0)));
    const seenInTeam: Record<string, number> = {};
    const label = (id: string) => (mode === 'drivers' ? dims.drivers[id]?.c ?? id : dims.teams[id]?.n ?? id);
    const series = order.slice(0, 12).map((id, idx) => {
      const tid = teamOf(id);
      const k = (seenInTeam[tid ?? ''] = (seenInTeam[tid ?? ''] ?? -1) + 1);
      const st = TEAMMATE_STYLES[k % TEAMMATE_STYLES.length];
      const color = ensureContrast(teamColor(dims, tid), th.panel);
      const values = (prog[id] ?? []).map((v, i) => (view === 'gap' ? v - leaderAt[i] : v));
      return {
        name: label(id), type: 'line', data: values, showSymbol: false, symbol: st.symbol, symbolSize: 6,
        lineStyle: { color, width: idx < 3 ? 2.6 : 1.8, type: st.type }, itemStyle: { color },
        emphasis: { focus: 'series' },
      };
    });
    return {
      animation: false, backgroundColor: 'transparent', textStyle: { color: th.fg },
      grid: { left: 48, right: 16, top: 40, bottom: 28 },
      tooltip: { trigger: 'axis', backgroundColor: th.panel, borderColor: th.grid, textStyle: { color: th.fg, fontSize: 12 }, order: 'valueDesc' },
      legend: {
        top: 0, textStyle: { color: th.muted, fontSize: 11 }, type: 'scroll',
        selected: Object.fromEntries(series.map((s, i) => [s.name, i < 6])),
      },
      xAxis: { type: 'category', data: rounds, axisLine: { lineStyle: { color: th.grid } }, axisLabel: { color: th.muted } },
      yAxis: { type: 'value', axisLabel: { color: th.muted }, splitLine: { lineStyle: { color: th.grid, opacity: 0.5 } } },
      series,
    };
  }, [cur, dims, mode, view]);

  return (
    <ChartCard
      id="points_progression"
      title={`Points progression – ${mode}`}
      controls={
        <Segmented value={view} onChange={setView} options={[{ value: 'points', label: 'Points' }, { value: 'gap', label: 'Gap to leader' }]} />
      }
    >
      <EChart option={option} height={430} />
    </ChartCard>
  );
}

function LastRace({ cur }: { cur: Current }) {
  const dims = useDims();
  const r = cur.last_race!;
  return (
    <Panel title="Last race" right={<Link className="text-xs text-accent hover:underline" to={`/races/${cur.season}/${r.round}`}>Open race hub →</Link>}>
      <div className="flex items-center gap-2 text-sm">
        <Flag iso2={r.country} />
        <span className="font-semibold">{r.name} Grand Prix</span>
        <span className="text-muted">· {dateLong(r.date)}</span>
      </div>
      <div className="mt-3 space-y-1.5">
        {r.podium?.map((p) => (
          <div key={p.driver_id} className="flex items-center gap-2 text-sm">
            <span className="num w-4 text-muted">{p.pos}</span>
            <span className="h-4 w-1 rounded" style={{ background: teamColor(dims, p.team_id) }} />
            <span className="font-medium">{p.name}</span>
            <TeamLogo teamId={p.team_id} size={16} />
            <span className="num ml-auto text-muted">{p.time}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {r.pole && <span>Pole: <b className="text-fg">{r.pole.code}</b> {r.pole.time}</span>}
        {r.fastest_lap && <span>Fastest lap: <b className="text-fg">{r.fastest_lap.code}</b> {r.fastest_lap.time} (lap {r.fastest_lap.lap})</span>}
      </div>
    </Panel>
  );
}

function NextRace({ cur }: { cur: Current }) {
  const n = cur.next_race;
  return (
    <Panel title={n ? 'Next race' : 'Off-season'} className="mt-4">
      {n ? (
        <div className="text-sm">
          <Flag iso2={n.country} /> <b>{n.name} Grand Prix</b> · {dateLong(n.date)}
        </div>
      ) : (
        <p className="text-sm text-muted">
          The {cur.season} season has finished. The {cur.season + 1} calendar will appear here as soon as it is published in the data source.
          Explore the season in <Link className="text-accent hover:underline" to="/analysis">Analysis</Link> or the all-time numbers in{' '}
          <Link className="text-accent hover:underline" to="/history">History</Link>.
        </p>
      )}
    </Panel>
  );
}
