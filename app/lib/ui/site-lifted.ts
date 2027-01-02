/**
 * The site is lifted away over a game (`../games/background-game.ts` writes the mark on `<html>`). For a page whose own keys are the
 * same as a game's (the reader's arrows, the beat box's letters, ANIMATE's, MEDIA's TV): out of sight it hears nothing, or it would turn
 * pages and play notes unseen. Every other key of the site's is stopped for all of them, in `../games/game-keys.ts`.
 */
export function siteIsLifted(): boolean {
  return document.documentElement.hasAttribute('data-game-away');
}
