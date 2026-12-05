'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { authorLabel } from '../lib/auth/author';
import { dailyFor } from '../lib/character/daily';
import type { MotionId } from '../lib/character/motion';
import { portraitFit, stillFrame } from '../lib/character/portrait';
import { usePortrait } from '../lib/character/use-portrait';
import type { ForumAuthor } from '../lib/forum/types';
import { useOptionalAuth } from './AuthProvider';
import CharacterSprite from './CharacterSprite';

/** The customiser, only for MAKE YOURS and only once pressed: no page carries it for a nudge nobody pressed. */
const ProfileCustomiserWindow = dynamic(() => import('./ProfileCustomiserWindow'), { ssr: false });

const REDUCED = '(prefers-reduced-motion: reduce)';
function subscribeReduced(change: () => void): () => void {
  const query = window.matchMedia(REDUCED);
  query.addEventListener('change', change);
  return () => query.removeEventListener('change', change);
}
/** True on the server, so nothing moves before a browser says it may. */
const useReducedMotion = () =>
  useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED).matches, () => true);

/** One portrait plays at a time across the page: a new one stops the last. */
let stopPlaying: (() => void) | null = null;

/**
 * A still picture of `author`'s shown character beside their name (SPEC-character-everywhere.md, Luke 2026-12-05:
 * "Board, replies, USERS", "Still portrait"). One frame of the strip their own browser baked from their hand-built
 * character, drawn through `CharacterSprite`: nothing here draws. Pointing at it plays today's greeting once (`daily.ts`:
 * the same for everyone that Stockholm day; Luke: "Plays today's greeting"), then it is still again (never under reduced
 * motion); pressing it opens their profile, as the name does.
 *
 * The square is reserved while the character is read, so the line does not jump when it lands; the picture itself is
 * fetched only once the square is near the screen. Nobody shown: nothing, except on the owner's own name, where a dotted
 * MAKE YOURS opens the character workbench (Luke: "A nudge to the owner only").
 */
export default function CharacterPortrait({ author, size = 28 }: { author: ForumAuthor; size?: number }) {
  const person = author.id;
  const shown = usePortrait(person);
  const auth = useOptionalAuth();
  const own = person !== null && auth?.user?.id === person;

  if (person === null || shown === false) return null;
  if (shown === null) return own ? <MakeYours person={person} size={size} /> : null;

  return (
    <Link
      href={`/profile/${encodeURIComponent(person)}`}
      tabIndex={-1}
      aria-hidden="true"
      title={`Open ${authorLabel(author)}'s public profile`}
      data-explain="Their character, a still from the one they built. Pointing at it plays today's greeting once, the same for everyone that day; pressing it opens their profile."
      data-portrait={shown === undefined ? 'reading' : 'shown'}
      data-portrait-of={person}
      className="relative inline-block shrink-0 overflow-hidden align-middle"
      style={{ width: size, height: size }}
    >
      {shown === undefined ? null : <PortraitFrame person={person} stripUrl={shown.stripUrl} sheet={shown.sheet} size={size} />}
    </Link>
  );
}

function PortraitFrame({ person, stripUrl, sheet, size }: { person: string; stripUrl: string; sheet: unknown; size: number }) {
  const box = useRef<HTMLSpanElement>(null);
  const ownStop = useRef<(() => void) | null>(null);
  // A browser that cannot watch the screen draws at once.
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined');
  const [play, setPlay] = useState<{ motion: MotionId; tick: number } | null>(null);
  const reduced = useReducedMotion();
  const frame = stillFrame(sheet);
  const today = frame === null ? null : dailyFor(person, new Date(), (motion) => frame.sheet.motions[motion] !== undefined);
  const drawn = frame !== null;

  // A greeting still playing when the portrait goes (a page change, a row scrolled away) stops with it.
  useEffect(() => () => ownStop.current?.(), []);

  // The strip is fetched only once the square comes near the screen.
  useEffect(() => {
    const element = box.current;
    if (element === null || near) return;
    const watch = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setNear(true);
    }, { rootMargin: '200px' });
    watch.observe(element);
    return () => watch.disconnect();
    // `drawn`: a sheet that becomes readable later mounts the square, and the watch starts then.
  }, [near, drawn]);

  if (frame === null || today === null) return null;
  const fit = portraitFit(frame.sheet, size);

  function greet() {
    if (reduced || play !== null || frame === null) return;
    // Worked out at the moment of pointing, so a page left open over Stockholm's midnight plays the new day's.
    const greeting = dailyFor(person, new Date(), (motion) => frame.sheet.motions[motion] !== undefined).motion;
    const motion = frame.sheet.motions[greeting];
    if (motion === undefined || motion.ticks.length === 0) return;
    stopPlaying?.();
    let tick = 0;
    setPlay({ motion: greeting, tick });
    const timer = window.setInterval(() => {
      tick += 1;
      if (tick >= motion.ticks.length) stop();
      else setPlay({ motion: greeting, tick });
    }, 1000 / frame.sheet.fps);
    const stop = () => {
      window.clearInterval(timer);
      setPlay(null);
      if (stopPlaying === stop) stopPlaying = null;
      if (ownStop.current === stop) ownStop.current = null;
    };
    stopPlaying = stop;
    ownStop.current = stop;
  }

  return (
    <span
      ref={box}
      className="absolute inset-0"
      onPointerEnter={greet}
      data-greeting={today.motion}
      data-playing={play === null ? undefined : play.motion}
    >
      {near ? (
        <span className="absolute" style={{ left: fit.left, top: fit.top }}>
          <CharacterSprite
            stripUrl={stripUrl}
            sheet={frame.sheet}
            motion={play?.motion ?? frame.motion}
            tick={play?.tick ?? 0}
            dir={1}
            scale={fit.scale}
          />
        </span>
      ) : null}
    </span>
  );
}

function MakeYours({ person, size }: { person: string; size: number }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-portrait="make-yours"
        data-portrait-of={person}
        title="Make a character to show beside your name: only you see this"
        data-explain="Opens your character workbench, so a picture of a character you build shows beside your name on posts, replies and USERS. Only you see this nudge; others see nothing here until you show one."
        className="hit inline-flex shrink-0 items-center border border-dotted border-ink px-1 text-label font-bold text-ink hover:bg-ice"
        style={{ height: size }}
      >
        MAKE YOURS
      </button>
      {open ? <ProfileCustomiserWindow userId={person} startTab="character" onClose={() => setOpen(false)} /> : null}
    </>
  );
}
