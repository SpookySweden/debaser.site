import { DISC_ROOT, discAddress, underDisc } from './address';

/**
 * Which address the record is showing (docs/disc.md, "Addresses"). Moving about on the record asks the server nothing: an
 * address is written with the browser's own history (Next hears it and keeps its own copy right), and the screen for it is
 * already on the phone. So opening a place is immediate, and the phone's back gesture works as on any page.
 *
 * The screens laid on the record were made for `/m` and some write their own address there (`/m/media?q=...`). While the
 * record is up those land under `/m/disc`, by the same one rule (`discAddress`).
 */
export type DiscRoute = {
  /** Under `/m/disc`: `/`, `/media`, `/thread/x`. */
  path: string;
  search: string;
  /** How it came to be: an inner change (a screen wrote its own address) keeps the screen that is up. */
  how: 'first' | 'push' | 'replace' | 'back' | 'inner';
  /** One step back is another page of the record, not the whole record and not another site. */
  pageBehind: boolean;
  /** Counts up with every change. */
  n: number;
};

let route: DiscRoute | null = null;
const listeners = new Set<() => void>();

function set(how: DiscRoute['how']) {
  const path = underDisc(window.location.pathname);
  const { search } = window.location;
  if (route !== null && route.path === path && route.search === search && (how === 'inner' || how === 'back')) return;
  const state = window.history.state as { discPageBehind?: boolean } | null;
  // (A step put on top by somebody else, a sheet's or the room's guard, says nothing of it: the same page then knows what it knew.)
  const pageBehind = state?.discPageBehind ?? (route?.path === path && route.pageBehind);
  route = { path, search, how, pageBehind, n: (route?.n ?? 0) + 1 };
  listeners.forEach((tell) => tell());
}

export function discRoute(): DiscRoute | null {
  return route;
}

export function subscribeToDiscRoute(tell: () => void): () => void {
  listeners.add(tell);
  return () => listeners.delete(tell);
}

type Write = typeof window.history.pushState;
let ours = false;

function write(kind: 'push' | 'replace', address: string) {
  ours = true;
  try {
    // `discFrom`: whether the whole record lies right behind this address, so closing can simply go back to it.
    const now = window.history.state as { discBehind?: boolean; discPageBehind?: boolean } | null;
    const state =
      kind === 'push'
        ? { discBehind: route?.path === '/', discPageBehind: route !== null && route.path !== '/' }
        : { discBehind: now?.discBehind === true, discPageBehind: now?.discPageBehind ?? route?.pageBehind === true };
    if (kind === 'push') window.history.pushState(state, '', address);
    else window.history.replaceState(state, '', address);
  } finally {
    ours = false;
  }
  set(kind);
}

/** Moves to an address under the record. `at` is what follows `/m/disc`. */
export function goDisc(at: string, kind: 'push' | 'replace' = 'push') {
  write(kind, at === '/' ? DISC_ROOT : `${DISC_ROOT}${at}`);
}

/** Back to the whole record: the step behind when that is it, else a new one. */
export function goDeck() {
  if (route?.path === '/') return;
  const state = window.history.state as { discBehind?: boolean } | null;
  if (state?.discBehind === true) window.history.back();
  else goDisc('/');
}

/** One step back; the whole record when nothing of the site is behind. */
export function goBack() {
  if (window.history.length > 1) window.history.back();
  else goDisc('/', 'replace');
}

/** Starts listening, from the address the page was opened at. Returns how to stop. */
export function followDiscRoute(): () => void {
  route = null;
  set('first');
  const onPop = () => set('back');
  window.addEventListener('popstate', onPop);

  let undo = () => {};
  // After Next has put its own hooks on the history (it does so in an effect of its own, after the page's).
  const timer = window.setTimeout(() => {
    const { history } = window;
    const push = history.pushState as Write;
    const replace = history.replaceState as Write;
    const moved = (url: string | URL | null | undefined): string | URL | null | undefined => {
      if (url === null || url === undefined) return url;
      const to = new URL(String(url), window.location.href);
      if (to.origin !== window.location.origin) return url;
      return discAddress(`${to.pathname}${to.search}${to.hash}`) ?? url;
    };
    const pushed: Write = (data, unused, url) => {
      push.call(history, data, unused, moved(url));
      if (!ours && url !== null && url !== undefined) set('push');
    };
    const replaced: Write = (data, unused, url) => {
      replace.call(history, data, unused, moved(url));
      if (!ours && url !== null && url !== undefined) set('inner');
    };
    history.pushState = pushed;
    history.replaceState = replaced;
    undo = () => {
      // Only if nobody has hooked on over ours since.
      if (history.pushState === pushed) history.pushState = push;
      if (history.replaceState === replaced) history.replaceState = replace;
    };
  }, 0);

  return () => {
    window.clearTimeout(timer);
    undo();
    window.removeEventListener('popstate', onPop);
    route = null;
  };
}
