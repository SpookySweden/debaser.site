"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.newDeadSuns = exports.DEAD_SPAN = void 0;
exports.withShells = withShells;
/**
 * LIVING SKY, the shells round dead suns wired: which suns of the galaxy drawn have died, when, and their gas
 * (`cyclical/remnants.ts`) put with the galaxy's clouds, so the gas drawing renders it. Nothing is drawn here.
 *
 * A sun dies as it turns dwarf with the galaxy's age (`sim.ts` `ageStars`: when the age passes its own draw over the share of
 * suns a whole age takes), so a shell lies round a sun drawn as a dwarf. How long ago, in years: a whole age is `span` of the
 * cycle, so a shell grows for a while after the sun goes out and fades as the galaxy ages on. Every sun here is under 8 suns in
 * mass (`universe.ts`: 0.6 to 3.2), so each leaves a shell and a small ring, as a white dwarf does.
 */
const remnants_1 = require("../cyclical/remnants");
/** The share of the cycle a galaxy's whole age (0 to 1) is taken as: 50 billion years. */
exports.DEAD_SPAN = 0.5;
const newDeadSuns = () => ({ systems: null, galaxy: null, from: null, shells: null, out: [] });
exports.newDeadSuns = newDeadSuns;
/** `clouds` with the dead suns' shells after them (marked extra: they never take the galaxy's own clouds' room; unbent: see `nebulae.ts`). */
function withShells(d, clouds, input) {
    const { systems, age } = input;
    if (!(age !== undefined && age > 0))
        return clouds;
    const count = Math.min(systems.length, input.count);
    if (d.systems !== systems || d.galaxy === null || d.galaxy.seed !== input.seed || d.galaxy.radius !== input.radius || d.galaxy.suns.length !== count) {
        const suns = [];
        for (let k = 0; k < count; k += 1) {
            const s = systems[k];
            suns.push({ x: s.x, y: s.y, z: s.z, mass: s.mass, fate: { ignite: 0, tau: (input.drawOf(k) / input.dwarfs) * exports.DEAD_SPAN, swallow: Infinity } });
        }
        d.systems = systems;
        d.galaxy = { kind: 'giant', seed: input.seed, radius: input.radius, suns };
    }
    const shells = (0, remnants_1.remnantsOf)(d.galaxy, Math.min(1, age) * exports.DEAD_SPAN);
    if (shells.length === 0)
        return clouds;
    if (d.from !== clouds || d.shells !== shells) {
        d.from = clouds;
        d.shells = shells;
        d.out = [...clouds, ...shells.map((c) => ({ ...c, extra: true, unbent: true }))];
    }
    return d.out;
}
