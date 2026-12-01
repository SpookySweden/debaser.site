'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useYourYouTube } from '../../../lib/web/use-your-youtube';
import type { ExtraHosts } from '../../../lib/web/row-addresses';
import { useAuth } from '../../AuthProvider';
import ImportYouTubeHistory from '../../ImportYouTubeHistory';
import PhoneMediaCard, { type CardDetails } from './PhoneMediaCard';

/** WebStream.tsx's YOUR YOUTUBE shelf: twelve at a time, MORE for twelve more. */
const STEP = 12;

/**
 * YOUR YOUTUBE on the phone's MEDIA (SPEC-android-app.md, step 4b; the desktop's WebYouTubeHome.tsx, Luke 2026-11-14:
 * "the youtube homepage as header options"): videos from the channels the reader still watches, a few new ones, now
 * and then one from a subscription gone quiet. The same keys as the desktop: signed out, LOG IN; not linked, LINK YOUTUBE
 * and IMPORT YOUTUBE HISTORY; linked, IMPORT, REFRESH and UNLINK. The videos are the phone's own cards, so they play,
 * queue and open their sheet as any other.
 *
 * Mounted only while the view is open. The shelf is read once a page load however often it is opened (`readMineOnce`),
 * the same read the feed's YouTube lane takes, so opening it asks Google nothing more.
 */
export default function PhoneYouTubeHome({
  extraHosts,
  liveIds,
  onCreator,
  onMore,
}: {
  extraHosts: ExtraHosts;
  liveIds: ReadonlySet<string>;
  onCreator: (name: string) => void;
  onMore: (details: CardDetails) => void;
}) {
  const youtube = useYourYouTube();
  const { user } = useAuth();
  const [shown, setShown] = useState(STEP);
  const linked = youtube.items.length > 0 && !youtube.needsLink;

  return (
    <section aria-label="Your YouTube" data-youtube-home>
      {user === null ? (
        <p className="phone-media-line">
          <Link href="/m/account" className="phone-way-out-link" data-explain="Goes to ACCOUNT to log in or make an account. YOUR YOUTUBE is kept on your account, so it needs one.">
            LOG IN
          </Link>
          {' TO LINK YOUR YOUTUBE.'}
        </p>
      ) : (
        <div className="phone-youtube-keys">
          {linked ? (
            <>
              <ImportYouTubeHistory keyClass="phone-key" />
              {/* Google's permission lasts about an hour; after that the kept copy shows, and this asks again. */}
              <button type="button" onClick={() => void youtube.link()} className="phone-key" data-youtube-refresh data-explain="Asks YouTube again for your channels' new videos and your likes. Google's permission lasts about an hour.">
                REFRESH
              </button>
              <button type="button" onClick={youtube.unlink} className="phone-key" data-explain="Unlinks your YouTube from the site. You can link it again any time.">
                UNLINK
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => void youtube.link()} className="phone-key phone-key-main" data-youtube-link data-explain="Links your YouTube: Google asks you to let the site read your subscriptions and likes. Nothing is posted to YouTube.">
                LINK YOUTUBE
              </button>
              <ImportYouTubeHistory keyClass="phone-key" />
            </>
          )}
          {youtube.problem !== null ? (
            <p role="alert" className="phone-media-line">
              {youtube.problem}
            </p>
          ) : null}
        </div>
      )}
      {user !== null && youtube.items.length === 0 && youtube.problem === null ? (
        <p className="phone-media-line phone-media-quiet">{youtube.needsLink ? 'LINK YOUR YOUTUBE TO SEE NEW VIDEOS FROM YOUR CHANNELS HERE.' : 'READING YOUR YOUTUBE...'}</p>
      ) : null}
      {youtube.items.length > 0 ? (
        <ul className="phone-media-cards" aria-label="From your YouTube">
          {youtube.items.slice(0, shown).map((item) => (
            <PhoneMediaCard
              key={item.id}
              item={{ ...item, alsoOn: [] }}
              lane="youtube"
              extraHosts={extraHosts}
              found={liveIds.has(item.id)}
              onCreator={onCreator}
              onMore={onMore}
            />
          ))}
        </ul>
      ) : null}
      {youtube.items.length > shown ? (
        <button type="button" className="phone-key phone-key-main phone-media-load" onClick={() => setShown((now) => now + STEP)} data-youtube-more data-explain="Shows twelve more of your YouTube videos below these.">
          MORE
        </button>
      ) : null}
    </section>
  );
}
