import { Suspense } from 'react';
import BookPage from '../../../../components/BookPage';
import PhoneLinks from '../../../../components/phone/PhoneLinks';
import PhoneScreen from '../../../../components/phone/PhoneScreen';

export const metadata = { title: 'BOOK | DEBASER' };

/**
 * A book's page on the phone (step 10d2): `/m/media/book/<ref>`, the desktop's own BookPage (the book, every legal way to
 * get it, READ YOUR OWN COPY, its editions and its readers), `?show=` and `?at=` as on the desktop. Its links go to their
 * phone screens (PhoneLinks), and an old highlight link's own move to `/read/<ref>` is answered by the proxy with
 * `/m/read/<ref>`. BookPage says itself when the address isn't a book's.
 */
export default async function PhoneBookPage({ params }: PageProps<'/m/media/book/[ref]'>) {
  const { ref } = await params;
  const bookRef = partFrom(ref);

  return (
    <PhoneScreen title="BOOK">
      <PhoneLinks className="phone-book">
        <Suspense fallback={null}>
          <BookPage key={bookRef} bookRef={bookRef} />
        </Suspense>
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
