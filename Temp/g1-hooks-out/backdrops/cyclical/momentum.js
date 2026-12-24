"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SETTLE = exports.AFTER = void 0;
exports.glowAt = glowAt;
exports.waveRun = waveRun;
exports.waveStrength = waveStrength;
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
exports.AFTER = {
    /** The event's own length (the realm pulse's, `REALM.lasts`): the glow rises until half of it. */
    rise: 333,
    /** How long the glow cools after its peak (ms). */
    cool: 6000,
    /** How long the wave runs (ms). */
    run: 4500,
    /** How far the wave runs, in discs (radii of the hole it leaves). */
    reach: 5,
    /** The wave's first moments fade in over this share of its run, so it does not begin with a step. */
    fadeIn: 0.06,
};
/** After this many ms the event has left nothing: the glow and the wave are 0 and stay 0. */
exports.SETTLE = Math.max(exports.AFTER.rise / 2 + exports.AFTER.cool, exports.AFTER.run);
/** The ring's glow `into` ms after the event began, 0 to 1 (1 at the peak, `rise / 2` in). */
function glowAt(into) {
    if (!(into > 0))
        return 0;
    const peak = exports.AFTER.rise / 2;
    if (into < peak)
        return Math.sin((Math.PI * into) / exports.AFTER.rise);
    const u = (into - peak) / exports.AFTER.cool;
    if (u >= 1)
        return 0;
    const c = Math.cos((Math.PI * u) / 2);
    return c * c;
}
/** How far the wave has run `into` ms after the event began, 0 (at the disc) to 1 (at its reach); only ever grows, ever slower. */
function waveRun(into) {
    if (!(into > 0))
        return 0;
    const u = Math.min(1, into / exports.AFTER.run);
    const m = 1 - u;
    return 1 - m * m * m;
}
/** How strong the wave is, 0 to 1 (0 before and after it runs). */
function waveStrength(into) {
    if (!(into > 0))
        return 0;
    const u = into / exports.AFTER.run;
    if (u >= 1)
        return 0;
    const m = 1 - u;
    const rise = u >= exports.AFTER.fadeIn ? 1 : (u / exports.AFTER.fadeIn) * (u / exports.AFTER.fadeIn) * (3 - (2 * u) / exports.AFTER.fadeIn);
    return m * m * rise;
}
