'use client';

import Link from 'next/link';
import { formatClock } from '../../../lib/audio/format';
import { keepableSong } from '../../../lib/audio/up-next';
import type { MusicTab } from '../../../lib/phone/music/tabs';
import AppleSongLink from '../../AppleSongLink';
import { useMusicLibrary } from '../../MusicLibraryProvider';
import { useMusicPlayer } from '../../MusicPlayerProvider';
import PhoneArtSlot from '../PhoneArtSlot';

/** The hole for Luke's drawing over the song's name (no artwork drawn by code; `.claude/rules/art.md`). */
export const NOW_PLAYING_ART = '/assets/phone/now-playing.png';

/**
 * NOW PLAYING (SPEC-android-app.md, step 5, the MUSIC BAR's sheet): the song the one player holds, drawn fresh for the
 * phone against the same `MusicPlayerProvider` the desktop's bar uses, so it keeps playing from screen to screen. Big
 * keys for a thumb: back, play or pause, skip, a bar to scrub, LOOP, and the heart where the desktop draws one.
 */
export default function PhoneNowPlaying({ onTab }: { onTab: (tab: MusicTab) => void }) {
  const player = useMusicPlayer();
  const library = useMusicLibrary();
  const { track } = player;

  if (track === undefined) {
    return (
      <section aria-label="Now playing" data-now-playing="none">
        <p className="phone-music-line">NOTHING IS PLAYING.</p>
        <div className="phone-music-keys">
          <button type="button" className="phone-key" onClick={() => onTab('files')} data-explain="Shows the songs the site holds itself, to play one.">
            THE SITE&apos;S SONGS
          </button>
          <Link href="/m/media?type=audio" className="phone-key" data-explain="Opens MEDIA showing music from everywhere it searches.">
            MUSIC ON MEDIA
          </Link>
        </div>
      </section>
    );
  }

  const length = Number.isFinite(player.duration) ? Math.floor(player.duration) : 0;
  const seekable = length > 0;
  const song = keepableSong(player.queue, player.shelfSize, track);
  const liked = song !== undefined && library.likedIds.has(song.id);
  const comingUp = player.upNext.length;

  return (
    <section aria-label="Now playing" data-now-playing={player.playing ? 'playing' : 'paused'}>
      <div className="phone-now-art">
        <PhoneArtSlot src={NOW_PLAYING_ART} size={160} />
      </div>
      <h2 className="phone-now-title" data-now-title>
        {track.title}
      </h2>
      <p className="phone-now-credit">{track.credit}</p>
      <AppleSongLink src={track.src} title={track.title} className="phone-key" />
      {player.heardFrom?.where ? <p className="phone-music-line">FROM {player.heardFrom.where}</p> : null}
      {player.error ? (
        <p role="alert" className="phone-music-line">
          {player.error}
        </p>
      ) : null}

      <input
        type="range"
        className="phone-now-seek"
        min={0}
        max={seekable ? length : 1}
        step={1}
        value={Math.min(Math.floor(player.elapsed), seekable ? length : 1)}
        onChange={(event) => player.seek(Number(event.target.value))}
        disabled={!seekable}
        aria-label="Seek"
        data-explain="Drag to jump to another part of the song."
      />
      <p className="phone-now-clock" data-now-clock>
        {formatClock(player.elapsed)} / {seekable ? formatClock(length) : track.length}
      </p>

      <div className="phone-now-transport">
        <button type="button" className="phone-key" onClick={player.previous} aria-label="Back" data-explain="Starts this song again, or goes back to the one before it.">
          ◀◀
        </button>
        <button type="button" className="phone-key phone-now-play" onClick={player.toggle} aria-label={player.playing ? 'Pause' : 'Play'} data-now-toggle data-explain="Pauses the song that is playing, or carries on playing it from where it stopped.">
          {player.loading ? '...' : player.playing ? 'PAUSE' : 'PLAY'}
        </button>
        <button type="button" className="phone-key" onClick={player.next} aria-label="Next" data-now-next data-explain="Skips to the next song in your queue.">
          ▶▶
        </button>
      </div>

      <div className="phone-music-keys">
        <button type="button" className="phone-key" aria-pressed={player.loop} onClick={() => player.setLoop(!player.loop)} data-explain={player.loop ? 'Stops playing this song over and over.' : 'Plays this song over and over until you turn it off.'}>
          LOOP
        </button>
        {library.canWrite && song !== undefined ? (
          <button
            type="button"
            className="phone-key"
            aria-pressed={liked}
            aria-label={liked ? `Unlike ${song.title}` : `Like ${song.title}`}
            onClick={() => void library.toggleLike(song.id).catch(() => undefined)}
            data-explain={liked ? 'Takes this song out of what you liked.' : 'Likes this song: it goes into MY MUSIC under what you liked.'}
          >
            {liked ? '♥ LIKED' : '♡ LIKE'}
          </button>
        ) : null}
        <button type="button" className="phone-key" onClick={() => onTab('queue')} data-now-up-next data-explain="Shows what plays next, to change the order.">
          {comingUp === 0 ? 'QUEUE' : `UP NEXT: ${comingUp}`}
        </button>
      </div>
    </section>
  );
}
