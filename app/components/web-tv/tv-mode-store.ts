'use client';

import { useSyncExternalStore } from 'react';
import { offersTv } from './tv-moves';

/**
 * Whether TV MODE is on, and whether it was offered and turned down. On is kept for this tab only (a reload, or coming back from a
 * book, finds it as it was) and is never synced: it is about the screen, not the person. The turned-down offer is kept in this browser.
 */
const ON_KEY = 'debaser.media.tv-mode.v1';
const OFFER_KEY = 'debaser.media.tv-offer.v1';

const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

let on: boolean | null = null;
export function tvModeNow(): boolean {
  if (on === null) {
    try {
      on = window.sessionStorage.getItem(ON_KEY) === 'on';
    } catch {
      on = false;
    }
  }
  return on;
}

export function setTvMode(next: boolean): void {
  if (tvModeNow() === next) return;
  on = next;
  try {
    if (next) window.sessionStorage.setItem(ON_KEY, 'on');
    else window.sessionStorage.removeItem(ON_KEY);
  } catch {
    // Kept until the page goes.
  }
  tell();
}

export function useTvMode(): boolean {
  return useSyncExternalStore(subscribe, tvModeNow, () => false);
}

let offered: boolean | null = null;
function offerNow(): boolean {
  if (offered === null) {
    let dismissed = false;
    try {
      dismissed = window.localStorage.getItem(OFFER_KEY) === 'no';
    } catch {
      // A browser that keeps nothing is offered it once a visit.
    }
    offered = offersTv({ agent: navigator.userAgent, longSide: Math.max(window.screen.width, window.screen.height), coarse: window.matchMedia('(pointer: coarse)').matches, dismissed });
  }
  return offered;
}

export function dismissTvOffer(): void {
  offered = false;
  try {
    window.localStorage.setItem(OFFER_KEY, 'no');
  } catch {
    // Kept until the page goes.
  }
  tell();
}

export function useTvOffer(): boolean {
  return useSyncExternalStore(subscribe, offerNow, () => false);
}

/*
 * BACK on a remote. Most televisions' browsers send no key for it: they go back a page. So while TV MODE is on, MEDIA keeps one history
 * step of its own on top, at the same address (as a phone sheet does, PhoneSheet.tsx); BACK takes that step instead of the page, and
 * the mode answers as it does to Esc. The step is put back if the mode is still on, and taken away when it is left some other way.
 */
const STEP = 'mediaTvMode';
/** A remote whose BACK sends a key may go back a page as well: the two are one press if they come this close together. */
const ONE_PRESS_MS = 400;
let taker: (() => void) | null = null;
let releasing = false;
let listening = false;
let home = '';
let address = '';
let keyedAt = -Infinity;

const stepOnTop = () => (window.history.state as Record<string, unknown> | null)?.[STEP] === true;
/** The address MEDIA stands at: it changes under the step (SEE ALL runs a search), and BACK must not undo that. */
export function noteTvAddress(): void {
  if (taker !== null && window.location.pathname === home) address = window.location.href;
}
/** BACK came as a key of its own. */
export function noteBackKey(): void {
  keyedAt = performance.now();
}

function arm(): void {
  if (!stepOnTop()) window.history.pushState({ ...(window.history.state as object | null), [STEP]: true }, '');
  noteTvAddress();
}

function onPop(event: PopStateEvent): void {
  if (stepOnTop() || window.location.pathname !== home || (taker === null && !releasing)) return;
  // The same page at the same address: nobody else has anything to do about it (the router, the scroll keeper).
  event.stopImmediatePropagation();
  if (window.location.href !== address) window.history.replaceState(window.history.state, '', address);
  releasing = false;
  if (taker === null) return;
  if (performance.now() - keyedAt > ONE_PRESS_MS) taker();
  if (taker !== null && tvModeNow()) arm();
}

/** While TV MODE is on and MEDIA is drawn: `back` is called for BACK. */
export function holdTvBack(back: () => void): () => void {
  taker = back;
  home = window.location.pathname;
  address = window.location.href;
  if (!listening) {
    listening = true;
    window.addEventListener('popstate', onPop, true);
  }
  arm();
  return () => {
    if (taker !== back) return;
    taker = null;
    // Gone to another page with the mode still on: the step stays under it, so coming back finds it. Left: the step goes, at
    // once, or after a moment where a BACK key left it, as the remote may take the step itself.
    if (tvModeNow()) return;
    releasing = true;
    window.setTimeout(() => {
      if (!releasing || taker !== null) releasing = false;
      else if (stepOnTop() && window.location.pathname === home) window.history.back();
      else releasing = false;
    }, performance.now() - keyedAt < ONE_PRESS_MS ? ONE_PRESS_MS : 0);
  };
}
