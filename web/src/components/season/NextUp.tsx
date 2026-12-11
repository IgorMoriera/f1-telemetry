// The next race weekend with a ticking countdown.
import type { CalendarSeason } from '../../data/api';
import { atTrack, countdown, dateRange, nextEvent, nextSession, racing, seasonStart } from '../../lib/season';
import { Flag } from '../badges';
import { SprintBadge, TrackThumb } from './parts';
import { useNow } from './useNow';

export function NextUp({ season, onShowCalendar }: { season: CalendarSeason; onShowCalendar: () => void }) {
  const now = useNow(1000);
  const event = nextEvent(season, now);
  const session = event && nextSession(event, now);
  if (!event || !session) return null;

  const start = Date.parse(session.start);
  const live = season.times_confirmed && start <= now;
  // Without official times the hours would be made up: once the weekend has begun, say so instead of counting.
  const weekendOn = !season.times_confirmed && Date.parse(event.start) <= now;
  const opener = seasonStart(season) > now;
  const left = countdown(start - now);
  const when = season.times_confirmed
    ? new Date(session.start).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : atTrack(session.start, event.utc_offset_min).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

  return (
    <section
      className="mb-4 min-w-0 rounded-xl border border-accent/70 border-l-4 border-l-accent bg-panel bg-linear-to-r from-accent/25 via-accent/5 to-transparent p-4 shadow-[0_0_32px_-14px_var(--accent)] sm:p-5"
      aria-label="Next race weekend"
    >
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase tracking-wider text-accent">
            {opener ? `The ${season.season} season starts in` : `Next up · round ${event.round} of ${racing(season).length}`}
          </div>
          <h2 className="mt-1 flex flex-wrap items-center gap-2 text-xl font-semibold sm:text-2xl">
            <Flag iso2={event.country} />
            {event.name}
            {event.sprint && <SprintBadge />}
          </h2>
          <div className="mt-0.5 text-sm text-muted">
            {event.circuit ?? event.place} · {dateRange(event.start, event.end, event.utc_offset_min)} {season.season}
          </div>
        </div>

        <div className="min-w-0">
          {live || weekendOn ? (
            <div className="flex items-center gap-2 text-lg font-semibold">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-accent" />
              {live ? `${session.name} is on now` : 'Race weekend under way'}
            </div>
          ) : (
            <div className="flex gap-2" role="timer" aria-label={`${left.days} days, ${left.hours} hours and ${left.minutes} minutes`}>
              {([['days', left.days], ['hrs', left.hours], ['min', left.minutes], ['sec', left.seconds]] as const).map(([label, value]) => (
                <div key={label} className="w-14 rounded-lg border border-line bg-panel2 py-1.5 text-center sm:w-16">
                  <div className="num text-2xl font-semibold sm:text-3xl">{String(value).padStart(2, '0')}</div>
                  <div className="text-[10px] uppercase tracking-wide text-muted">{label}</div>
                </div>
              ))}
            </div>
          )}
          <div className="mt-1.5 text-xs text-muted">
            {live ? 'Started' : weekendOn ? `Next: ${session.name}` : `Until ${session.name}`} · {when}
            {season.times_confirmed ? ' (your time)' : ' · start time not published yet'}
          </div>
        </div>

        <div className="ml-auto flex items-center gap-4">
          <TrackThumb circuitId={event.circuit_id} className="h-24 w-36" />
          <button type="button" onClick={onShowCalendar} className="whitespace-nowrap rounded-md border border-line px-3 py-1.5 text-xs font-medium text-muted hover:text-fg pointer-coarse:py-2.5">
            Full calendar ↓
          </button>
        </div>
      </div>
    </section>
  );
}
