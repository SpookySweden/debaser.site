'use client';

import { useMemo, useState } from 'react';
import { catalogueTrack, useCatalogue } from '../../../lib/media/catalogue';
import type { AudioTrack } from '../../../lib/audio/tracks';
import { musicTabAddress } from '../../../lib/phone/music/tabs';
import { useMusicPlayer } from '../../MusicPlayerProvider';

/** How many rows one screen shows before MORE. */
export const FILES_AUDIO_STEP = 30;

/**
 * FILES' AUDIO tab on the phone (SPEC-android-app.md, step 5): the songs the site holds itself, read from the same
 * catalogue as the desktop's `/files?kind=audio` (`useCatalogue`), in the catalogue's own order, each with PLAY and QUEUE that do what the
 * desktop's do (`catalogueTrack` into the one player, played or queued). Uploading and folders stay on the
 * desktop page for now: a phone is for listening first (default, Luke may change; SPEC-android-app.md R8).
 */
export default function PhoneFilesAudio() {
  const catalogue = useCatalogue();
  const player = useMusicPlayer();
  const [shown, setShown] = useState(FILES_AUDIO_STEP);
  const [said, setSaid] = useState<{ id: string; words: string } | null>(null);
  const songs = useMemo(() => catalogue.items.filter((item) => item.kind === 'audio'), [catalogue.items]);

  if (!catalogue.answered && songs.length === 0) return <p className="phone-music-line">READING THE SITE&apos;S SONGS...</p>;
  if (songs.length === 0) return <p className="phone-music-line">THE SITE HOLDS NO SONGS YET.</p>;

  /**
   * As the desktop's FILES row does (its song menu, `SongMenu.tsx`): the song into the player's queue, which is your room's
   * while you have one. Not `addToMyQueue` by the file's id: the bar plays a queued site FILE only when it is a video, so a
   * song queued that way was passed over at NEXT (the drive caught it).
   */
  const queue = (id: string, track: AudioTrack) => {
    player.enqueue(track, 'end');
    setSaid({ id, words: 'ADDED TO THE QUEUE.' });
  };

  return (
    <section aria-label="The site's songs" data-files-audio>
      <p className="phone-music-line">
        {songs.length} {songs.length === 1 ? 'SONG' : 'SONGS'} ON DEBASER.SITE.
      </p>
      <ol className="phone-files-list">
        {songs.slice(0, shown).map((item) => {
          const track = catalogueTrack(item, player.queue);
          const on = player.track?.src === item.src;
          return (
            <li key={item.id} className="phone-files-row" data-files-song={item.id} data-playing={on ? '' : undefined}>
              <span className="phone-files-words">
                <span className="phone-files-title">{item.title}</span>
                <span className="phone-files-credit">
                  {item.credit}
                  {item.length ? ` · ${item.length}` : ''}
                </span>
                {said?.id === item.id ? (
                  <span role="status" className="phone-files-said">
                    {said.words}
                  </span>
                ) : null}
              </span>
              <button
                type="button"
                className="phone-key"
                aria-label={on && player.playing ? `Pause ${item.title}` : `Play ${item.title}`}
                onClick={() => (on ? player.toggle() : player.play(track, { origin: 'shelf', href: musicTabAddress('files'), where: 'THE FILES PAGE' }))}
                data-explain={on && player.playing ? 'Pauses this song where it is; PLAY carries on from there.' : 'Plays this song now in the music bar.'}
              >
                {on && player.playing ? 'PAUSE' : 'PLAY'}
              </button>
              <button type="button" className="phone-key" aria-label={`Queue ${item.title}`} onClick={() => queue(item.id, track)} data-files-queue data-explain="Adds this song to the end of your queue.">
                QUEUE
              </button>
            </li>
          );
        })}
      </ol>
      {songs.length > shown ? (
        <button type="button" className="phone-key phone-key-main" onClick={() => setShown(shown + FILES_AUDIO_STEP)} data-explain="Shows more of the site's songs.">
          MORE
        </button>
      ) : null}
    </section>
  );
}
