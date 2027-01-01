import type { Metadata } from 'next';
import AnimateBoot from './AnimateBoot';
import SiteWindow from '../components/SiteWindow';
import AnimateFullKey from '../components/animate/AnimateFullKey';

export const metadata: Metadata = {
  title: 'DEBASER.SITE - Animate',
  description: 'A frame-by-frame animator for hand-drawn work. Your work stays in your browser and in files you save; signed in, it is kept on the server too.',
};

/**
 * ANIMATE (SPEC-animator.md): Luke's frame-by-frame animator. The studio runs entirely in the browser, so the page server-renders only its
 * frame. It needs no account; for someone signed in, the work is kept on the server as well (`server-keeper.ts`).
 */
export default function AnimatePage() {
  return (
    <SiteWindow title="DEBASER_OS - v1.0 [ANIMATE]" active="animate" tip="Draw frame by frame. Your work stays in this browser; signed in, on the server too." snug screenKey={<AnimateFullKey />}>
      <h1 className="sr-only">DEBASER.SITE // ANIMATE</h1>
      <AnimateBoot />
    </SiteWindow>
  );
}
