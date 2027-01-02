import type { Metadata } from 'next';
import NoSuchPage from './components/NoSuchPage';
import SiteWindow from './components/SiteWindow';

export const metadata: Metadata = {
  title: 'DEBASER.SITE - Nothing here',
  description: 'Nothing stands at this address on debaser.site.',
};

/**
 * A wrong or an old address (2027-01-02, the site walk: it showed the sky and no window at all). The answer stays 404. Also what a page
 * that calls `notFound()` shows.
 */
export default function NotFound() {
  return (
    <SiteWindow title="DEBASER_OS - v1.0 [NOTHING HERE]" tip="Nothing stands at this address.">
      <h1 className="sr-only">DEBASER.SITE // NOTHING HERE</h1>
      <NoSuchPage />
    </SiteWindow>
  );
}
