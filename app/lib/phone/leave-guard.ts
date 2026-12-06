'use client';

/**
 * The phone room's leave guard (R1202-03): a live stream's host who walks away by any other way than LEAVE (a thumb-bar key,
 * a top-line key, a link, ◀, the edge swipe, Android's back, a link the app opens) is asked who hosts next, as LEAVE and the
 * desktop's close key ask. One guard at a time: the room screen sets it while you host a live stream and clears it on every
 * way out (the screen goes, the stream ends, hosting passes on, you sign out), so a guard can never hold the phone's links.
 *
 * Android's back and the browser's back can't be asked about before they happen, so while the guard is set the room keeps
 * one history step of its own on top (as a sheet does, PhoneSheet.tsx). Back takes that step, the question comes up and
 * the step is put back, so one more back asks again and never leaves silently. Leaving replaces or skips the step, and
 * clearing the guard takes it back, so nothing stray is left behind: one back from the screen you land on goes where it
 * would have gone without the guard.
 */

type Router = { push(href: string): void; replace(href: string): void; back(): void };
/** Asks the host; `onward` is the way out they took, run if they leave (END STREAM or LEAVE), dropped if they STAY. */
export type LeaveAsk = (onward: () => void) => void;

const STEP = 'phoneLeaveGuard';
let ask: LeaveAsk | null = null;
let router: Router | null = null;
/** The guard's step is in the history (on top, or under a sheet's). */
let armed = false;
/** On the way out: a clear on the way must not take the step back, the onward move replaces or skips it. */
let leaving = false;
/** A back of the guard's own is under way: what to do once it lands. */
let afterBack: (() => void) | null = null;
let listening = false;

const stepOnTop = () => (window.history.state as Record<string, unknown> | null)?.[STEP] === true;

function arm() {
  if (armed) return;
  armed = true;
  window.history.pushState({ [STEP]: true }, '');
}

/** Once a back of the guard's own lands, then `next`; or now, if none is under way. */
function whenSteady(next: () => void): boolean {
  if (afterBack === null) return false;
  const before = afterBack;
  afterBack = () => {
    before();
    next();
  };
  return true;
}

/** Back from the room as ◀ always went: the screen before, or HOME with nothing behind. */
function plainBack(to: Router) {
  if (window.history.length > 1) to.back();
  else to.push('/m');
}

/** Goes to `href`, taking the guard's step with it (replaced, so it isn't left behind). */
export function leaveTo(to: Router, href: string) {
  leaving = true;
  if (whenSteady(() => to.push(href))) return;
  if (armed && stepOnTop()) {
    armed = false;
    to.replace(href);
    return;
  }
  to.push(href);
}

/** Takes the guard's step back first, then `next` (a link's own click, which moves the screen its own way). */
function leaveThen(next: () => void) {
  leaving = true;
  if (whenSteady(next)) return;
  if (armed && stepOnTop()) {
    armed = false;
    afterBack = next;
    window.history.back();
    return;
  }
  next();
}

/** Back past the room, skipping the guard's step. */
function leaveBack(to: Router) {
  leaving = true;
  if (whenSteady(() => plainBack(to))) return;
  if (armed && stepOnTop()) {
    armed = false;
    if (window.history.length > 2) window.history.go(-2);
    else to.replace('/m');
    return;
  }
  plainBack(to);
}

function onPop(event: PopStateEvent) {
  // Back to the guard's own step: a sheet's step above it went (the sheet closes itself).
  if ((event.state as Record<string, unknown> | null)?.[STEP] === true) return;
  if (afterBack !== null) {
    const then = afterBack;
    afterBack = null;
    armed = false;
    then();
    return;
  }
  if (!armed) return;
  armed = false;
  if (ask === null || router === null || leaving) return;
  // Back took the step: ask, and put the step back, so another back asks again (and only changes the way out).
  const to = router;
  arm();
  ask(() => leaveBack(to));
}

/** The room sets its guard; returns the clear, which only clears its own and takes the step back. */
export function setLeaveGuard(asker: LeaveAsk, to: Router): () => void {
  ask = asker;
  router = to;
  leaving = false;
  if (!listening) {
    listening = true;
    window.addEventListener('popstate', onPop);
  }
  // A clear's own back still under way (the guard went and came straight back): the step goes on once it lands, or that
  // back would take the new step instead of the old one.
  if (!whenSteady(arm)) arm();
  return () => {
    if (ask !== asker) return;
    ask = null;
    router = null;
    if (leaving || !armed) {
      armed = false;
      return;
    }
    armed = false;
    if (stepOnTop()) {
      afterBack = () => undefined;
      window.history.back();
    }
    // Under a sheet's step it stays: one back that changes nothing, never a held link.
  };
}

/** STAY: the guard stays set, its step in place. */
export function stayLeaveGuard() {
  if (ask !== null && !leaving) arm();
}

export function leaveGuarded(): boolean {
  return ask !== null && !leaving;
}

/** A move to `href` that the guard asks about first, if one is set. */
export function guardedGo(to: Router, href: string) {
  if (ask !== null && !leaving) ask(() => leaveTo(to, href));
  else to.push(href);
}

/** ◀ and the edge swipe: asked about first, if a guard is set. */
export function guardedBack(to: Router) {
  if (ask !== null && !leaving) ask(() => leaveBack(to));
  else plainBack(to);
}

/**
 * Every same-site link on the phone, while a guard is set: the click is held and the guard asks first (capture phase, so
 * it is seen before the link's own handler moves the screen). Leaving clicks the link again once the guard's step is gone,
 * so the link does what it always does (a thumb-bar key, a link mapped to its phone screen, DESKTOP's own page load).
 * Links that open elsewhere (a new tab, a download, a key held) and links to the room itself are left alone. Returns the
 * unsubscribe.
 */
export function guardLinks(): () => void {
  const onClick = (event: MouseEvent) => {
    if (!leaveGuarded() || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!(link instanceof HTMLAnchorElement)) return;
    if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname && url.search === window.location.search) return;
    event.preventDefault();
    event.stopPropagation();
    if (ask !== null) ask(() => leaveThen(() => link.click()));
  };
  document.addEventListener('click', onClick, true);
  return () => document.removeEventListener('click', onClick, true);
}
