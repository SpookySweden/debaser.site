/**
 * The whole site fullscreen (Luke, 2026-11-23: "The site itself should have a full screen button in the top right, which you can exit
 * with f11 or escape or by pressing the button again").
 *
 * The site's own fullscreen is the page's root element, so everything on it stays where it was. A picture inside it (a room, a video,
 * the remote view) can go fullscreen on top of that and come back to it: so whoever asks "is a picture fullscreen" asks
 * `fullscreenBox`, which the site itself never counts as.
 */

/** What is fullscreen on its own: a picture, a room. Null when nothing is, or when it is only the whole site. */
export function fullscreenBox(): Element | null {
  const full = document.fullscreenElement;
  return full === document.documentElement ? null : full;
}

export function siteIsFullscreen(): boolean {
  return document.fullscreenElement === document.documentElement;
}

/** The server never knows; a browser that has no fullscreen (an iPhone) has no key. */
export function siteCanFullscreen(): boolean {
  return document.fullscreenEnabled && typeof document.documentElement.requestFullscreen === 'function';
}

export function toggleSiteFullscreen(): void {
  const going = siteIsFullscreen() ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  going.catch(() => {
    /* refused by the browser: the key stays as it was */
  });
}

/** The screen is full, by the site's own key or by the browser's F11 (which no page is told of but by its stylesheet). */
export function screenIsFull(): boolean {
  return siteIsFullscreen() || window.matchMedia('(display-mode: fullscreen)').matches;
}

/** Full by the browser's own F11 and not by the site: only F11 leaves that, which no page can press. */
export function screenIsTheBrowsers(): boolean {
  return document.fullscreenElement === null && window.matchMedia('(display-mode: fullscreen)').matches;
}

/** Hears the screen going full or not, by either of the two. */
export function subscribeToScreen(changed: () => void): () => void {
  const mode = window.matchMedia('(display-mode: fullscreen)');
  document.addEventListener('fullscreenchange', changed);
  mode.addEventListener('change', changed);
  return () => {
    document.removeEventListener('fullscreenchange', changed);
    mode.removeEventListener('change', changed);
  };
}

/**
 * For a game (`../games/background-game.ts`), which is a wish of its own: in, or out, whatever was before. Full by the browser's own F11 it is
 * full already: the site's laid over that would leave F11 taking off only one of the two (an installed app hands F11 to the page).
 */
export function enterSiteFullscreen(): void {
  if (!siteCanFullscreen() || screenIsFull()) return;
  document.documentElement.requestFullscreen().catch(() => {
    /* refused by the browser: the game runs in the window */
  });
}

export function leaveSiteFullscreen(): void {
  if (!siteIsFullscreen()) return;
  document.exitFullscreen().catch(() => {
    /* it was left already */
  });
}

/**
 * Esc leaves it by itself. F11 is the browser's own key: where it hands the press to the page, it leaves the site's fullscreen
 * instead of putting the browser's on top of it.
 */
export function subscribeToSiteFullscreen(changed: () => void): () => void {
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'F11' || !siteIsFullscreen()) return;
    event.preventDefault();
    toggleSiteFullscreen();
  };
  document.addEventListener('fullscreenchange', changed);
  document.addEventListener('keydown', onKey);
  return () => {
    document.removeEventListener('fullscreenchange', changed);
    document.removeEventListener('keydown', onKey);
  };
}
