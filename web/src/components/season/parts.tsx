// Small pieces shared by the countdown and the calendar.
import { TrackOutline } from '../../charts/TrackOutline';
import { getTrack } from '../../data/api';
import { useAsync } from '../ui';

export function SprintBadge() {
  return <span className="rounded bg-warn/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-warn">Sprint</span>;
}

/** Circuit outline, or an empty space of the same size for a venue with no lap data yet. */
export function TrackThumb({ circuitId, className = '' }: { circuitId: string | null; className?: string }) {
  const { data } = useAsync(() => (circuitId ? getTrack(circuitId).catch(() => null) : Promise.resolve(null)), [circuitId]);
  return data && data.circuit_id === circuitId ? <TrackOutline track={data} className={className} /> : <div className={className} />;
}
