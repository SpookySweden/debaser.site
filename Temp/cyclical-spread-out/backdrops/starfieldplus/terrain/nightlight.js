"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.darkOf = exports.STARLIGHT = exports.dullBy = exports.DARK = exports.HAIRS = exports.NIGHTS = exports.thrownBy = exports.LIGHTS_THERE = exports.SIDELESS = exports.leads = exports.evenBy = exports.EVEN_FULL = exports.EVEN_FROM = exports.MIDDLE = exports.upBy = exports.moonlight = exports.shadowBy = exports.DUSK_FROM = exports.duskSea = exports.duskLand = void 0;
exports.toneBy = toneBy;
exports.lowBy = lowBy;
exports.toneNear = toneNear;
exports.lightsThere = lightsThere;
exports.darkFrame = darkFrame;
/**
 * SECOND SUNS 4: THE LAND WHEN ITS SUNS ARE LOW AND GONE (Luke, 2026-12-23: "i think i still see some strong shadows after the sun is set tho, if those exist they should come from
 * moonlight"), for one sun or several, on every world with air.
 *
 * The law: a shadow is only as strong as the light it blocks. So as the sun sinks the land goes over, evenly, from what the sun's own light makes of it to what is left:
 *  - THE WHOLE SKY's light: from everywhere, in the sky's own colour, a hair stronger from where the sun went down. It casts nothing. What is dark by its own stuff stays a little darker.
 *  - THE NIGHT'S LIGHTS, each from where it truly is: a moon by its size, nearness and phase, a great planet, a galaxy's heart. The strongest that is up lights the slopes that face it
 *    and throws the clouds' shadows. Nothing under the horizon lights anything.
 *  - STARLIGHT: next to nothing, from everywhere.
 *  - THE SEA is a mirror: of the very sky that is drawn, broken by its waves (`seaglass.ts`).
 *
 * Numbers in, colours out: which ground they are laid on is no business of this file.
 */
const engine_1 = require("../../engine");
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** How much of the land, and of the sea, is lit by what is left, by how high the sun stands over it (a sine): none by day, all once it is down. The sea sooner: it is the sky's mirror. */
const duskLand = (mu) => smooth((0.2 - mu) / 0.26);
exports.duskLand = duskLand;
const duskSea = (mu) => smooth((0.3 - mu) / 0.32);
exports.duskSea = duskSea;
/** From this height down any of it is asked for. */
exports.DUSK_FROM = 0.3;
/** How strong a shadow is by the light it blocks: a sun `mu` high through all that air. */
const shadowBy = (mu) => smooth(mu / 0.24);
exports.shadowBy = shadowBy;
/** As wide as our own Moon stands in our sky, and a little more (radians, by half): full, it lights the land well. */
const GREAT = 0.0055;
/** How much of a moon's light there is: `wide` its half width in the sky, `full` how much of its lit side is seen (0 new, 1 full). A thin moon gives far less than its share. */
const moonlight = (wide, full) => Math.min(1, Math.max(0, wide) / GREAT) * Math.max(0, full) ** 1.8;
exports.moonlight = moonlight;
/** How much of a light there is by its height: gone as it sets. */
const upBy = (mu) => smooth((mu + 0.01) / 0.14);
exports.upBy = upBy;
/**
 * A slope's tone by a low sun, `level` the tone level ground has there and `tv` the slope's own: a gentle one is level ground (a whole wide slope went dark in one step, with a hard edge, and
 * light again when the level ground came down to it); a real one is a tone or two lighter or darker. In the middle of its tone, so it stays there.
 */
const GENTLE = 0.85;
/** The middle of a tone, a hair off it: between two samples a tone apart the edge then never falls on a cell, where two sums could differ. */
exports.MIDDLE = 0.47;
function toneBy(level, tv) {
    const d = tv - level;
    const by = d > GENTLE ? Math.ceil(d - GENTLE) : d < -GENTLE ? -Math.ceil(-d - GENTLE) : 0;
    // (Never the darkest tone for level ground: what stands on it is told from it by a darker one.)
    return Math.max(1, Math.floor(level)) + exports.MIDDLE + by;
}
/** From this height of the sun down its light goes evenly, not a tone at a time, wholly from the second. */
exports.EVEN_FROM = 0.62;
exports.EVEN_FULL = 0.45;
const evenBy = (mu) => smooth((exports.EVEN_FROM - mu) / (exports.EVEN_FROM - exports.EVEN_FULL));
exports.evenBy = evenBy;
/** What a place's own slope adds to the tone (`adds`, in tones) by a sun `mu` high: more and more as it sinks, long shadows' own light (Luke: "i like long shadows"); `toneNear` has the last word. */
const LOW = 3.2;
function lowBy(mu, adds) {
    const sunk = Math.max(0, 1 - Math.max(0, mu) / exports.EVEN_FROM);
    return adds * (0.8 + LOW * sunk * sunk);
}
/** ...a tone lighter or darker than level ground there, no more: a slope at the darkest or the brightest there is could not go down evenly with the rest, and all of them leapt at once. */
function toneNear(level, tv) {
    const flat = Math.max(1, Math.floor(level)) + exports.MIDDLE;
    return tv > flat + 1 ? flat + 1 : tv < flat - 1 ? flat - 1 : tv;
}
/** How far the strongest light of the night leads the next one: while two are nearly as bright neither gives the slopes a side or throws a shadow, so none flips as they change places. */
const leads = (first, next) => smooth((first - next) / 0.2);
exports.leads = leads;
/** What level ground has of a light with no side to it. */
exports.SIDELESS = 0.6;
/**
 * For any ground: every light over the last picture's land, its suns and what lights its night, the strongest first: the way to it (the facing frame), its colour there, and how strong it is (a sun
 * high in clear air 1; a great full moon MOON_IS of that). None: no air, or from outside it.
 */
