import { Suspense } from 'react';
import PhoneLinks from '../../../components/phone/PhoneLinks';
import PhoneScreen from '../../../components/phone/PhoneScreen';
import ReaderPage from '../../../components/reader/ReaderPage';
import { isReadable } from '../../../lib/books/types';

export const metadata = { title: 'READ | DEBASER' };

/**
 * A book in the reader on the phone (step 10d): `/m/read/<ref>`, the desktop's own reader, `?at=` (a spot) and `?h=` (a
 * highlight) as on the desktop. A bare work's ref is resolved by the reader itself, which moves to `/read/<copy>`; the
 * proxy answers that with `/m/read/<copy>`, so the phone stays here.
 */
export default async function PhoneReadBookPage({ params }: PageProps<'/m/read/[ref]'>) {
  const { ref } = await params;
  const bookRef = partFrom(ref);

  return (
    <PhoneScreen title="READ" fill>
      <PhoneLinks className="phone-read">
        {isReadable(bookRef) ? (
          <Suspense fallback={null}>
            <ReaderPage key={bookRef} bookRef={bookRef} />
          </Suspense>
        ) : (
          <p className="p-3 text-label font-bold text-ink">THIS BOOK CAN&apos;T BE READ HERE.</p>
        )}
      </PhoneLinks>
    </PhoneScreen>
  );
}

/** A broken address (a lone %) is taken as written rather than failing the page. */
function partFrom(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}
