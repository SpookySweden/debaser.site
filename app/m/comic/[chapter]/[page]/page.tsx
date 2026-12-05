import { Suspense } from 'react';
import ComicChapter from '../../../../components/comic/ComicChapter';
import PhoneLinks from '../../../../components/phone/PhoneLinks';
import PhoneScreen from '../../../../components/phone/PhoneScreen';
import { comicNumber } from '../../../../lib/phone/comic-address';

export const metadata = { title: 'COMIC | DEBASER' };

/**
 * A chapter opened at a page on the phone (step 10d): `/m/comic/<chapter>/<page>`, the desktop's own column scrolled to
 * the page (and to `?panel=`'s panel), where the "new pages" alert and a panel's board thread point.
 */
export default async function PhoneComicPagePage({ params }: PageProps<'/m/comic/[chapter]/[page]'>) {
  const { chapter, page } = await params;
  const c = comicNumber(chapter);
  const p = comicNumber(page);

  return (
    <PhoneScreen title="COMIC">
      <PhoneLinks className="phone-comic">
        {c === null ? (
          <p className="p-3 text-label font-bold text-ink">THIS CHAPTER ISN&apos;T OUT YET.</p>
        ) : (
          <Suspense fallback={null}>
            <ComicChapter key={`${c}-${p}`} chapterNumber={c} pageNumber={p} />
          </Suspense>
        )}
      </PhoneLinks>
    </PhoneScreen>
  );
}
