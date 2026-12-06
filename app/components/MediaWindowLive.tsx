'use client';

import { useState } from 'react';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { enterRoom } from '../lib/watch/use-music-room';
import { useLiveStreams } from './CytubeLiveStreams';
import MediaPictureCard from './MediaPictureCard';
import { roomPicture, roomsMatching } from './WebLiveRooms';

/**
 * The site's own live rooms, first, in the MEDIA window (R1205-10 stage 5, SPEC-media-window.md), as the MEDIA page lists them
 * (`WebLiveRooms.tsx`; Luke, 2026-11-17: "also shows and prioritises user rooms, same formatting as other media results"): the
 * ROOM list's own rooms (`useLiveStreams`, so never a private one) whose name, host or what is on has every word, as the window's
 * picture cards. Each says what is on, `<HOST>'S ROOM`, and `● LIVE · MUSIC` or `· VIDEO`; one press joins it as the page's
 * `[ ▶ JOIN ]` does (a music room plays in the bar, a video room opens its window). The first row shows, `[ ALL n ROOMS ]` the
 * rest. No count of who is in a room. Drawn only where the page draws its own (MediaWindow.tsx decides).
 */
export default function MediaWindowLive({ query, columns }: { query: string; columns: number }) {
  const rooms = useLiveStreams();
  const [all, setAll] = useState(false);
  const matches = rooms === null ? [] : roomsMatching(rooms, query);
  if (matches.length === 0) return null;
  const shown = all ? matches : matches.slice(0, columns);

  return (
    <section aria-label="Live rooms on this site" className="pb-3" data-media-window-live-rooms={matches.length}>
      <p className="pb-1 text-label font-bold text-ink">{`LIVE ROOMS :: ${matches.length} ROOM${matches.length === 1 ? '' : 'S'}`}</p>
      <ul aria-label="Live rooms" className={`grid gap-x-3 gap-y-4 ${columns === 4 ? 'grid-cols-4' : columns === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {shown.map((room) => {
          const on = room.title.length > 0 ? room.title : 'NOTHING ON YET';
          return (
            <MediaPictureCard
              key={room.roomId}
              id={`room:${room.roomId}`}
              picture={roomPicture(room.link)}
              mark="live"
              badge="● LIVE"
              title={on}
              quiet={`${room.hostName.toUpperCase()}'S ROOM${room.name ? ` :: ${room.name.toUpperCase()}` : ''} · ● LIVE · ${room.kind === 'music' ? 'MUSIC' : 'VIDEO'}`}
              onPress={() => enterRoom(room.roomId, room.kind)}
              what={`Joins ${room.hostName}'s live room, to watch and listen along with them.`}
              why={`${room.kind === 'music' ? 'A music room plays in the music bar.' : 'A video room opens its window.'} OTHERS IN THE ROOM SEE THAT YOU JOINED.`}
              data={{ 'data-media-window-live-room': room.roomId, 'data-live-kind': room.kind }}
            />
          );
        })}
      </ul>
      {matches.length > shown.length ? (
        <button type="button" onClick={() => setAll(true)} className={`${PLATE} mt-2`} data-media-window-live-all {...explain('Shows every live room that matches, not just the first row.', "This site's own live rooms, listed before the outside platforms.")}>
          {`[ ALL ${matches.length} ROOMS ]`}
        </button>
      ) : null}
    </section>
  );
}
