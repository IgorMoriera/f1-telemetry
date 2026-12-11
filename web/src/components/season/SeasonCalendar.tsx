// The whole season: one card per weekend with its layout, days and sprint flag. A card opens the session list,
// the circuit facts and the last winner right below its row.
import { Fragment, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { CalendarEvent, CalendarSeason } from '../../data/api';
import { useDims } from '../../data/dims';
import { circuitType } from '../../lib/format';
import { atTrack, dateRange, ics, nextEvent, racing } from '../../lib/season';
import { Flag, TeamMark } from '../badges';
import { Panel, riseAt, Segmented, useSeen } from '../ui';
import { SprintBadge, TrackThumb } from './parts';
import { useNow } from './useNow';

export function SeasonCalendar({ season, resultsRounds }: { season: CalendarSeason; resultsRounds: number }) {
  const now = useNow(60_000);
  const [open, setOpen] = useState<string | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const seen = useSeen(list);
  const events = season.events;
  const next = nextEvent(season, now);
  const sprints = racing(season).filter((e) => e.sprint).length;

  const download = () => {
    const url = URL.createObjectURL(new Blob([ics(season, events, Date.now())], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `f1-${season.season}-calendar.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Panel
      title={`${season.season} calendar`}
      className="mt-4"
      right={
        <button type="button" onClick={download} className="rounded-md border border-line px-2.5 py-1 text-xs font-medium text-muted hover:text-fg pointer-coarse:py-2.5">
          Add to my calendar (.ics)
        </button>
      }
    >
      <p className="text-sm text-muted">
        {racing(season).length} Grands Prix · {sprints} sprint weekends
        {season.testing.map((t) => (
          <Fragment key={t.start}> · testing {dateRange(t.start, t.end)}{t.circuit ? `, ${t.circuit}` : ''}</Fragment>
        ))}
        {!season.times_confirmed && '. The days are official; session times are not published yet and will appear here on their own.'}
      </p>
      <ol ref={list} className="mt-3 grid grid-flow-row-dense grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-6">
        {events.map((e, i) => {
          const key = `${e.start}-${e.name}`;
          const past = Date.parse(e.end) <= now;
          const isNext = e === next;
          const isOpen = open === key;
          return (
            <Fragment key={key}>
              <li style={riseAt(i)} className={`min-w-0 ${seen ? 'rise' : 'opacity-0'}`}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : key)}
                  className={`flex h-full w-full flex-col rounded-lg border p-2.5 text-left hover:bg-panel2 ${isOpen || isNext ? 'border-accent' : 'border-line'} ${isOpen ? 'bg-panel2' : isNext ? 'bg-accent/15 ring-2 ring-accent' : ''} ${past || e.cancelled ? 'opacity-60' : ''}`}
                >
                  <span className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="num text-muted">{e.round ? `R${e.round}` : '—'}</span>
                    <Flag iso2={e.country} />
                    {e.sprint && <SprintBadge />}
                  </span>
                  <span className={`mt-1 break-words text-sm font-semibold leading-tight ${e.cancelled ? 'line-through' : ''}`}>
                    {e.name.replace(/ Grand Prix$/, '')}
                  </span>
                  <span className="num text-xs text-muted">{dateRange(e.start, e.end, e.utc_offset_min)}</span>
                  <TrackThumb circuitId={e.circuit_id} className="my-2 h-16 w-full" />
                  <span className="mt-auto flex flex-wrap gap-1 text-[10px] font-semibold uppercase tracking-wide">
                    {isNext && <span className="rounded bg-accent px-1.5 text-white">Next</span>}
                    {e.cancelled && <span className="text-muted">Cancelled</span>}
                    {past && !e.cancelled && <span className="text-muted">Finished</span>}
                    {e.new && <span className="text-good">New circuit</span>}
                    {e.returns && <span className="text-good">Returns</span>}
                  </span>
                </button>
              </li>
              {isOpen && (
                <li className="rise col-span-full min-w-0">
                  <EventDetail season={season} event={e} hasResults={past && !e.cancelled && e.round != null && e.round <= resultsRounds} />
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </Panel>
  );
}

function EventDetail({ season, event, hasResults }: { season: CalendarSeason; event: CalendarEvent; hasResults: boolean }) {
  const dims = useDims();
  const [clock, setClock] = useState<'mine' | 'track'>('mine');
  const circuit = event.circuit_id ? dims.circuits[event.circuit_id] : undefined;
  const won = event.last_winner;

  const day = (iso: string) =>
    (clock === 'mine' && season.times_confirmed ? new Date(iso) : atTrack(iso, event.utc_offset_min)).toLocaleDateString('en-GB', {
      weekday: 'short', day: 'numeric', month: 'short', ...(clock === 'mine' && season.times_confirmed ? {} : { timeZone: 'UTC' }),
    });
  const time = (iso: string) =>
    clock === 'mine'
      ? new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
      : atTrack(iso, event.utc_offset_min).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });

  return (
    <div className="grid grid-cols-1 gap-4 rounded-lg border border-accent bg-panel2 p-4 md:grid-cols-2">
      <div className="min-w-0">
        <h3 className="flex flex-wrap items-center gap-2 font-semibold">
          <Flag iso2={event.country} />
          {event.name}
          {event.sprint && <SprintBadge />}
        </h3>
        <div className="text-sm text-muted">{[...new Set([event.circuit, event.place])].filter(Boolean).join(' · ')}</div>
        {circuit && (
          <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Fact label="Length" value={circuit.len ? `${circuit.len.toFixed(3)} km` : '–'} />
            <Fact label="Turns" value={circuit.turns ?? '–'} />
            <Fact label="Type" value={circuitType(circuit.type)} />
            <Fact label="Grands Prix held" value={circuit.races} />
          </dl>
        )}
        {won && (
          <div className="mt-3 text-sm">
            <span className="text-muted">Last winner here ({won.year}): </span>
            <span className="inline-flex items-center gap-1.5 align-middle font-medium">
              <TeamMark teamId={won.team_id} size={16} />
              {won.name}
            </span>
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-4 text-sm">
          {event.circuit_id && circuit && <Link className="text-accent hover:underline" to={`/circuits/${event.circuit_id}`}>Circuit page →</Link>}
          {hasResults && <Link className="text-accent hover:underline" to={`/races/${season.season}/${event.round}`}>Race hub →</Link>}
        </div>
      </div>
      <div className="min-w-0">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">Weekend</span>
          {season.times_confirmed && (
            <Segmented value={clock} onChange={setClock} options={[{ value: 'mine', label: 'My time' }, { value: 'track', label: 'Track time' }]} />
          )}
        </div>
        <table className="w-full text-sm">
          <tbody>
            {event.sessions.map((s) => (
              <tr key={s.code} className="border-t border-line">
                <td className="whitespace-nowrap py-1.5 pr-2 text-muted">{day(s.start)}</td>
                <td className="pr-2 font-medium">{s.name}</td>
                <td className="num whitespace-nowrap text-right">{season.times_confirmed ? time(s.start) : <span className="text-muted">time TBC</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="num font-medium">{value}</dd>
    </div>
  );
}
