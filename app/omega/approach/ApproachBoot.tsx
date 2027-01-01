'use client';

import Approach from '../../components/omega/Approach';

/** Starts THE APPROACH's two threads. Here and not in the component, so that a check can render that in plain node (`import.meta` can't be read there). */
const threads = () => ({
  draw: new Worker(new URL('../../lib/backdrops/cyclical/cloth.worker.ts', import.meta.url)),
  post: new Worker(new URL('../../lib/backdrops/cyclical/cloth-post.worker.ts', import.meta.url)),
});

export default function ApproachBoot() {
  return <Approach threads={threads} />;
}