exports.LIGHTS_THERE = [];
const MOON_IS = 0.12;
function lightsThere(suns, nights) {
    exports.LIGHTS_THERE.length = 0;
    exports.LIGHTS_THERE.push(...suns, ...nights.map((l) => ({ ...l, strength: l.strength * MOON_IS })));
    for (let n = exports.LIGHTS_THERE.length - 1; n >= 0; n -= 1)
        if (!(exports.LIGHTS_THERE[n].strength > 0))
            exports.LIGHTS_THERE.splice(n, 1);
    exports.LIGHTS_THERE.sort((a, b) => b.strength - a.strength);
}
/** How far a night light throws a shadow, by its height: short under a high moon, long under a low one (against `globe.ts`'s own throw). */
const thrownBy = (mu) => Math.min(2.4, 0.32 / Math.max(0.1, mu));
exports.thrownBy = thrownBy;
/** Steps of a night light on a slope (flat, clear ones), and of the sky's hair of a difference. */
exports.NIGHTS = 5;
exports.HAIRS = 2;
const PER = (exports.NIGHTS + 1) * (exports.HAIRS + 1);
/** Each kind of ground's colour this frame, by those steps. */
exports.DARK = new Uint32Array(256 * PER);
/** SECOND SUNS 5: how much of its colour a ground has lost, by how much light there is (1 full day): in failing light all colours leave together, whatever they are. */
const dullBy = (light) => 0.9 * (1 - smooth(light / 0.8));
exports.dullBy = dullBy;
/** Starlight, in red, green and blue. */
exports.STARLIGHT = [0.1, 0.115, 0.145];
/**
 * The frame's table: `land` each kind's own colour, `like` all land's middle one (what is dark by its own stuff differs less by such light), `sky` the sky's light on it (a colour), `lamp` the
 * strongest night light (its colour and how strong), or none.
 */
function darkFrame(land, like, sky, lamp) {
    for (let b = 0; b < land.length; b += 1) {
        const own = (0, engine_1.mix)(land[b], like, 0.3);
        const grey = 0.3 * (own & 255) + 0.59 * ((own >>> 8) & 255) + 0.11 * ((own >>> 16) & 255);
        for (let n = 0; n <= exports.NIGHTS; n += 1)
            for (let h = 0; h <= exports.HAIRS; h += 1) {
                const light = [0, 8, 16].map((k, i) => {
                    const moon = lamp === null ? 0 : (((lamp.ink >>> k) & 255) / 255) * lamp.strength * 0.9 * (n / exports.NIGHTS);
                    return (((sky >>> k) & 255) / 255) * 1.2 * (0.94 + 0.12 * (h / exports.HAIRS)) + exports.STARLIGHT[i] + moon;
                });
                // (What is green by day is only darker than the sand by night.)
                const dull = (0, exports.dullBy)(0.3 * light[0] + 0.59 * light[1] + 0.11 * light[2]);
                const c = light.map((l, i) => { const o = (own >>> (i * 8)) & 255; return Math.min(255, Math.round((o + (grey - o) * dull) * l)); });
                exports.DARK[(b * (exports.NIGHTS + 1) + n) * (exports.HAIRS + 1) + h] = (0, engine_1.pixel)(c[0], c[1], c[2]);
            }
    }
}
/** The colour of kind `b`, `moon` (0 to 1) of the night light on it, `hair` (0 to 1) turned toward where the sun went down. */
const darkOf = (b, moon, hair) => exports.DARK[(b * (exports.NIGHTS + 1) + ((moon * exports.NIGHTS + 0.5) | 0)) * (exports.HAIRS + 1) + ((hair * exports.HAIRS + 0.5) | 0)];
exports.darkOf = darkOf;
