"use strict";
/**
 * THE SKY STRAIGHT OVERHEAD AS A SUN GOES DOWN (the coordinator, 2026-12-24; the working: `Temp/SECOND-SUNS/overhead-air.cjs`): the air high up stands in the sun long after the ground has lost it. Every layer over one's head,
 * thinner the higher, throws down some of the sunlight that still reaches it; that light has come slantwise through the air (blue scattered out of it, least for the high layers) and through the ozone, which takes the
 * orange and the red; and in the world's own shadow there is none. So it stays blue, and goes with the light: overhead at 5 degrees up 0.8 as bright to the eye as in the afternoon, at sunset 0.6, 4 degrees under 0.2.
 *
 * Deep air loses it SOONER than thin: it takes more out of a low sun's light on its long way.
 * LEFT TO THE NEW GROUND, where every ink asks its sun: under a red sun the high air is a little less blue, for there is less blue in its light; here every sun's light is ours.
 * LEFT OUT: light scattered twice. It carries a true dusk on, faintly, till the sun is some 12 degrees under; here it is over at about 8.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.HIGH_FROM = exports.HIGH_AIR = void 0;
exports.waysSteps = waysSteps;
exports.highAirOf = highAirOf;
exports.highAt = highAt;
/** Its switch (and only with the evening's, `sunair.ts`). Off: the sky overhead goes by the sun's height alone, grey and then plum, as it was. */
exports.HIGH_AIR = { on: true };
/** From this height of its sun down (the sine of 25 degrees, where the evening begins) the sky overhead goes by the air up there; over it the day is as it was. */
exports.HIGH_FROM = Math.sin((24.95 * Math.PI) / 180);
/** Ours, for the shape of it: how far out the ground is, how high a third of the air reaches, and of the haze (kilometres). */
const [GROUND, THIRD, HAZY] = [6371, 8.4, 1.5];
/** What a whole one of the air over one's head takes of red, green and blue light (610, 550, 465 nm): by scattering, by its ozone, by its haze. */
const SCATTERS = [0.063, 0.097, 0.19], OZONE = [0.038, 0.027, 0.003], HAZE = [0.045, 0.05, 0.06];
const LUMA = [0.21, 0.72, 0.07];
/** Heights of the sun the table has, a degree apart from LEAST; layers of the air, thin ones low down. */
const [LEAST, DEGREES, LAYERS, STEPS] = [-10, 36, 30, 44];
const heightOf = (n) => 90 * ((n + 0.5) / LAYERS) ** 1.8;
const thickOf = (n) => 90 * (((n + 1) / LAYERS) ** 1.8 - (n / LAYERS) ** 1.8);
const ozoneAt = (h) => Math.exp(-(((h - 22) / 7) ** 2)) / (7 * Math.sqrt(Math.PI));
/** How much air, ozone and haze (as shares of a whole one overhead) lies on the sun's way to each layer at each of its heights; -1: the world is before it. The same for every world: once a page, a few thousandths of a second. */
let WAYS = null;
function waysThere() {
    const steps = waysSteps();
    while (WAYS === null)
        steps.next();
    return WAYS;
}
/** ...a height of the sun at a time, while a world is made (at one go it took 8 ms). */
function* waysSteps() {
    if (WAYS !== null)
        return;
    const ways = new Float64Array(DEGREES * LAYERS * 3);
    for (let d = 0; d < DEGREES; d += 1) {
        if (d > 0)
            yield;
        const up = ((LEAST + d) * Math.PI) / 180;
        const [s, c] = [Math.sin(up), Math.cos(up)];
        for (let n = 0; n < LAYERS; n += 1) {
            const at = (d * LAYERS + n) * 3;
            const r = GROUND + heightOf(n);
            if (s < 0 && r * c < GROUND) {
                ways[at] = -1;
                continue;
            }
            // (From the layer to where the way leaves the air; the steps finest where it is lowest: at the layer itself, or where it passes nearest the ground.)
            const least = s < 0 ? -r * s : 0;
            const end = -r * s + Math.sqrt(Math.max(0, (GROUND + 100) ** 2 - (r * c) ** 2));
            for (let part = 0; part < 2; part += 1) {
                const [from, to] = part === 0 ? [least, 0] : [least, end];
                const long = Math.abs(to - from);
                if (long < 1e-6)
                    continue;
                for (let k = 0; k < STEPS; k += 1) {
                    const [k0, k1] = [(k / STEPS) ** 2, ((k + 1) / STEPS) ** 2];
                    const x = from + (to - from) * ((k0 + k1) / 2);
                    const h = Math.max(0, Math.sqrt(r * r + x * x + 2 * r * x * s) - GROUND);
                    const step = long * (k1 - k0);
                    ways[at] += (Math.exp(-h / THIRD) / THIRD) * step;
                    ways[at + 1] += ozoneAt(h) * step;
                    ways[at + 2] += (Math.exp(-h / HAZY) / HAZY) * step;
                }
            }
        }
    }
    WAYS = ways;
}
function highAirOf(depth, ozone) {
    const ways = waysThere();
    const much = depth / 0.7; // (0.7 deep is our own air.)
    const lights = new Float64Array(DEGREES * 4);
    for (let d = 0; d < DEGREES; d += 1)
        for (let n = 0; n < LAYERS; n += 1) {
            const at = (d * LAYERS + n) * 3;
            if (ways[at] < 0)
                continue;
            const h = heightOf(n);
            for (let i = 0; i < 3; i += 1) {
                const took = much * (SCATTERS[i] * (ways[at] + 1 - Math.exp(-h / THIRD)) + ozone * OZONE[i] * ways[at + 1] + HAZE[i] * (ways[at + 2] + 1 - Math.exp(-h / HAZY)));
                const light = much * SCATTERS[i] * (Math.exp(-h / THIRD) / THIRD) * thickOf(n) * Math.exp(-took);
                lights[d * 4 + i] += light;
                lights[d * 4 + 3] += LUMA[i] * light;
            }
        }
    const table = new Float64Array(DEGREES * 4);
    const day = (DEGREES - 1) * 4;
    for (let d = 0; d < DEGREES; d += 1) {
        const all = lights[d * 4 + 3];
        table[d * 4] = Math.cbrt(all / lights[day + 3]);
        for (let i = 0; i < 3; i += 1)
            table[d * 4 + 1 + i] = all > 0 ? (lights[d * 4 + i] / all / (lights[day + i] / lights[day + 3])) ** (1 / 2.2) : 1;
    }
    return { depth, ozone, table };
}
/** What `high` has with its sun at `mu` (the sine of its height), into `out`: how bright, and red, green and blue. */
function highAt(high, mu, out) {
    const at = (Math.asin(mu < -1 ? -1 : mu > 1 ? 1 : mu) * 180) / Math.PI - LEAST;
    const { table } = high;
    if (at <= 0) {
        out[0] = 0;
        out[1] = out[2] = out[3] = 1;
        return;
    }
    const d = at >= DEGREES - 1 ? DEGREES - 2 : at | 0;
    const t = at >= DEGREES - 1 ? 1 : at - d;
    for (let k = 0; k < 4; k += 1)
        out[k] = table[d * 4 + k] + (table[d * 4 + 4 + k] - table[d * 4 + k]) * t;
}
