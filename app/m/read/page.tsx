import { Suspense } from 'react';
import PhoneLinks from '../../components/phone/PhoneLinks';
import PhoneScreen from '../../components/phone/PhoneScreen';
import ReaderPage from '../../components/reader/ReaderPage';

export const metadata = { title: 'READ | DEBASER' };

/**
 * READ on the phone (step 10d): the desktop's own reader with no book, so your shelf and your own PDFs and EPUBs (kept in
 * this browser only, never uploaded). `?file=` and `?for=` ride the address as on the desktop. A fill screen: the reader
 * needs a definite height, which the room between the top line and the foot gives it.
 */
export default function PhoneReadPage() {
  return (
    <PhoneScreen title="READ" fill>
      <PhoneLinks className="phone-read">
        <Suspense fallback={null}>
          <ReaderPage bookRef={null} />
        </Suspense>
      </PhoneLinks>
    </PhoneScreen>
  );
}
