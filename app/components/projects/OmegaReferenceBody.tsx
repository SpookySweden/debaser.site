'use client';

import { useState } from 'react';
import { formatClock } from '../../lib/audio/format';
import { OMEGA_VIDEOS, videoLink, type ReferenceVideo } from '../../lib/projects/omega';
import { PLATE, PLATE_MAIN } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { playInMainRoom } from '../../lib/watch/main-room-play';
import { NO_ROOM_YET } from '../../lib/watch/my-queue';
import { playInOrder } from '../../lib/watch-later/play-all-actions';
import OmegaSectionNav from './OmegaSectionNav';

/**
 * CYCLICAL OMEGA's REFERENCE shelf: the videos in their order, each with its maker, length and what to look at, and PLAY
 * ALL, which plays them one after another in the site's own player through your own queue (WATCH LATER's PLAY ALL).
 */
export default function OmegaReferenceBody() {
  const [said, setSaid] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  async function playAll(): Promise<void> {
    if (working) return;
    setWorking(true);
    setSaid(null);
    setSaid(await playInOrder(OMEGA_VIDEOS.map((video) => ({ link: videoLink(video), title: video.title }))));
    setWorking(false);
  }

  function play(video: ReferenceVideo): void {
    setSaid(playInMainRoom({ link: videoLink(video) }, video.title) === 'none' ? NO_ROOM_YET : null);
  }

  return (
    <>
      <OmegaSectionNav current="reference" />

      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <button type="button" onClick={() => void playAll()} disabled={working} className={PLATE_MAIN} data-omega-play-all {...explain('Plays these videos in your own room: the first now, the rest next in your queue.', 'Only you hear it. It does nothing while your room is open to others.')}>
          [ ▶ PLAY ALL ]
        </button>
        {said === null ? null : (
          <span role="status" className="min-w-0 text-label font-bold text-ink" data-omega-said>
            {said}
          </span>
        )}
      </div>

      <ol className="mt-3">
        {OMEGA_VIDEOS.map((video, at) => (
          <li key={video.id} className="rule-pixel p-3 text-label font-bold" data-omega-video={video.id}>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {/* First on the line: the room window opens over the right of the page, and the key must stay in reach. */}
              <button type="button" onClick={() => play(video)} className={`${PLATE}`} {...explain(`Plays ${video.title} now in your own room.`, 'Your queue is left as it is.')}>
                [ ▶ PLAY ]
              </button>
              <span className="text-sm">
                {at + 1}. {video.title}
              </span>
              <span className="text-ink">
                {video.maker}
                {video.seconds === undefined ? '' : ` :: ${formatClock(video.seconds)}`}
              </span>
            </div>
            <p className="mt-1 max-w-prose font-normal text-ink">{video.look}</p>
          </li>
        ))}
      </ol>
    </>
  );
}
