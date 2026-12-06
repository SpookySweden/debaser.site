import type { Metadata } from 'next';
import AnimateSharePlayer from '../../../components/animate/AnimateSharePlayer';
import SiteWindow from '../../../components/SiteWindow';

/**
 * A SHARE LINK (SPEC-pixel-mode.md "SHARE LINK", push 5 stage D): one drawing, played to whoever has the link. Never listed or indexed:
 * nothing links here, search engines are told to stay out, and the address (which holds the link's secret) is never sent on as a referrer.
 */
export const metadata: Metadata = {
  title: 'DEBASER.SITE - A shared drawing',
  description: 'A drawing shared from ANIMATE.',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: 'no-referrer',
};

export default async function AnimateSharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <SiteWindow title="DEBASER_OS - v1.0 [A SHARED DRAWING]" active="animate" tip="A drawing someone shared with you. It plays here; nothing is saved.">
      <h1 className="sr-only">DEBASER.SITE // A SHARED DRAWING</h1>
      <div className="p-3">
        <AnimateSharePlayer token={token} />
      </div>
    </SiteWindow>
  );
}
