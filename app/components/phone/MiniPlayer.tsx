'use client';

import Link from 'next/link';
import AppleSongLink from '../AppleSongLink';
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

  return (
    <section className="phone-mini-player" aria-label="Now playing">
      <Link href={music ? placeHref(music) : '/m'} className="phone-mini-title">
        <span className="phone-mini-name">{track.title}</span>
        <span className="phone-mini-credit">{track.credit}</span>
      </Link>
      <AppleSongLink src={track.src} title={track.title} className="phone-mini-key phone-mini-apple" />
      <button type="button" className="phone-mini-key" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} data-explain="Pauses the song that is playing, or carries on playing it from where it stopped.">
        {playing ? 'PAUSE' : 'PLAY'}
      </button>
      <button type="button" className="phone-mini-key" onClick={next} aria-label="Next" data-explain="Skips to the next song in your queue." disabled={upNext.length === 0 && index >= queue.length - 1}>
        NEXT
      </button>
    </section>
  );
}
