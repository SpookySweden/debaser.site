import { Suspense } from 'react';
import ComicChapter from '../../../components/comic/ComicChapter';
import PhoneLinks from '../../../components/phone/PhoneLinks';
import PhoneScreen from '../../../components/phone/PhoneScreen';
import { comicNumber } from '../../../lib/phone/comic-address';

export const metadata = { title: 'COMIC | DEBASER' };

/** A chapter of the comic on the phone (step 10d): `/m/comic/<chapter>`, the desktop's own column of pages. */
export default async function PhoneComicChapterPage({ params }: PageProps<'/m/comic/[chapter]'>) {
  const { chapter } = await params;
  const number = comicNumber(chapter);

  return (
    <PhoneScreen title="COMIC">
      <PhoneLinks className="phone-comic">
        {number === null ? (
          <p className="p-3 text-label font-bold text-ink">THIS CHAPTER ISN&apos;T OUT YET.</p>
        ) : (
          <Suspense fallback={null}>
            <ComicChapter key={number} chapterNumber={number} pageNumber={null} />
          </Suspense>
        )}
      </PhoneLinks>
    </PhoneScreen>
  );
}
