'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { formatClock } from '../../lib/audio/format';
import { keepableSong } from '../../lib/audio/up-next';
import { discAlive } from '../../lib/disc/alive';
import { shortTurn } from '../../lib/disc/geometry';
import { Hand } from '../../lib/disc/hand';
import { scratch } from '../../lib/disc/scratch';
import { Vinyl, type Ink } from '../../lib/disc/vinyl';
import type { MusicTab } from '../../lib/phone/music/tabs';
import { useMusicLibrary } from '../MusicLibraryProvider';
import { useMusicPlayer } from '../MusicPlayerProvider';
import { useSongCover } from './use-song-cover';

/** One whole turn by hand is this much of the song: slow enough to find a word, quick enough to cross a verse. */
const SECONDS_A_TURN = 15;
const TURN = Math.PI * 2;
const RECORD_SPEED = (100 / 3 / 60) * TURN;
/** The song is asked to jump at most this often while the hand turns it. */
const SEEK_EVERY_MS = 140;

const inkOf = (name: string, other: Ink): Ink => {
  const found = /^#([0-9a-f]{6})$/i.exec(window.getComputedStyle(document.documentElement).getPropertyValue(name).trim());
  if (found === null) return other;
  const n = Number.parseInt(found[1], 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/**
 * The song that is on, as a record one puts a hand on (docs/disc.md, MUSIC): it turns while it plays, the arm stands over the
 * groove the song has come to (the outer edge is its start), and turning the record by hand goes forward and back in the
 * song. Every thing it does has a plain key too. The one player is the site's own, so it plays on wherever one goes.
 */
export default function DiscPlaying({ onTab }: { onTab: (tab: MusicTab) => void }) {
  const player = useMusicPlayer();
  const library = useMusicLibrary();
  const { track } = player;
  const cover = useSongCover(track);
  const plate = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState<number | null>(null);

  const length = Number.isFinite(player.duration) ? player.duration : 0;
  const at = held ?? player.elapsed;
  const share = length > 0 ? Math.min(1, at / length) : 0;

  /** False: there is no other song to go to. */
  const skip = (way: -1 | 1): boolean => {
    if (scratch.slips || (player.queue.length < 2 && player.upNext.length === 0)) return false;
    (way === 1 ? player.next : player.previous)();
    return true;
  };
  const live = useRef({ playing: player.playing, elapsed: player.elapsed, length, seek: player.seek, skip });
  useEffect(() => {
    live.current = { playing: player.playing, elapsed: player.elapsed, length, seek: player.seek, skip };
  });

  const hasTrack = track !== undefined;
  useEffect(() => {
    const element = plate.current;
    const sheet = canvas.current;
    if (!hasTrack || element === null || sheet === null) return;
    let vinyl: Vinyl | null = null;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let size = 0;
    let angle = 0;
    let speed = 0;
    let frame = 0;
    let before = 0;
    let seen = true;
    let odd = false;
    // `heard`: the hand has the song itself (the scratch), and the song is moved once, when it lets go.
    let grip: { id: number; last: number; at: number; asked: number; heard: boolean; hand: Hand | null; x: number; y: number } | null = null;

    const inks = () => {
      const paper = inkOf('--color-paper', [0, 0, 0]);
      const dye = inkOf('--dye-daffodil', [1, 1, 0]);
      return { paper, dye };
    };
    let worn = inks();

    const draw = () => {
      if (size === 0) return;
      vinyl?.draw({ x: size / 2, y: size / 2, radius: size / 2, rim: angle, record: angle, fieldA: worn.paper, fieldB: worn.paper, lightA: worn.dye, lightB: worn.dye, mix: 0, paper: worn.paper, page: 0, face: 1, rush: 0 });
      if (label.current !== null) label.current.style.transform = `rotate(${angle}rad)`;
    };
    const step = (now: number) => {
      const seconds = before === 0 ? 1 / 60 : Math.min(0.1, (now - before) / 1000);
      before = now;
      const wanted = live.current.playing && grip === null && !still ? RECORD_SPEED : 0;
      speed += (wanted - speed) * Math.min(1, seconds * 3.2);
      if (wanted === 0 && speed < 0.02) speed = 0;
      if (grip === null) angle += speed * seconds;
      odd = !odd;
      if (grip !== null || odd) draw();
      frame = seen && (speed > 0 || wanted > 0 || grip !== null) ? window.requestAnimationFrame(step) : 0;
    };
    const go = () => {
      if (frame !== 0 || !seen) return;
      before = 0;
      frame = window.requestAnimationFrame(step);
    };
    const lay = () => {
      size = element.clientWidth;
      vinyl?.size(size, size, 2, inkOf('--dye-black', [0, 0, 0]), inkOf('--dye-white', [1, 1, 1]));
      draw();
    };
    const vinylOff = Vinyl.on(sheet, (made) => {
      vinyl = made;
      lay();
    });
    const fit = new ResizeObserver(lay);
    fit.observe(element);
    const look = new IntersectionObserver((entries) => {
      seen = entries[entries.length - 1]?.isIntersecting ?? true;
      if (seen) go();
    });
    look.observe(element);
    const theme = new MutationObserver(() => {
      worn = inks();
      draw();
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-scheme'] });

    const fingerAngle = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      return Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2);
    };
    const down = (event: PointerEvent) => {
      if (grip !== null || live.current.length === 0 || (event.pointerType === 'mouse' && event.button !== 0)) return;
      grip = { id: event.pointerId, last: fingerAngle(event), at: live.current.elapsed, asked: 0, heard: discAlive() && scratch.hold('song', angle, event.timeStamp), hand: discAlive() ? new Hand(angle, event.timeStamp) : null, x: event.clientX, y: event.clientY };
      speed = 0;
      element.setPointerCapture(event.pointerId);
      setHeld(grip.at);
      go();
    };
    const move = (event: PointerEvent) => {
      if (grip === null || event.pointerId !== grip.id) return;
      const now = fingerAngle(event);
      const by = shortTurn(grip.last, now);
      grip.last = now;
      angle += by;
      grip.hand?.move(angle, event.timeStamp);
      if (grip.heard) {
        scratch.turn(angle, event.timeStamp);
        grip.at = scratch.place ?? grip.at;
        setHeld(grip.at);
        return;
      }
      grip.at = Math.max(0, Math.min(live.current.length - 0.5, grip.at + (by / TURN) * SECONDS_A_TURN));
      setHeld(grip.at);
      if (event.timeStamp - grip.asked > SEEK_EVERY_MS) {
        grip.asked = event.timeStamp;
        live.current.seek(grip.at);
      }
    };
    const up = (event: PointerEvent) => {
      if (grip === null || event.pointerId !== grip.id) return;
      grip.hand?.lift(event.timeStamp, event.clientX - grip.x, event.clientY - grip.y);
      const flick = event.type === 'pointerup' ? (grip.hand?.flick ?? 0) : 0;
      const gone = flick !== 0 && live.current.skip(flick);
      if (grip.heard) scratch.letGo(event.timeStamp, gone);
      else if (!gone) live.current.seek(grip.at);
      grip = null;
      setHeld(null);
      go();
    };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    const wake = window.setInterval(() => {
      if (live.current.playing) go();
    }, 250);
    go();
    return () => {
      window.cancelAnimationFrame(frame);
      vinylOff();
      vinyl?.release();
      window.clearInterval(wake);
      fit.disconnect();
      look.disconnect();
      theme.disconnect();
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
    };
  }, [hasTrack]);

  if (track === undefined) {
    return (
      <section className="disc-playing" aria-label="Now playing" data-now-playing="none">
        <p className="disc-big">NOTHING IS PLAYING</p>
        <p className="disc-line">Pick a song and it goes on the record.</p>
        <button type="button" className="phone-key phone-key-main" onClick={() => onTab('files')} data-explain="Shows the songs the site holds itself, to play one.">
          THE SITE&apos;S SONGS
        </button>
        <Link href="/m/media?type=audio" className="phone-key" data-explain="Opens MEDIA showing music from everywhere it searches.">
          MUSIC IN MEDIA
        </Link>
      </section>
    );
  }

  const song = keepableSong(player.queue, player.shelfSize, track);
  const liked = song !== undefined && library.likedIds.has(song.id);

  return (
    <section className="disc-playing" aria-label="Now playing" data-now-playing={player.playing ? 'playing' : 'paused'}>
      <div className="disc-deck">
        <div
          ref={plate}
          className="disc-plate"
          role="slider"
          tabIndex={0}
          aria-label="The record: turn it to go back or forward in the song"
          aria-valuemin={0}
          aria-valuemax={Math.floor(length)}
          aria-valuenow={Math.floor(at)}
          aria-valuetext={`${formatClock(at)} of ${formatClock(length)}`}
          onKeyDown={(event) => {
            const by = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 5 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -5 : 0;
            if (by === 0 || length === 0) return;
            event.preventDefault();
            player.seek(Math.max(0, Math.min(length - 0.5, player.elapsed + by)));
          }}
          data-no-edge-swipe
          data-disc-plate
          data-explain="Turn the record with a finger to go back or forward in the song. One whole turn is fifteen seconds."
        >
          <canvas ref={canvas} className="disc-plate-vinyl" aria-hidden="true" />
          <div ref={label} className="disc-plate-label" aria-hidden="true">
            {cover !== null ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover} alt="" draggable={false} referrerPolicy="no-referrer" />
            ) : null}
          </div>
        </div>
        {/* The arm: a plain bar over the groove the song has come to. */}
        <div className="disc-arm" style={{ '--disc-share': share } as React.CSSProperties} aria-hidden="true" />
      </div>
      <p className="disc-clock" data-now-clock>
        {formatClock(at)} <span>/ {length > 0 ? formatClock(length) : track.length}</span>
      </p>
      <input
        type="range"
        className="phone-now-seek"
        min={0}
        max={length > 0 ? Math.floor(length) : 1}
        step={1}
        value={Math.min(Math.floor(at), length > 0 ? Math.floor(length) : 1)}
        onChange={(event) => player.seek(Number(event.target.value))}
        disabled={length === 0}
        aria-label="Place in the song"
        data-explain="Drag to jump to another part of the song."
      />
      <h2 className="disc-big" data-now-title>
        {track.title}
      </h2>
      <p className="disc-line">{track.credit}</p>
      {player.error ? (
        <p role="alert" className="disc-line">
          {player.error}
        </p>
      ) : null}
      <div className="disc-transport">
        <button type="button" className="phone-key" onClick={player.previous} data-explain="Starts this song again, or goes back to the one before it.">
          PREV
        </button>
        <button type="button" className="phone-key phone-now-play" onClick={player.toggle} data-now-toggle data-explain="Pauses the song that is playing, or carries on playing it from where it stopped.">
          {player.loading ? '...' : player.playing ? 'PAUSE' : 'PLAY'}
        </button>
        <button type="button" className="phone-key" onClick={player.next} data-now-next data-explain="Skips to the next song in your queue.">
          NEXT
        </button>
      </div>
      <div className="disc-transport">
        <button type="button" className="phone-key" aria-pressed={player.loop} onClick={() => player.setLoop(!player.loop)} data-explain={player.loop ? 'Stops playing this song over and over.' : 'Plays this song over and over until you turn it off.'}>
          LOOP: {player.loop ? 'ON' : 'OFF'}
        </button>
        {library.canWrite && song !== undefined ? (
          <button type="button" className="phone-key" aria-pressed={liked} aria-label={liked ? `Unlike ${song.title}` : `Like ${song.title}`} onClick={() => void library.toggleLike(song.id).catch(() => undefined)} data-explain={liked ? 'Takes this song out of what you liked.' : 'Likes this song: it goes into your music under what you liked.'}>
            {liked ? '♥ LIKED' : '♡ LIKE'}
          </button>
        ) : null}
      </div>
    </section>
  );
}
