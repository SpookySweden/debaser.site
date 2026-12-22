import { UnknownMark } from '../../media-card/UnknownMark';
import { MEDIA_SERVERS } from '../../../lib/web/media-servers';
import type { MediaInfo, MediaType } from '../../../lib/web/media-titles';
import type { WebItem } from '../../../lib/web/types';

const TYPE_WORDS: Readonly<Record<MediaType, string>> = { movie: 'FILM', tv: 'SHOW', other: 'VIDEO' };

/** Where a title can be watched, in words: KINO's own sources (no server copy), or the servers that hold it, by name. */
export function titleWhere(media: MediaInfo): string {
  if (media.copies.length === 0) return 'KINO';
  const names = media.copies.map((copy) => MEDIA_SERVERS.find((server) => server.id === copy.server)?.label ?? copy.server.toUpperCase());
  return [...new Set(names)].join(', ');
}

/**
 * A KINO title or a media server's title on the phone's MEDIA (SPEC-android-app.md, step 4b; feature 43). The desktop
 * draws these with their own pickers (`WebMediaRow.tsx`: the SERVER, SEASON and EPISODE choices, KINO's sources), which
 * are not drawn for the phone yet, so the card shows what the title is and where it is, and WATCH opens the desktop
 * MEDIA on the same search for this one visit (`layout=desktop`, nothing saved), where its choices are. It sits in the
 * feed in its own place, never left out silently.
 */
export default function PhoneMediaTitleCard({ item, media, desktopHref }: { item: WebItem; media: MediaInfo; desktopHref: string }) {
  const where = titleWhere(media);
  const kino = media.copies.length === 0;
  const year = media.details?.date?.slice(0, 4);
  const facts = [TYPE_WORDS[media.type], ...(year ? [year] : []), kino ? 'KINO' : `ON ${where}`].join(' · ');
  return (
    <li className="phone-media-card" data-item-id={item.id} data-media-title={kino ? 'kino' : 'server'}>
      <div className="phone-media-pic">
        {item.thumbnailUrl ? (
          // A hotlinked poster, as the desktop row loads it (no referrer, lazy).
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.thumbnailUrl} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" className="phone-media-img" />
        ) : (
          <span className="phone-media-kind">{TYPE_WORDS[media.type]}</span>
        )}
      </div>
      <p className="phone-media-title">{item.title}</p>
      <p className="phone-media-facts">{facts}</p>
      <UnknownMark item={item} />
      <div className="phone-media-keys">
        <a
          href={desktopHref}
          className="phone-key phone-key-main phone-media-play"
          data-explain={`Opens the desktop MEDIA page with this same search, for this visit only, where ${kino ? "KINO's ways to watch it" : 'its server, season and episode choices'} are.`}
        >
          WATCH ON THE DESKTOP PAGE
        </a>
      </div>
    </li>
  );
}
