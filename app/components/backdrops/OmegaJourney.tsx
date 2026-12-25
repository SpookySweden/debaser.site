'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { endWebHere, webHere } from '../../lib/backdrops/cyclical/web-door';
import { towardWaits } from '../../lib/backdrops/cyclical/toward-door';
import { TOWARD_SAYS, towardAsked } from '../../lib/backdrops/cyclical/toward-words';
import { underWaits } from '../../lib/backdrops/cyclical/under-door';
import { SAYS, underAsked } from '../../lib/backdrops/cyclical/under-words';
import { acrossWords, journeyAsked, LIFE_ON, lifeAsked, outAsked, ROLL, SAID, SAID_LAST, WEB, type WebSays } from '../../lib/backdrops/cyclical/web-words';
import { marksNow, subscribeToMarks } from '../../lib/backdrops/marks';
import { fireBackdropAction } from '../../lib/backdrops/runtime';
import { backdropState, subscribeToBackdrop } from '../../lib/ui/backdrop-slot';
import { siteHidden } from '../../lib/ui/site-hidden';

/**
 * THE WEB IN DEPTH (`../../lib/backdrops/cyclical/web-journey.ts`) on the page: its switch, the right button, and its few words. Off, this is nothing at all.
 * The windows step aside as they do for the block. No keys, no counts: the one line at the shape, once, and how wide the picture is once one is in the room.
 *
 * And ONE MORE ROLL OUT (`out-journey.ts`), past the whole map: `OneMoreRoll` below. At the map it does nothing but say that it is wanted.
 */
const send = (action: string) => fireBackdropAction('cyclical', action);
const noAsk = () => () => undefined;
let wantedOnce = false;
const asked = () => (wantedOnce ||= journeyAsked(window.location.search));
let outOnce = false;
const askedOut = () => (outOnce ||= outAsked(window.location.search));
let lifeOnce = false;
const askedLife = () => (lifeOnce ||= lifeAsked(window.location.search));
let underOnce = false;
let towardOnce = false;
const askedToward = () => (towardOnce ||= towardAsked(window.location.search));
// (The way to one galaxy runs through its web: that is on with it.)
const askedUnder = () => (underOnce ||= underAsked(window.location.search) || askedToward());
const isStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** How often the switch is said again until the sky answers, and how long the line stands. */
const AGAIN_MS = 700;
const LINE_MS = 6000;

export default function OmegaJourney() {
  const wanted = useSyncExternalStore(noAsk, asked, () => false);
  const id = useSyncExternalStore(subscribeToBackdrop, backdropState, () => null)?.id ?? null;
  const outs = useSyncExternalStore(noAsk, askedOut, () => false);
  const under = useSyncExternalStore(noAsk, askedUnder, () => false);
  const toward = useSyncExternalStore(noAsk, askedToward, () => false);
  if (id !== 'cyclical') return null;
  return (
    <>
      {under ? <IntoTheRope /> : null}
      {toward ? <TowardOne /> : null}
      {wanted ? <Journey /> : outs ? <OneMoreRoll /> : null}
    </>
  );
}

/** INTO THE ROPE (`under-pane.ts`): the web lies under the map where one rolls in. It has no words and no hands of its own: all there is here is its switch. */
function IntoTheRope() {
  useEffect(() => {
    let said = 0;
    const tick = () => {
      // (The sky may still be starting, or start again: it is told again now and then. With motion off every word brings a picture, so only till there is something to see.)
      if (isStill() ? said < 4 || underWaits() : said < 6 || said % 8 === 0) send(SAYS.on);
      said += 1;
    };
    tick();
    const timer = window.setInterval(tick, AGAIN_MS);
    return () => {
      window.clearInterval(timer);
      send(SAYS.off);
    };
  }, []);
  return null;
}

