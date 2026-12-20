import type { Metadata } from 'next';
import CurateDesk from '../../components/CurateDesk';
import SiteWindow from '../../components/SiteWindow';

export const metadata: Metadata = {
  title: 'DEBASER.SITE - Curate',
  description: "The house's own desk for MEDIA's feed. One account only.",
  robots: { index: false, follow: false },
};

/** CURATE (Luke, 2026-12-20): 50 results of MEDIA's feed at a time, each marked GOOD, INVESTIGATE or HIDE. The marks come from `/api/admin/curate`, which answers Luke's account alone. */
export default function CuratePage() {
  return (
    <SiteWindow title="DEBASER_OS - v1.0 [CURATE]">
      <h1 className="sr-only">DEBASER.SITE // CURATE THE MEDIA FEED</h1>
      <CurateDesk />
    </SiteWindow>
  );
}
