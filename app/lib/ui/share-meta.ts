import type { Metadata } from 'next';

/**
 * The picture a shared debaser.site link shows (R1206-10): a slot, never a stand-in. The path is from the project root, as every
 * art slot's is; the same string is written in `art/slots.ts` (`share-picture`), and Temp/check-share-picture.cjs holds the two equal.
 * The art route serves it at `/${SHARE_PICTURE}`.
 */
export const SHARE_PICTURE = 'assets/share/share-card.png';

/** The size the slot asks for (the large link card of WhatsApp, Discord and the like). */
export const SHARE_PICTURE_SIZE = [1200, 630] as const;

/**
 * The share tags the root layout adds to its metadata. Pure: `hasPicture` is read on the server (`sharePictureOn`).
 *
 * openGraph carries no `title`, `description` or `url` on purpose: a page that sets no openGraph inherits the layout's whole, and
 * Next fills og:title and og:description from that page's own title and description (an own title here would make every preview read
 * the site's one line, `url: '/'` would make every shared page say it is the home page). Without the picture there is no image tag
 * at all and the card is `summary`.
 */
export function shareMetadata(hasPicture: boolean): Metadata {
  const [width, height] = SHARE_PICTURE_SIZE;
  return {
    metadataBase: new URL('https://debaser.site'),
    openGraph: {
      type: 'website',
      siteName: 'DEBASER.SITE',
      ...(hasPicture
        ? { images: [{ url: `/${SHARE_PICTURE}`, width, height, alt: 'DEBASER.SITE' }] }
        : {}),
    },
    twitter: {
      card: hasPicture ? 'summary_large_image' : 'summary',
    },
  };
}
