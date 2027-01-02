'use client';

import { AppRouterContext, type AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { discAddress, DISC_ROOT, isDiscPath } from '../../lib/disc/address';
import { DiscEngine, type DiscInks } from '../../lib/disc/engine';
import { aliveNever, discAlive } from '../../lib/disc/alive';
import { buzz, feelNotch, wakeFeel } from '../../lib/disc/feel';
import { nameOf, SIDES, spotOf, type DiscSpot } from '../../lib/disc/places';
import { discRoute, followDiscRoute, goBack, goDeck, goDisc, subscribeToDiscRoute } from '../../lib/disc/route';
import { scratch } from '../../lib/disc/scratch';
import type { Ink } from '../../lib/disc/vinyl';
import { guardedBack, guardedGo, leaveGuarded } from '../../lib/phone/leave-guard';
import { phoneHref } from '../../lib/phone/phone-href';
import '../../lib/phone/sign-in-landing';
import { registerAsleepWorker } from '../../lib/shell/asleep-worker';
import { isAppleSound } from '../../lib/audio/apple-song';
import { SongName } from '../AppleSong';
import { useMusicPlayer } from '../MusicPlayerProvider';
import PhoneCommsBanner from '../phone/PhoneCommsBanner';
import PhonePrivacyFirstLook from '../phone/PhonePrivacyFirstLook';
import PhoneShellHookups from '../phone/PhoneShellHookups';
import PhoneVideoDock from '../phone/PhoneVideoDock';
import PhoneWindowBridge from '../phone/PhoneWindowBridge';
import DiscFace, { DiscWaiting } from './DiscFace';
import { DiscHomeContext } from './DiscFoot';
import DiscHead from './DiscHead';
import DiscPage, { DiscScreenFrame } from './DiscPage';
import DiscSky from './sky/DiscSky';
import { useScratch } from './use-scratch';
import { useSongCover } from './use-song-cover';

/** Set once somebody has turned the record in this browser: it need not show them any more that it turns. */
const TURNED_KEY = 'debaser.disc.turned.v1';
/** When it nudges itself, for somebody who has not. */
const NUDGE_MS = [1500, 4200, 9000];

/** Set once somebody has come back to the record from inside a place: the head need not show them any more that it can be pulled. */
const RETURNED_KEY = 'debaser.disc.returned.v1';
const DIP_MS = 1400;

/** How long the record rests on a place before its page is made ready behind it. */
const WARM_MS = 260;

/** How long a flick that could go nowhere says why. */
const STUCK_MS = 2200;

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** The page lying on the record: whose place, which address, and a key that changes only when it must be made anew. */
type Laid = { spot: DiscSpot; path: string; search: string; key: string };

function laidAt(path: string, search: string, before: DiscSpot | null): Laid {
  const spot = spotOf(path, search, before) ?? before ?? { side: 0, place: 0, part: 0 };
  return { spot, path, search, key: `${path}${search}` };
}

/** The address a place opens at: where it was left, or its first part. */
function partAddress(spot: DiscSpot): { path: string; search: string } {
  const [path, search] = SIDES[spot.side][spot.place].parts[spot.part].at.split('?');
  return { path, search: search === undefined ? '' : `?${search}` };
}

const toInk = (written: string): Ink | null => {
  const found = /^#([0-9a-f]{6})$/i.exec(written.trim());
  if (found === null) return null;
  const n = Number.parseInt(found[1], 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** The theme's inks as it wears them now. */
function readInks(side: 0 | 1): DiscInks {
  const root = document.documentElement;
  const read = window.getComputedStyle(root);
  const ink = (name: string, other: Ink): Ink => toInk(read.getPropertyValue(name)) ?? other;
  const light = root.dataset.scheme === 'light';
  const paper = ink('--color-paper', [0, 0, 0]);
  return {
    paper,
    vinyl: ink('--dye-black', [0, 0, 0]),
    hot: ink('--dye-white', [1, 1, 1]),
    places: SIDES[side].map((place) => {
      const dye = ink((light ? place.bright : place.dark).name, [1, 1, 1]);
      return { field: light ? dye : paper, light: dye };
    }),
  };
}

function subscribeToScheme(tell: () => void) {
  const watch = new MutationObserver(tell);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-scheme', 'style'] });
  return () => watch.disconnect();
}
const themeNow = () => `${document.documentElement.dataset.theme ?? ''}:${document.documentElement.dataset.scheme ?? ''}`;

function subscribeToStill(tell: () => void) {
  const asks = window.matchMedia('(prefers-reduced-motion: reduce)');
  asks.addEventListener('change', tell);
  return () => asks.removeEventListener('change', tell);
}
const stillNow = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The keyboard takes at least this much of a phone's height (a browser's own bars coming and going take less). */
const KEYBOARD_PX = 150;

/** True while the keyboard is up over a field: the row of parts and the keys step aside, as /m's foot does. */
function useKeyboard(): boolean {
  const [up, setUp] = useState(false);
  useEffect(() => {
    const view = window.visualViewport;
    let tallest = { w: 0, h: 0 };
    const look = () => {
      const h = view?.height ?? window.innerHeight;
      const w = window.innerWidth;
      tallest = w === tallest.w ? { w, h: Math.max(h, tallest.h) } : { w, h };
      const on = document.activeElement;
      const field = on instanceof HTMLElement && (on.isContentEditable || /^(INPUT|TEXTAREA)$/.test(on.tagName));
      setUp(field && tallest.h - h > KEYBOARD_PX);
    };
    look();
    view?.addEventListener('resize', look);
    window.addEventListener('resize', look);
    document.addEventListener('focusin', look);
    document.addEventListener('focusout', look);
    return () => {
      view?.removeEventListener('resize', look);
      window.removeEventListener('resize', look);
      document.removeEventListener('focusin', look);
      document.removeEventListener('focusout', look);
    };
  }, []);
  return up;
}

/**
 * THE DISC (docs/disc.md): the whole phone site as one record. This component holds what the record is showing and hands
 * the moving of it to the engine (`app/lib/disc/engine.ts`): while a finger is down nothing here is drawn again.
 *
 * `first` is the address the server was asked for, so the first drawing already names the right place.
 */
export default function DiscShell({ first }: { first: { path: string; search: string } }) {
  const nextRouter = useRouter();
  const theme = useSyncExternalStore(subscribeToScheme, themeNow, () => ':');
  const light = theme.endsWith(':light');
  const still = useSyncExternalStore(subscribeToStill, stillNow, () => false);
  const route = useSyncExternalStore(subscribeToDiscRoute, discRoute, () => null);
  const path = route?.path ?? first.path;
  const search = route?.search ?? first.search;
  const open = path !== '/';

  const [side, setSide] = useState<0 | 1>(() => spotOf(first.path, first.search)?.side ?? 0);
  const [turned, setTurned] = useState(() => ({ place: spotOf(first.path, first.search)?.place ?? 0, moving: false }));
  const [laid, setLaid] = useState<Laid | null>(() => (first.path === '/' ? null : laidAt(first.path, first.search, null)));
  const [engine, setEngine] = useState<DiscEngine | null>(null);
  const [hint, setHint] = useState(false);
  /** Why a flick has just gone nowhere. */
  const [stuck, setStuck] = useState<{ why: 'theirs' | 'alone' } | null>(null);
  const keyboard = useKeyboard();
  const alive = useSyncExternalStore(aliveNever, discAlive, () => false);
  const firstKey = `${first.path}${first.search}`;
  const places = SIDES[side];
  const place = places[turned.place];

  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const names = useRef<(HTMLAnchorElement | null)[]>([]);
  const hub = useRef<HTMLDivElement>(null);
  const turning = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLElement>(null);
  /** Where each place was left, by its key. */
  const left = useRef(new Map<string, { path: string; search: string }>());
  const now = useRef({ side, laid, open, turnedPlace: turned.place });
  useIsomorphicLayoutEffect(() => {
    now.current = { side, laid, open, turnedPlace: turned.place };
  });

  // ---------------------------------------------------------------------------------- going somewhere

  /** An address of the phone layout (or a desktop one it has a screen for), on the record. False: not one of ours. */
  const take = useCallback((href: string, kind: 'push' | 'replace' = 'push'): boolean => {
    const here = window.location.href;
    const url = new URL(href, here);
    if (url.origin !== window.location.origin) return false;
    if (isDiscPath(url.pathname)) {
      goDisc(`${url.pathname.slice(DISC_ROOT.length) || '/'}${url.search}${url.hash}`, kind);
      return true;
    }
    const phone = phoneHref(href, here) ?? `${url.pathname}${url.search}${url.hash}`;
    const to = discAddress(phone);
    if (to === null) return false;
    goDisc(to.slice(DISC_ROOT.length) || '/', kind);
    return true;
  }, []);

  const router = useMemo<AppRouterInstance>(
    () => ({
      ...nextRouter,
      push: (href, options) => void (take(href) || nextRouter.push(href, options)),
      replace: (href, options) => void (take(href, 'replace') || nextRouter.replace(href, options)),
      back: goBack,
      prefetch: () => undefined,
    }),
    [nextRouter, take],
  );

  /** What the record would open now: the page already laid on it when it is this place's, else where the place was left. */
  const opening = useCallback((index?: number): { path: string; search: string } => {
    const { side: onSide, laid: on, turnedPlace } = now.current;
    const which = index ?? turnedPlace;
    if (on !== null && on.spot.side === onSide && on.spot.place === which) return on;
    return left.current.get(SIDES[onSide][which].key) ?? partAddress({ side: onSide, place: which, part: 0 });
  }, []);

  const player = useMusicPlayer();
  useEffect(() => {
    if (stuck === null) return;
    const timer = window.setTimeout(() => setStuck(null), STUCK_MS);
    return () => window.clearTimeout(timer);
  }, [stuck]);

  // ---------------------------------------------------------------------------------- the engine

  const calls = useRef({ flick: (_: -1 | 1): boolean => false, place: (_: number, __: boolean) => {}, part: (_: number) => {}, opened: () => {}, closed: () => {}, edge: () => {} });
  useIsomorphicLayoutEffect(() => {
    calls.current = {
      flick: (way) => {
        if (player.track === undefined) return false;
        const why = scratch.slips ? 'theirs' : player.queue.length < 2 && player.upNext.length === 0 ? 'alone' : null;
        setStuck(why === null ? null : { why });
        if (why !== null) return false;
        (way === 1 ? player.next : player.previous)();
        return true;
      },
      place: (index, moving) => {
        now.current.turnedPlace = index;
        setTurned((before) => (before.place === index && before.moving === moving ? before : { place: index, moving }));
      },
      part: (index) => {
        const on = now.current.laid;
        if (on === null || !now.current.open || on.spot.part === index) return;
        const to = partAddress({ ...on.spot, part: index });
        const go = () => goDisc(`${to.path}${to.search}`, 'replace');
        if (leaveGuarded()) {
          // Somebody's live room is hosted here: it asks first who hosts next, and the page stays until that is answered.
          engine?.turnPart(on.spot.part);
          guardedGo({ ...router, push: go, replace: go }, '');
        } else go();
      },
      opened: () => {
        if (now.current.open) return;
        const to = opening();
        goDisc(`${to.path}${to.search}`);
      },
      closed: () => {
        if (!now.current.open) return;
        if (leaveGuarded()) {
          engine?.open();
          guardedGo({ ...router, push: goDeck, replace: goDeck }, '');
        } else goDeck();
      },
      edge: () => setSide((before) => (before === 0 ? 1 : 0)),
    };
  });

  useEffect(() => {
    if (root.current === null || canvas.current === null) return;
    const unfollow = followDiscRoute();
    const from = now.current;
    const made = new DiscEngine(
      root.current,
      canvas.current,
      {
        onPlace: (index, moving) => calls.current.place(index, moving),
        onPart: (index) => calls.current.part(index),
        onOpened: () => calls.current.opened(),
        onClosed: () => calls.current.closed(),
        onEdge: () => calls.current.edge(),
        feel: feelNotch,
        wake: wakeFeel,
        ...(discAlive() ? { hand: { down: (angle: number, at: number) => void scratch.hold('deck', angle, at), move: (angle: number, at: number) => scratch.turn(angle, at), up: (at: number, flick: -1 | 0 | 1) => scratch.letGo(at, flick !== 0 && calls.current.flick(flick)) } } : {}),
      },
      stillNow(),
      { place: from.turnedPlace, part: from.laid?.spot.part ?? 0, parts: from.laid === null ? 1 : SIDES[from.laid.spot.side][from.laid.spot.place].parts.length, open: window.location.pathname !== DISC_ROOT },
    );
    setEngine(made);
    return () => {
      made.stop();
      unfollow();
      setEngine(null);
    };
  }, []);
  useEffect(registerAsleepWorker, []);

  useIsomorphicLayoutEffect(() => engine?.setStill(still), [engine, still]);
  useIsomorphicLayoutEffect(() => {
    engine?.setInks(readInks(side));
  }, [engine, side, theme]);
  useIsomorphicLayoutEffect(() => {
    if (engine === null) return;
    engine.setNames(names.current.filter((each) => each !== null));
    // The names are measured again once the site's own face has come.
    let here = true;
    void document.fonts.ready.then(() => {
      if (here) engine.setNames(names.current.filter((each) => each !== null));
    });
    return () => {
      here = false;
    };
  }, [engine, side]);

  // ---------------------------------------------------------------------------------- the address leads

  // The address changed: the page that belongs to it is laid on the record. An address a screen wrote for itself (a search
  // typed in MEDIA) keeps that screen and its place on the dial.
  const [seen, setSeen] = useState(route);
  if (route !== seen) {
    setSeen(route);
    if (route !== null && route.path !== '/') {
      const next = laidAt(route.path, route.search, laid?.spot ?? null);
      const same = laid !== null && (route.how === 'inner' || next.key === laid.key);
      // (Its page stays where it lies, so the screen is not made anew under the hand that typed.)
      setLaid(same ? { ...next, spot: laid.spot, key: laid.key } : next);
      if (!same && next.spot.side !== side) setSide(next.spot.side);
    }
  }

  const spot = laid?.spot ?? null;
  const shownPlace = spot !== null && open ? SIDES[spot.side][spot.place] : place;
  const shownName = laid !== null && open ? nameOf(shownPlace, laid.path) : shownPlace.label;
  // (Another name on the same place is another width.)
  useIsomorphicLayoutEffect(() => engine?.setNames(names.current.filter((each) => each !== null)), [engine, shownName]);

  useEffect(() => {
    // Somebody's room is not come back to unasked: once it is left, ROOM opens on its own first part.
    if (laid !== null && !laid.path.startsWith('/room/')) left.current.set(SIDES[laid.spot.side][laid.spot.place].key, { path: laid.path, search: laid.search });
  }, [laid]);

  const labelsOf = laid !== null ? SIDES[laid.spot.side][laid.spot.place] : place;
  useIsomorphicLayoutEffect(() => {
    if (engine === null || hub.current === null || turning.current === null || head.current === null) return;
    engine.setHub(hub.current, turning.current, head.current);
  }, [engine]);

  useIsomorphicLayoutEffect(() => {
    if (engine === null) return;
    if (open && spot !== null) {
      // Opened from an address (a link, back): the record turns to it while it comes near.
      engine.turnTo(spot.place, engine.o > 0.5);
      engine.setParts(SIDES[spot.side][spot.place].parts.length, spot.part);
      engine.open();
    } else engine.close();
  }, [engine, open, spot]);
  useEffect(() => engine?.lookTop(), [engine, open, laid]);
  useIsomorphicLayoutEffect(() => {
    // Gone home by a key: the keyboard goes on with the record, not with nothing.
    if (!open && head.current?.contains(document.activeElement) === true) root.current?.focus({ preventScroll: true });
  }, [open]);

  // The first time inside a place: its head dips once, to show that the record is right behind it.
  const wasOpen = useRef(open);
  useEffect(() => {
    const back = wasOpen.current && !open;
    wasOpen.current = open;
    try {
      if (back) window.localStorage.setItem(RETURNED_KEY, '1');
      if (engine === null || !open || window.localStorage.getItem(RETURNED_KEY) !== null) return;
    } catch {
      return;
    }
    const timer = window.setTimeout(() => engine.dip(), DIP_MS);
    return () => window.clearTimeout(timer);
  }, [engine, open]);

  useEffect(() => {
    document.title = `${open ? shownName : 'THE DISC'} | DEBASER`;
  }, [open, shownName]);

  // At rest on a place: its page is made ready behind the record, so that opening it shows it at once.
  // (Never in the place of a room one is in: looking at another place on the record is not leaving it.)
  const inRoom = laid?.path.startsWith('/room') === true;
  const turnedKey = place.key;
  const laidKey = spot === null ? null : SIDES[spot.side][spot.place].key;
  useEffect(() => {
    if (engine === null || open || inRoom || turned.moving || laidKey === turnedKey) return;
    const timer = window.setTimeout(() => {
      if (!place.warm || leaveGuarded()) return;
      const to = left.current.get(place.key) ?? partAddress({ side, place: turned.place, part: 0 });
      const next = laidAt(to.path, to.search, { side, place: turned.place, part: 0 });
      engine.setParts(place.parts.length, next.spot.part, true);
      setLaid(next);
    }, WARM_MS);
    return () => window.clearTimeout(timer);
  }, [engine, open, inRoom, turned, laidKey, turnedKey, place, side]);

  // Somebody new to it: it says that it turns, and gives itself a small push now and then until they have turned it.
  useEffect(() => {
    if (engine === null || open) return;
    try {
      if (window.localStorage.getItem(TURNED_KEY) !== null) return;
    } catch {
      return;
    }
    const show = window.setTimeout(() => setHint(true), 0);
    const pushes = NUDGE_MS.map((ms) => window.setTimeout(() => engine.nudge(), ms));
    return () => [show, ...pushes].forEach((timer) => window.clearTimeout(timer));
  }, [engine, open]);
  const turnedFrom = useRef(turned.place);
  useEffect(() => {
    if (turned.place === turnedFrom.current) return;
    turnedFrom.current = turned.place;
    const told = window.setTimeout(() => setHint(false), 0);
    try {
      window.localStorage.setItem(TURNED_KEY, '1');
    } catch {
      // Shown again next time.
    }
    return () => window.clearTimeout(told);
  }, [turned.place]);

  // ---------------------------------------------------------------------------------- music

  const cover = useSongCover(player.track);
  useEffect(() => engine?.setMusic(player.playing), [engine, player.playing]);
  const onScratch = useCallback((state: string, from: string | null) => {
    if (root.current === null) return;
    root.current.dataset.scratch = state;
    if (from !== null) root.current.dataset.scratchFrom = from;
  }, []);
  useScratch(alive, onScratch, buzz);

  // ---------------------------------------------------------------------------------- presses

  const plain = (event: React.MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

  /** Any link of a screen that names a phone address (or a desktop one with a phone screen) opens on the record. */
  const catchLink = (event: React.MouseEvent) => {
    if (event.defaultPrevented || !plain(event)) return;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!(link instanceof HTMLAnchorElement) || link.hasAttribute('download') || (link.target !== '' && link.target !== '_self')) return;
    if (link.dataset.discKey !== undefined) return;
    // A jump within the page is the browser's; and a live room's host is asked first (guardLinks holds the press, then lets it go).
    if ((link.getAttribute('href') ?? '').startsWith('#') || leaveGuarded()) return;
    if (take(link.getAttribute('href') ?? '')) event.preventDefault();
  };

  const pressName = (event: React.MouseEvent, index: number) => {
    if (!plain(event)) return;
    event.preventDefault();
    if (engine === null) return;
    if (open) {
      engine.close();
      return;
    }
    // A finger turns to it and then opens it; a keyboard or a screen reader goes straight there.
    if (index === engine.place) engine.open();
    else if (event.detail !== 0) engine.turnTo(index);
    else {
      const to = opening(index);
      goDisc(`${to.path}${to.search}`);
    }
  };

  // On a post, a letter, a book: an address below its part's own.
  const deeper = laid !== null && laid.path !== partAddress(laid.spot).path;

  const pressPart = (event: React.MouseEvent, index: number) => {
    if (!plain(event)) return;
    event.preventDefault();
    if (spot === null || engine === null) return;
    if (index !== spot.part) engine.turnPart(index);
    else if (deeper) {
      // On a post or a letter, the part's own name leads back to the part; on the part itself, up to its first line.
      const top = partAddress(spot);
      goDisc(`${top.path}${top.search}`);
    } else root.current?.querySelector('.disc-page[data-up]')?.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
  };

  const pressVinyl = (event: React.MouseEvent) => {
    if (engine === null || open || event.target !== event.currentTarget) return;
    const box = event.currentTarget.getBoundingClientRect();
    const at = engine.layout;
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    // (Each place a record of its own: the record is for what plays, and has its keys at the foot.)
    if (alive || Math.hypot(x - at.cx, y - at.cy) > at.R * 1.02) return;
    engine.turnBy(x < at.cx ? -1 : 1);
  };

  const keys = (event: React.KeyboardEvent) => {
    if (engine === null || event.altKey || event.ctrlKey || event.metaKey) return;
    const inField = event.target instanceof HTMLElement && (event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName));
    const onParts = event.target instanceof Element && event.target.closest('[data-disc-parts]') !== null;
    if (inField || (open && !onParts)) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      engine.turnBy(event.key === 'ArrowRight' ? 1 : -1);
    } else if (event.key === 'Enter' && event.target === root.current) engine.open();
  };

  // Escape brings the record back from anywhere on a page, unless something lies over the page or a field is being typed in: then it is theirs.
  useEffect(() => {
    if (engine === null || !open) return;
    const pressed = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || document.fullscreenElement !== null) return;
      const on = event.target instanceof HTMLElement ? event.target : null;
      if (on !== null && (on.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(on.tagName))) return;
      const over = document.querySelectorAll('[role="dialog"], [role="menu"], [role="listbox"], [popover]:popover-open');
      if ([...over].some((each) => each.checkVisibility({ visibilityProperty: true, opacityProperty: true }))) return;
      engine.close();
    };
    // Before anybody else hears it: what it closes would be gone by the time we looked.
    window.addEventListener('keydown', pressed, { capture: true });
    return () => window.removeEventListener('keydown', pressed, { capture: true });
  }, [engine, open]);

  const goHome = useCallback(() => engine?.close(), [engine]);
  // The song's own page has its own PLAY and PAUSE.
  const onPlaying = open && shownPlace.key === 'music' && spot?.part === 0;
  // While the record is only being pulled near, the page lying on it may still be another place's: that one stays out of sight.
  const lies = spot !== null && SIDES[spot.side][spot.place].key === shownPlace.key;
  const song = player.track !== undefined && !onPlaying ? { title: player.track.title, src: player.track.src, playing: player.playing, toggle: player.toggle } : null;
  const dye = light ? shownPlace.bright : shownPlace.dark;
  const style = { '--disc-dye': `var(${dye.name})`, '--disc-on-dye': `var(--dye-${dye.ink})`, '--disc-rim-dye': `var(${shownPlace.dark.name})` } as React.CSSProperties;

  return (
    <AppRouterContext.Provider value={router}>
      <div ref={root} className="disc-root" style={style} tabIndex={-1} data-ready={engine !== null || undefined} data-keyboard={keyboard || undefined} data-row={shownPlace.parts.length > 1 || undefined} data-apple={(song !== null && isAppleSound(song.src)) || undefined} data-near={first.path === '/' ? 'deck' : 'open'} onClickCapture={catchLink} onClick={pressVinyl} onKeyDown={keys} data-disc data-alive={alive || undefined} data-explain={alive ? 'Swipe the words for the next record. A hand on the record scratches what plays, and a flick goes to the next or the one before.' : 'The record: turn it with a finger, or press its left or right side to turn it one place.'}>
        <canvas ref={canvas} className="disc-vinyl" aria-hidden="true" />
        <DiscSky engine={engine} place={place} theme={theme} still={still} open={open} />

        {!open && side === 0 ? <DiscWaiting here={place.key} onTurn={(key) => engine?.turnTo(SIDES[0].findIndex((each) => each.key === key))} onSignIn={() => goDisc('/account')} /> : null}
        <DiscFace place={place} shown={!open && (hint || !turned.moving)} hint={hint} alive={alive} />
        {alive && !open ? (
          <p className="disc-crate" aria-hidden="true">
            {places.map((each, index) => (
              <i key={each.key} data-here={index === turned.place || undefined} style={{ '--disc-on': `var(${(light ? each.bright : each.dark).name})` } as React.CSSProperties} />
            ))}
          </p>
        ) : null}

        <nav aria-label={`The record, side ${side === 0 ? 'A' : 'B'}`}>
          <ul className="disc-names">
            {places.map((each, index) => {
              const ink = light ? `var(--dye-${each.bright.ink})` : `var(${each.dark.name})`;
              return (
                <li key={index}>
                  <a
                    ref={(element) => {
                      names.current[index] = element;
                    }}
                    href={`${DISC_ROOT}${each.parts[0].at}`}
                    className="disc-name"
                    style={{ '--disc-on': ink } as React.CSSProperties}
                    draggable={false}
                    data-disc-key
                    data-first={index === turned.place || undefined}
                    aria-current={index === turned.place ? 'true' : undefined}
                    aria-label={`${each.label}: ${each.words}`}
                    onClick={(event) => pressName(event, index)}
                    data-explain={`${each.words}. Opens ${each.label}.`}
                  >
                    {each.key === shownPlace.key ? shownName : each.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <DiscHead
          ref={head}
          place={shownPlace}
          part={lies ? spot.part : -1}
          deeper={deeper}
          open={open}
          song={song}
          onPart={pressPart}
          onBack={route?.pageBehind === true ? () => guardedBack(router) : null}
          onHome={goHome}
        />

        <DiscHomeContext.Provider value={goHome}>
        <main className="disc-pages" data-other={!lies || undefined} data-passing={(alive && !open && turned.moving) || undefined} inert={!open} aria-label={shownPlace.label}>
          {laid !== null
            ? labelsOf.parts.map((part, index) => (
                <DiscPage key={`${labelsOf.key}-${part.label}`} engine={engine} part={index} label={part.label} up={index === laid.spot.part} name={laid.key}>
                  {index === laid.spot.part ? <DiscScreenFrame key={laid.key} path={laid.path} search={laid.search} router={router} first={laid.key === firstKey} label={part.label} /> : undefined}
                </DiscPage>
              ))
            : null}
        </main>
        </DiscHomeContext.Provider>

        <div ref={hub} className="disc-dome" inert={open}>
          <div ref={turning} className="disc-turning" aria-hidden="true">
            {cover !== null ? (
              // The song's own picture, hotlinked as the site's cover card shows it.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover} alt="" className="disc-cover" draggable={false} referrerPolicy="no-referrer" />
            ) : null}
          </div>
          <button
            type="button"
            className="disc-hub"
            onClick={() => engine?.open()}
            aria-label={`Open ${place.label}`}
            data-disc-hub
            data-explain="Opens the place at the top of the record."
          >
            <span className="disc-hub-open">OPEN</span>
          </button>
        </div>

        {open ? null : (
          <button type="button" className="disc-key disc-key-left" onClick={() => engine?.turnOver()} data-disc-free data-disc-flip data-explain="Turns the record over: eight more places are on the other side.">
            {side === 0 ? 'SIDE B' : 'SIDE A'}
            <span>MORE PLACES</span>
          </button>
        )}
        {alive && song !== null && !open ? (
          <div className="disc-key-right disc-keys" data-disc-free>
            <p role="status" data-disc-song>
              {stuck === null ? <SongName title={song.title} src={song.src} cut /> : stuck.why === 'theirs' ? 'ONLY THEY CAN SKIP' : 'NO OTHER SONG'}
            </p>
            <button type="button" className="disc-key" onClick={() => calls.current.flick(-1)} data-disc-prev data-explain="Goes back to the song before this one.">
              PREV
            </button>
            <button type="button" className="disc-key" onClick={song.toggle} aria-label={song.playing ? `Pause ${song.title}` : `Play ${song.title}`} data-disc-play data-explain="Pauses the song that is playing, or carries on playing it from where it stopped.">
              {song.playing ? 'PAUSE' : 'PLAY'}
            </button>
            <button type="button" className="disc-key" onClick={() => calls.current.flick(1)} data-disc-next data-explain="Skips to the next song.">
              NEXT
            </button>
          </div>
        ) : null}
        {!alive && song !== null && !open ? (
          <button type="button" className="disc-key disc-key-right" onClick={song.toggle} aria-label={song.playing ? `Pause ${song.title}` : `Play ${song.title}`} data-disc-free data-disc-play data-explain="Pauses the song that is playing, or carries on playing it from where it stopped.">
            {song.playing ? 'PAUSE' : 'PLAY'}
          </button>
        ) : null}

        {!alive && song !== null && !open && isAppleSound(song.src) ? (
          <p className="disc-apple" data-disc-free>
            <SongName title={song.title} src={song.src} cut />
          </p>
        ) : null}

        <div className="disc-video">
          <PhoneVideoDock />
        </div>
      </div>
      <PhoneCommsBanner />
      <PhonePrivacyFirstLook />
      <PhoneWindowBridge />
      <PhoneShellHookups />
    </AppRouterContext.Provider>
  );
}