/** FROM THE ROPE TO ONE GALAXY (`toward-door.ts`): the wheel goes on past the map. Its switch, and nothing else here, as INTO THE ROPE's. */
function TowardOne() {
  useEffect(() => {
    let said = 0;
    const tick = () => {
      if (isStill() ? said < 4 || towardWaits() : said < 6 || said % 8 === 0) send(TOWARD_SAYS.on);
      said += 1;
    };
    tick();
    const timer = window.setInterval(tick, AGAIN_MS);
    return () => {
      window.clearInterval(timer);
      send(TOWARD_SAYS.off);
    };
  }, []);
  return null;
}

/** On the bare sky, and on nothing one could press. */
const bare = (event: Event) => event.target === document.body || event.target === document.documentElement || (event.target instanceof Element && event.target.closest('button, a, input, textarea, select, [role="dialog"]') === null);

/** Past the whole map the left button slides what one looks at and the right one turns it; the windows and the bars step aside while one is out there, as they do for the block, and the only words are the one line at the shape, once. */
function OneMoreRoll() {
  const marks = useSyncExternalStore(subscribeToMarks, marksNow, () => null);
  const [here, setHere] = useState<WebSays | null>(null);
  const says = marks?.web ?? here;
  const away = says !== null;
  useEffect(() => {
    let said = 0;
    const tick = () => {
      // (The sky may still be starting, or start again: it is told again now and then. With motion off every word brings a picture, so only a few times.)
      if (isStill() ? said < 4 : said < 6 || said % 8 === 0) {
        if (askedLife()) send(LIFE_ON);
        send(ROLL.on);
      }
      said += 1;
      if (!isStill()) return;
      if (webHere()?.view === 'wait') send(ROLL.look);
      setHere(webHere());
    };
    tick();
    const timer = window.setInterval(tick, AGAIN_MS);
    return () => {
      window.clearInterval(timer);
      send(ROLL.off);
      endWebHere();
    };
  }, []);

  useEffect(() => {
    if (!away) return;
    const root = document.documentElement;
    // (The corner's words are the map's. The sky holds the map where it stood while the bars are gone: `out-journey.ts`.)
    for (const name of ['data-web-depth', 'data-sandbox', 'data-site-hidden']) root.setAttribute(name, 'on');
    let last: { x: number; y: number; id: number; turns: boolean } | null = null;
    const down = (event: PointerEvent) => {
      if ((event.button !== 0 && event.button !== 2) || last !== null || !bare(event)) return;
      last = { x: event.clientX, y: event.clientY, id: event.pointerId, turns: event.button === 2 };
      send(`${ROLL.hold} 0.5 0.5`);
    };
    const move = (event: PointerEvent) => {
      if (last === null || event.pointerId !== last.id) return;
      const dx = (event.clientX - last.x) / window.innerWidth;
      const dy = (event.clientY - last.y) / window.innerHeight;
      if (dx === 0 && dy === 0) return;
      last = { ...last, x: event.clientX, y: event.clientY };
      send(`${last.turns ? ROLL.turn : ROLL.slide} ${dx} ${dy}`);
    };
    const up = () => {
      if (last !== null) send(ROLL.let);
      last = null;
    };
    const menu = (event: Event) => {
      if (bare(event)) event.preventDefault();
    };
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('blur', up);
    window.addEventListener('contextmenu', menu);
    return () => {
      up();
      root.removeAttribute('data-web-depth');
      root.removeAttribute('data-sandbox');
      if (!siteHidden()) root.removeAttribute('data-site-hidden');
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('blur', up);
      window.removeEventListener('contextmenu', menu);
    };
  }, [away]);

  const atShape = says?.view === 'shape';
  const [line, setLine] = useState(0);
  useEffect(() => {
    if (!atShape || line >= SAID.length) return;
    const timer = window.setTimeout(() => setLine((n) => n + 1), LINE_MS);
    return () => window.clearTimeout(timer);
  }, [atShape, line]);
  const atLast = says?.view === 'last';
  const [lastSaid, setLastSaid] = useState(false);
  useEffect(() => {
    if (!atLast || lastSaid) return;
    const timer = window.setTimeout(() => setLastSaid(true), LINE_MS);
    return () => window.clearTimeout(timer);
  }, [atLast, lastSaid]);
  const words = atShape && line < SAID.length ? SAID[line] : atLast && !lastSaid ? SAID_LAST : '';
  // (Where one is, for a page that is looked at by a machine: it says nothing to anybody.)
  return (
    <div className="pointer-events-none fixed bottom-4 left-4 z-sky-label font-strong text-4xl text-ink-bar" data-omega-journey={says?.view ?? 'map'} data-sandbox-keep="" aria-live="polite">
      {words}
    </div>
  );
}

