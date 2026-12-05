import { Suspense } from 'react';
import ComicHome from '../../components/comic/ComicHome';
import PhoneLinks from '../../components/phone/PhoneLinks';
import PhoneScreen from '../../components/phone/PhoneScreen';

export const metadata = { title: 'COMIC | DEBASER' };

/**
 * COMIC on the phone (step 10d): the desktop's own contents. `?panel=` (a board thread's panel) finds its page and moves to
 * `/comic/<chapter>/<page>`, which the proxy answers with the phone's chapter screen. The studio stays on the desktop.
 */
export default function PhoneComicPage() {
  return (
    <PhoneScreen title="COMIC">
      <PhoneLinks className="phone-comic">
        <Suspense fallback={null}>
          <ComicHome />
        </Suspense>
      </PhoneLinks>
    </PhoneScreen>
  );
}
