"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FRONT = exports.ROUNDS = void 0;
exports.roundBy = roundBy;
const around_kernel_1 = require("./around-kernel");
const grand_1 = require("./grand");
/**
 * WHAT IS ROUND A GREAT HOLE, by a kernel (`around.ts`: the streams, the crowd, the disc's streaks, the smeared sky), four grains at a time. In short numbers and with its own sines, so the same in every browser, and
 * within a hair of what `around.ts` draws: under four cells in a thousand are others, the light is the same (`Temp/check-omega-around.cjs` holds it to that). It gives back lists (which cell, which ink, behind or in front), which `around.ts` lays by its own rules.
 * Only for OMEGA (STARFIELDPLUS stays as it was to the last cell); where there is no kernel, or a list of it is full, `around.ts` does it all.
 */
/** The switch: false leaves it all to `around.ts`; and which way it was drawn last (the checks). */
exports.ROUNDS = { kernel: true, last: '' };
exports.FRONT = 1 << 30;
/** Room for so many cells a picture; the kernel itself has room for so many arcs. */
const CELLS = 400000;
const ARCS = 4096;
let ready;
/** All its room is taken at once: it never grows after, so what is looked at here stays. */
function readyNow(dealt) {
    if (ready !== undefined)
        return ready;
    ready = null;
    try {
        const k = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(around_kernel_1.ROUND), (c) => c.charCodeAt(0)))).exports;
        k.out(CELLS);
        const put = [];
        /** Column after column, each a whole number of fours long. */
        const list = (columns) => {
            const long = (columns[0].length + 3) & ~3;
            const all = new Float32Array(long * columns.length);
            columns.forEach((column, n) => all.set(column, n * long));
            const at = k.room(all.byteLength);
            put.push([at, all]);
            return { at, long };
        };
        const { grain, star, streak, sky } = dealt;
        const lists = {
            sky: list([sky.map((s) => s.x), sky.map((s) => s.y), sky.map((s) => s.z), sky.map((s) => s.light), sky.map((s) => (s.ink < dealt.suns ? 6 + s.ink : 2))]),
            grains: [0, 1, 2].map((n) => grain.filter((_, i) => i % 3 === n)).map((g) => list([g.map((s) => s.at), g.map((s) => s.aside), g.map((s) => s.over), g.map((s) => s.light), g.map((s) => s.long)])),
            star: list([star.map((s) => s.off), star.map((s) => s.at), star.map((s) => s.pace), star.map((s) => s.a[0]), star.map((s) => s.a[1]), star.map((s) => s.b[0]), star.map((s) => s.b[1]), star.map((s) => s.b[2]), star.map((s) => s.light), star.map((s) => (s.warm < 0.6 ? 1 : s.warm < 0.85 ? 0 : 2))]),
            streak: list([streak.map((s) => s.off), streak.map((s) => s.at), streak.map((s) => s.pace), streak.map((s) => s.long), streak.map((s) => s.over), streak.map((s) => s.light), streak.map((s, j) => (s.warm < 0.75 ? 0 : s.warm < 0.9 ? 1 : 3 + (j % 3)))]),
        };
        const long = (dealt.way + 1) * 5;
        const places = [0, 1, 2].map(() => k.room(long * 4));
        const { buffer } = k.memory;
        // (Room refused is room past the end: this throws then, and `around.ts` does it.)
        for (const [at, all] of put)
            new Float32Array(buffer, at, all.length).set(all);
        ready = {
            k, ...lists, says: new Float32Array(buffer, k.says(), 64), bent: [grand_1.BENT.imageA, grand_1.BENT.imageC, grand_1.BENT.imageS, grand_1.BENT.twinC, grand_1.BENT.twinS].map((table, n) => new Float32Array(buffer, k.table(n), table.length)),
            ways: places.map((at) => ({ at, to: new Float32Array(buffer, at, long), is: null })),
            laid: { cells: 0, at: new Int32Array(buffer, k.outAts(), CELLS), ink: new Int32Array(buffer, k.outInks(), CELLS), arcs: 0, arc: new Float32Array(buffer, k.arcList(), ARCS * 4) },
        };
    }
    catch {
        ready = null;
    }
    return ready;
}
/** One picture of what is round the hole `grand` has now; null: not by the kernel (nothing is laid yet). */
function roundBy(dealt, grand, r) {
    const now = exports.ROUNDS.kernel ? readyNow(dealt) : null;
    if (now === null)
        return null;
    const { k, says, laid } = now;
    const { camera: c } = r;
    const { PX, PZ, QX, QY, QZ, NX, NY, NZ } = grand_1.GRAND_PLANE;
    // (In the order `around.c` names them.)
    says.set([grand.ex, grand.ey, grand.ez, grand.far, grand.ring, grand.hx, grand.hy, grand.front ? 1 : 0, c.rx, c.ry, c.rz, c.ux, c.uy, c.uz, c.fx, c.fy, c.fz, c.focal, r.w, r.h, PX, PZ, QX, QY, QZ, NX, NY, NZ, r.aside, r.beside ? 1 : 0, r.clear, r.dark, r.unseen ? 1 : 0, grand.edge]);
    now.bent[0].set(grand_1.BENT.imageA);
    now.bent[1].set(grand_1.BENT.imageC);
    now.bent[2].set(grand_1.BENT.imageS);
    now.bent[3].set(grand_1.BENT.twinC);
    now.bent[4].set(grand_1.BENT.twinS);
    k.begin();
    k.arcBegin();
    if (r.smear > 0)
        k.smear(now.sky.at, now.sky.long, r.smear);
    for (let n = 0; n < 3; n += 1) {
        const way = now.ways[n];
        if (way.is !== r.ways[n]) {
            way.is = r.ways[n];
            way.to.set(r.ways[n]);
        }
        k.stream(way.at, now.grains[n].at, now.grains[n].long, r.streams[n], r.clock, 3 + n, r.most);
    }
    k.crowd(now.star.at, now.star.long, r.crowd, r.clock);
    k.streaks(now.streak.at, now.streak.long, r.streaks, r.clock);
    laid.cells = k.count();
    laid.arcs = k.arcCount();
    // (Full: what did not go in would be missing.)
    return laid.cells >= CELLS || laid.arcs >= ARCS ? null : laid;
}
