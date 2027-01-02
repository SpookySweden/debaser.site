'use client';

import Link from 'next/link';
import { isAppleSound } from '../../lib/audio/apple-song';
import AppleBox from '../AppleSong';
import { useMusicPlayer } from '../MusicPlayerProvider';
import { destination, placeHref } from '../../lib/phone/destinations';

/**
 * The phone's music bar (SPEC-android-app.md, MUSIC BAR): docked just above the thumb bar whenever something is on,
 * drawn fresh for the phone against the same player the desktop uses (the one audio element stays in
 * `MusicPlayerProvider`, so a track keeps playing from screen to screen). Its title leads to MY MUSIC, where NOW
 * PLAYING and the queue live (step 5).
 */
export default function MiniPlayer() {
  const { track, playing, toggle, next, queue, index, upNext } = useMusicPlayer();
  if (track === undefined) return null;
  const music = destination('mymusic');
  const href = music ? placeHref(music) : '/m';

  return (
    <section className="phone-mini-player" aria-label="Now playing">
      {isAppleSound(track.src) ? (
        // (A link can't stand in a link: the name leads to the music, the box after it to the song.)
        <div className="phone-mini-title">
          <span className="phone-mini-name phone-mini-apple">
            <Link href={href}>
              <span>{track.title}</span>
            </Link>
            <AppleBox src={track.src} title={track.title} />
          </span>
          <span className="phone-mini-credit">{track.credit}</span>
        </div>
      ) : (
        <Link href={href} className="phone-mini-title">
          <span className="phone-mini-name">{track.title}</span>
          <span className="phone-mini-credit">{track.credit}</span>
        </Link>
      )}
      <button type="button" className="phone-mini-key" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} data-explain="Pauses the song that is playing, or carries on playing it from where it stopped.">
        {playing ? 'PAUSE' : 'PLAY'}
      </button>
      <button type="button" className="phone-mini-key" onClick={next} aria-label="Next" data-explain="Skips to the next song in your queue." disabled={upNext.length === 0 && index >= queue.length - 1}>
        NEXT
      </button>
    </section>
  );
}
