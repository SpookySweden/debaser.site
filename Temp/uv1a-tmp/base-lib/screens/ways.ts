/**
 * REMOTE's WAY to THE PC, chosen on this device (Luke, 2026-11-28: "always automatically using the best option with it
 * still being selectable in every case"). Small rules with nothing of the browser in them, so the check can ask them on
 * their own (Temp/check-screens.cjs); the session (session.ts) acts on them and the panel (RoomScreen.tsx) draws them.
 *
 * DIRECT and ROUTER PORT are the same WebRTC line: the engine's answer offers its own addresses (on the home network,
 * and its own internet address where it has one) and, with `--router-port`, the outside address of the port the home
 * router opened for it. A way chosen by hand keeps only its own addresses from that answer, so the line can only go
 * that way. AUTOMATIC keeps them all (the browser takes the nearest that answers) and, when none has connected in
 * AUTO_STEP_DOWN_MS, steps down by itself to THROUGH THE SITE (site-way-client.ts).
 */

export type Way = 'auto' | 'direct' | 'router' | 'site';

export const WAYS: Way[] = ['auto', 'direct', 'router', 'site'];

export const WAY_WORDS: Record<Way, { label: string; tip: string }> = {
  auto: {
    label: 'AUTOMATIC',
    tip: "The best way that works: straight to the PC (across the home network, or through the port its engine had the router open), and through debaser.site itself when no straight line connects within 10 seconds.",
  },
  direct: {
    label: 'DIRECT',
    tip: "Only the PC's own addresses: across the home network, no router port and no relay. Away from home this way usually cannot reach the PC.",
  },
  router: {
    label: 'ROUTER PORT',
    tip: "Only the port the PC's engine asked the home router to open: straight across the internet to the PC. Needs the engine to have that port open.",
  },
  site: {
    label: 'THROUGH THE SITE',
    tip: "Through debaser.site itself: works from any network that opens web pages. Slower, held to 720 lines, and it counts against the month's 20 GB allowance.",
  },
};

/** How long AUTOMATIC waits for the straight line before stepping down to the site's way. */
export const AUTO_STEP_DOWN_MS = 10_000;

/** Where this device remembers its choice. */
export const WAY_KEY = 'debaser.screens.way';

export function wayFrom(value: unknown): Way {
  return typeof value === 'string' && (WAYS as string[]).includes(value) ? (value as Way) : 'auto';
}

/** The remembered choice; AUTOMATIC when none (or storage cannot be read). */
export function readWay(): Way {
  try {
    return wayFrom(window.localStorage.getItem(WAY_KEY));
  } catch {
    return 'auto';
  }
}

export function rememberWay(way: Way): void {
  try {
    if (way === 'auto') window.localStorage.removeItem(WAY_KEY);
    else window.localStorage.setItem(WAY_KEY, way);
  } catch {
    /* a browser that keeps nothing: the choice lasts this visit */
  }
}

/**
 * The engine's answer with only the addresses of one way left in it. `own`: its own addresses ("typ host"). `router`:
 * only the outside address at the port the router opened (`openPort`). Every other line is kept as it is.
 */
export function keepCandidates(sdp: string, keep: 'own' | 'router', openPort: number | null): string {
  const lines = sdp.split(/\r?\n/);
  const kept = lines.filter((line) => {
    if (!line.startsWith('a=candidate:')) return true;
    // "a=candidate:<name> <component> <protocol> <priority> <address> <port> typ <kind> ..."
    const words = line.split(/\s+/);
    const port = Number(words[5]);
    const kind = words[7];
    if (keep === 'own') return kind === 'host';
    return kind !== 'host' && openPort !== null && port === openPort;
  });
  return kept.join('\r\n');
}

/** How many addresses an answer offers. */
export function candidateCount(sdp: string): number {
  return sdp.split(/\r?\n/).filter((line) => line.startsWith('a=candidate:')).length;
}

/** The line under the route: which way was chosen, and why this one is in use. */
export function waySays(way: Way, steppedDown: string | null, siteInUse: boolean): string {
  if (way !== 'auto') return `WAY: ${WAY_WORDS[way].label} (CHOSEN BY HAND IN SETTINGS)`;
  if (steppedDown !== null) return `WAY: AUTOMATIC, THROUGH THE SITE: ${steppedDown.toUpperCase()}`;
  if (siteInUse) return 'WAY: AUTOMATIC, THROUGH THE SITE';
  return 'WAY: AUTOMATIC, STRAIGHT TO THE PC (THROUGH THE SITE IF THAT FAILS)';
}

/** The month's allowance through the site, from the gateway's own count. */
export function allowanceSays(month: { name: string; usedBytes: number; limitBytes: number } | null): string | null {
  if (month === null || !(month.limitBytes > 0)) return null;
  const gb = (bytes: number) => (bytes / 1e9 >= 10 ? (bytes / 1e9).toFixed(0) : (bytes / 1e9).toFixed(bytes / 1e9 >= 1 ? 1 : 2));
  return `THROUGH THE SITE THIS MONTH (${month.name}): ${gb(month.usedBytes)} GB OF ${gb(month.limitBytes)} GB USED`;
}
