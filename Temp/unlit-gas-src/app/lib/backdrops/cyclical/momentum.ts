/**
 * What an event leaves behind (Luke, 2026-12-13: after something occurs "its entropy and momentum" should be felt "for some time"):
 * pure curves of the time since the event began, no clock, no random, no buffers. Today the realm's pulse (`sim.ts` `realmPulse`)
 * is a third of a second and then nothing: this carries it on.
 *
 *   - glow (momentum of the light): rises exactly as today's half sine to its peak, then cools on a cos squared, which leaves the
 *     peak with no speed and arrives at 0 with no speed: it never steps, never rises again, never stops dead.
 *   - wave (momentum of the push, then the entropy of what it stirred): one ring runs out from a hole, fast at first and slowing to
 *     a halt at its reach (`1 - (1 - u)^3`: its speed only ever falls, to 0 at the end), while what it stirred thins out
 *     (its strength `(1 - u)^2`, so the dotted ring dissolves instead of being switched off).
 * Before the event and after `SETTLE` ms every value is exactly 0 and the picture is today's. The time since the event is real
 * time, so SANDBOX's speed makes no difference.
 */
export const AFTER = {
  /** The event's own length (the realm pulse's, `REALM.lasts`): the glow rises until half of it. */
  rise: 333,
  /** How long the glow cools after its peak (ms). */
  cool: 6_000,
  /** How long the wave runs (ms). */
  run: 4_500,
  /** How far the wave runs, in discs (radii of the hole it leaves). */
  reach: 5,
  /** The wave's first moments fade in over this share of its run, so it does not begin with a step. */
  fadeIn: 0.06,
};

/** After this many ms the event has left nothing: the glow and the wave are 0 and stay 0. */
export const SETTLE = Math.max(AFTER.rise / 2 + AFTER.cool, AFTER.run);

/** The ring's glow `into` ms after the event began, 0 to 1 (1 at the peak, `rise / 2` in). */
export function glowAt(into: number): number {
  if (!(into > 0)) return 0;
  const peak = AFTER.rise / 2;
  if (into < peak) return Math.sin((Math.PI * into) / AFTER.rise);
  const u = (into - peak) / AFTER.cool;
  if (u >= 1) return 0;
  const c = Math.cos((Math.PI * u) / 2);
  return c * c;
}

/** How far the wave has run `into` ms after the event began, 0 (at the disc) to 1 (at its reach); only ever grows, ever slower. */
export function waveRun(into: number): number {
  if (!(into > 0)) return 0;
  const u = Math.min(1, into / AFTER.run);
  const m = 1 - u;
  return 1 - m * m * m;
}

/** How strong the wave is, 0 to 1 (0 before and after it runs). */
export function waveStrength(into: number): number {
  if (!(into > 0)) return 0;
  const u = into / AFTER.run;
  if (u >= 1) return 0;
  const m = 1 - u;
  const rise = u >= AFTER.fadeIn ? 1 : (u / AFTER.fadeIn) * (u / AFTER.fadeIn) * (3 - (2 * u) / AFTER.fadeIn);
  return m * m * rise;
}
