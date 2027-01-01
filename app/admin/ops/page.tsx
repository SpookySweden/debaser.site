import type { Metadata, Viewport } from 'next';
import OpsDesk from '../../components/OpsDesk';
import SiteWindow from '../../components/SiteWindow';

/**
 * A phone shows this page at its own width, not the desktop zoomed out (the site's rule, `app/layout.tsx`): it is read on
 * a phone by someone with poor eyesight, and LIVE (LiveView) is laid out for that. A computer is not affected.
 */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'DEBASER.SITE - Ops',
  description: "The house's own desk: what is being built right now, and what the free models did. One account only.",
  robots: { index: false, follow: false },
};

/**
 * OPS (SPEC-free-models.md step 7; Luke, 2026-11-30: "Admin page on the site (Recommended)"). The page itself holds
 * nothing: everything on it comes from `/api/admin/ops`, which answers Luke's account alone.
 */
export default function OpsPage() {
  return (
    <SiteWindow title="DEBASER_OS - v1.0 [OPS]">
      <h1 className="sr-only">DEBASER.SITE // OPS</h1>
      <OpsDesk />
    </SiteWindow>
  );
}