function Journey() {
  const marks = useSyncExternalStore(subscribeToMarks, marksNow, () => null);
  const [here, setHere] = useState<WebSays | null>(null);
  const says = marks?.web ?? here;
  const answered = useRef(false);
  useEffect(() => {
    answered.current = says !== null;
  }, [says]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-site-hidden', 'on');
    root.setAttribute('data-sandbox', 'on');
    // (The corner's words are the map's: a width and a click that are not so here.)
    root.setAttribute('data-web-depth', 'on');
    const tick = () => {
      if (!answered.current || isStill()) send(WEB.on);
      if (!isStill()) return;
      // (A still sky is asked for its picture again until the web is there.)
      if (webHere()?.view === 'wait') send(WEB.look);
      setHere(webHere());
    };
    tick();
    const timer = window.setInterval(tick, AGAIN_MS);
    return () => {
      window.clearInterval(timer);
      send(WEB.off);
      endWebHere();
      root.removeAttribute('data-sandbox');
      root.removeAttribute('data-web-depth');
      if (!siteHidden()) root.removeAttribute('data-site-hidden');
    };
  }, []);

  // The right button: held on the bare sky it turns what it took hold of, with SHIFT it moves the plane that cuts.
  useEffect(() => {
    let last: { x: number; y: number; id: number } | null = null;
    const down = (event: PointerEvent) => {
      if (event.button !== 2 || !bare(event)) return;
      last = { x: event.clientX, y: event.clientY, id: event.pointerId };
      send(`${WEB.hold} ${event.clientX / window.innerWidth} ${event.clientY / window.innerHeight}`);
    };
    const move = (event: PointerEvent) => {
      if (last === null || event.pointerId !== last.id) return;
      const dx = (event.clientX - last.x) / window.innerWidth;
      const dy = (event.clientY - last.y) / window.innerHeight;
      if (dx === 0 && dy === 0) return;
      last = { ...last, x: event.clientX, y: event.clientY };
      send(event.shiftKey ? `${WEB.cut} ${-dy}` : `${WEB.turn} ${dx} ${dy}`);
    };
    const up = () => {
      if (last !== null) send(WEB.let);
      last = null;
    };
    const menu = (event: Event) => {
      if (bare(event)) event.preventDefault();
    };
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('blur', up);
    window.addEventListener('contextmenu', menu);
    return () => {
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('blur', up);
      window.removeEventListener('contextmenu', menu);
    };
  }, []);

  // The line, once, the first time the shape is there.
  const atShape = says?.view === 'shape';
  const [line, setLine] = useState(0);
  useEffect(() => {
    if (!atShape || line >= SAID.length) return;
    const timer = window.setTimeout(() => setLine((n) => n + 1), LINE_MS);
    return () => window.clearTimeout(timer);
  }, [atShape, line]);
  const words = atShape && line < SAID.length ? SAID[line] : says?.view === 'wait' ? 'GATHERING THE WEB' : says?.view === 'room' ? acrossWords(says.across) : '';
  if (words === '') return null;
  return (
    <div className="pointer-events-none fixed bottom-4 left-4 z-sky-label font-strong text-4xl text-ink-bar" data-omega-journey={says?.view} data-sandbox-keep="" aria-live="polite">
      {words}
    </div>
  );
}
