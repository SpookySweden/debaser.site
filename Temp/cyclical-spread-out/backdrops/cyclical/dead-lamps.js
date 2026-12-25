"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.guestLamp = exports.guestsOf = exports.SHINES = exports.lampOfLight = exports.heartLight = exports.DEAD_LAMPS = void 0;
exports.heartNow = heartNow;
const sun_now_1 = require("../starfieldplus/sun-now");
const book_1 = require("./book");
const sun_fate_1 = require("./sun-fate");
/** THE SWITCH. `reach`: how far from a cloud's middle one still lights it (in halves of its block; it is one itself). */
exports.DEAD_LAMPS = { on: true, reach: 1.6 };
const smooth = (t) => {
    const k = Math.max(0, Math.min(1, t));
    return k * k * (3 - 2 * k);
};
/** The light of a bare heart of so many Suns' weight, in Suns. (Under the law's own foot the lightest still give a thousand: they burn on longer, and as bright.) */
const heartLight = (ember) => Math.max(1000, 59250 * (ember - 0.522));
exports.heartLight = heartLight;
/** What a lamp of so many Suns gives in a cloud. */
const lampOfLight = (suns) => 0.076 * suns ** 0.364;
exports.lampOfLight = lampOfLight;
/** How long it shines on a cloud, in steps of the book. */
exports.SHINES = sun_now_1.SUN_NOW.shell * book_1.STEPS;
/** How much of its lamp sun `k` has at the moment `f` (0: not dead yet, or long dead, or it ends another way), before the cloud's own size. */
function heartNow(book, k, f) {
    const end = book.end[k];
    if (end !== sun_fate_1.END.ring && end !== sun_fate_1.END.bared)
        return 0;
    const since = f * book_1.STEPS - book.dies[k];
    if (!(since > 0) || since >= exports.SHINES)
        return 0;
    const rises = smooth((since - sun_now_1.SUN_NOW.sheds * 0.5) / sun_now_1.SUN_NOW.lights);
    const spent = Math.max(0, (since - sun_now_1.SUN_NOW.lights) / (exports.SHINES - sun_now_1.SUN_NOW.lights));
    return (0, exports.lampOfLight)((0, exports.heartLight)((0, book_1.emberOf)(book.mass[k] / 1000)) * 10 ** (-2 * spent)) * rises * (1 - smooth((since / exports.SHINES - 0.8) / 0.2));
}
/** The suns that will ever light a cloud so: those that end in a ring in it or beside it, while it stands (`from`, `to`: shares of the cycle). */
const guestsOf = (book, suns, cloud, from, to) => suns.map((_, k) => k).filter((k) => {
    if (book.end[k] !== sun_fate_1.END.ring && book.end[k] !== sun_fate_1.END.bared)
        return false;
    const dies = book.dies[k] / book_1.STEPS;
    return dies < to && dies + exports.SHINES / book_1.STEPS > from && Math.hypot(suns[k].x - cloud.x, suns[k].y - cloud.y, suns[k].z - cloud.z) < exports.DEAD_LAMPS.reach * cloud.size;
});
exports.guestsOf = guestsOf;
/** One of them as a lamp, where it stands in the cloud's block. `wide`: how much more a lamp gives in a cloud of this size (`lampOf`). */
const guestLamp = (sun, cloud, power) => ({ x: (sun.x - cloud.x) / cloud.size, y: (sun.y - cloud.y) / cloud.size, z: (sun.z - cloud.z) / cloud.size, heat: 1, power });
exports.guestLamp = guestLamp;
