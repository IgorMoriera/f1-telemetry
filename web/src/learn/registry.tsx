// Maps the animation ids used in article content to lazily loaded components, so a page only
// downloads the explainers it actually shows.
import { lazy, Suspense, type ComponentType } from 'react';
import { Spinner } from '../components/ui';
import type { AnimId } from '../content/learn/types';

type AnimProps = { caption?: string };

const COMPONENTS: Record<AnimId, ComponentType<AnimProps>> = {
  'race-distance': lazy(() => import('./anim/RaceDistance')),
  points: lazy(() => import('./anim/Points')),
  flags: lazy(() => import('./anim/Flags')),
  weekend: lazy(() => import('./anim/Weekend')),
  stewards: lazy(() => import('./anim/Stewards')),
  'after-race': lazy(() => import('./anim/AfterRace')),
};

export function Anim({ id, caption }: { id: AnimId; caption: string }) {
  const Component = COMPONENTS[id];
  return (
    <Suspense fallback={<Spinner label="Loading the interactive explainer…" />}>
      <Component caption={caption} />
    </Suspense>
  );
}
