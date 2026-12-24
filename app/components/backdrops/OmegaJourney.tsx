'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { endWebHere, webHere } from '../../lib/backdrops/cyclical/web-door';
import { acrossWords, journeyAsked, SAID, WEB, type WebSays } from '../../lib/backdrops/cyclical/web-words';
import { marksNow, subscribeToMarks } from '../../lib/backdrops/marks';
import { fireBackdropAction } from '../../lib/backdrops/runtime';
import { backdropState, subscribeToBackdrop } from '../../lib/ui/backdrop-slot';
import { siteHidden } from '../../lib/ui/site-hidden';

/**
 * THE WEB IN DEPTH (`../../lib/backdrops/cyclical/web-journey.ts`) on the page: its switch, the right button, and its few words. Off, this is nothing at all.
 * The windows step aside as they do for the block. No keys, no counts: the two lines at the shape, each once, and how wide the picture is once one is in the room.
 */
const send = (action: string) => fireBackdropAction('cyclical', action);
const noAsk = () => () => undefined;
let wantedOnce = false;
const asked = () => (wantedOnce ||= journeyAsked(window.location.search));
const isStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** How often the switch is said again until the sky answers, and how long each of the two lines stands. */
const AGAIN_MS = 700;
const LINE_MS = 6000;

export default function OmegaJourney() {
  const wanted = useSyncExternalStore(noAsk, asked, () => false);
  const id = useSyncExternalStore(subscribeToBackdrop, backdropState, () => null)?.id ?? null;
  return wanted && id === 'cyclical' ? <Journey /> : null;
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
    const bare = (event: Event) => event.target === document.body || event.target === document.documentElement || (event.target instanceof Element && event.target.closest('button, a, input, textarea, select, [role="dialog"]') === null);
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

  // The two lines, once each, the first time the shape is there.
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
