/**
 * The second way to YouTube's player script (R1130-74; Luke, 2026-11-30: "find the solution to make sure this doesnt re occur
 * for other users"). YouTube's loader, `www.youtube.com/iframe_api`, is a small script made fresh for each request, and it looks
 * at the visitor's Google cookies: a browser holding a set Google calls a mismatch is sent a sign-in page instead of the script
 * (measured in Luke's Edge, 2026-11-30: a 302 to accounts.google.com/CookieMismatch), the browser refuses that page as a script,
 * and the room said THIS LINK WON'T PLAY HERE for every YouTube link. All the loader does is name the real player script, which
 * is a plain file cached for a year (`/s/player/<version>/www-widgetapi.vflset/www-widgetapi.js`) and loads whatever the
 * cookies (measured the same day: 200, and `YT.Player` worked with no loader). So when the loader fails, the room asks this
 * site which file the loader names today (`/api/watch/youtube-widget`, read without cookies, kept an hour) and loads that.
 */

/** The player script the loader named on 2026-11-30, for when neither the loader nor this site's route can be reached. */
export const WIDGET_SCRIPT_FALLBACK = 'https://www.youtube.com/s/player/b485e332/www-widgetapi.vflset/www-widgetapi.js';

/** Only ever a YouTube player-script file: nothing the route or the loader says can point the room anywhere else. */
const WIDGET_SCRIPT = /^https:\/\/www\.youtube\.com\/s\/player\/[A-Za-z0-9_-]{4,40}\/www-widgetapi\.vflset\/www-widgetapi\.js$/;

/** `address` if it is a YouTube player-script file, else null. */
export function widgetScriptOr(address: unknown): string | null {
  return typeof address === 'string' && WIDGET_SCRIPT.test(address) ? address : null;
}

/** The player-script file YouTube's loader names (its `var scriptUrl = '...'` line, slashes escaped), or null. */
export function readWidgetScript(loader: string): string | null {
  const named = /scriptUrl\s*=\s*'([^']{1,300})'/.exec(loader)?.[1];
  return named === undefined ? null : widgetScriptOr(named.replace(/\\\//g, '/'));
}
