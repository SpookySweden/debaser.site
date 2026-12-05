import { Suspense } from 'react';
import MediaCatalogue from '../../components/MediaCatalogue';
import PhoneLinks from '../../components/phone/PhoneLinks';
import PhoneScreen from '../../components/phone/PhoneScreen';

export const metadata = { title: 'FILES | DEBASER' };

/**
 * FILES on the phone (step 10c, feature 16): the desktop's own catalogue of every picture, track and video, its place
 * riding the address as on the desktop (`?kind=`, `?cat=`, `?tag=`; a phone asking for /files?kind=audio lands here with
 * it). The catalogue writes its links from the page it is on, so they stay on /m/files; + UPLOAD and + NEW FILE open the
 * shared pop-ups.
 */
export default function PhoneFilesPage() {
  return (
    <PhoneScreen title="FILES">
      <PhoneLinks className="phone-files">
        <Suspense fallback={<p className="p-3 text-label font-bold text-ink">READING THE CATALOGUE...</p>}>
          <MediaCatalogue />
        </Suspense>
      </PhoneLinks>
    </PhoneScreen>
  );
}
