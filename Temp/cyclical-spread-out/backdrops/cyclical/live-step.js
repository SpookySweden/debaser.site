"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.heartMass = void 0;
exports.makeLiveStepper = makeLiveStepper;
const powers_1 = require("../starfieldplus/powers");
const universe_1 = require("../starfieldplus/universe");
const nbody_1 = require("./nbody");
/**
 * PORTABLE: LIVESTEP. CYCLICAL OMEGA's true mutual gravity for the sandbox (SPEC-starfield-3.md, push 4): a powers.ts
 * `Stepper` where every free body pulls every other (planets too), instead of STARFIELDPLUS's `ownStep` where only suns,
 * holes and the well pull.
 *
 * - Kick-drift-kick leapfrog on a persistent nbody.ts `World` (all pairs, softened), so orbits stay closed and a step of h
 *   followed by -h returns where it began. Each call is one substep of `h`; the pull at its start is worked out afresh
 *   (collisions, adds and the hand may have changed anything since the last call), so a call costs two all-pairs passes.
 * - A HOLE pulls with its mass times `strength` (as ownStep); the gravity well is a fixed puller (45 x strength), never moved.
 * - The systems part is ownStep's: suns pull free bodies within 90; free suns (within 70, however heavy: BODY EDITOR F5, where
 *   ownStep lets anything of 10 or more reach across), holes and the well (from anywhere) pull systems;
 *   the moving systems drift. Systems are moved first, then the free bodies step through the field as it stands.
 * - A grabbed body is never moved (it still pulls the others); a grabbed system is not moved either.
 * - Free bodies' light (lx/ly/lz) points toward the hardest pull of a light (a system's sun, a free sun), as ownStep sets it.
 * - Moves positions and speeds only; never adds or removes a body, never changes the free list. No Math.random, no clock,
 *   no allocation per call once warmed up (the world and its scratch are grown to `freeCap(sb)` and kept).
 * - HEARTS (OMEGA-STRUCTURE part 9; DESIGN.md "The HEART"): a galaxy's supermassive hole, handed in as a list. It never moves
 *   and pulls free bodies only (not whole systems) within 6 of its radius, with its mass times `strength`, as a hole. A body
 *   that crosses its rim is swallowed: marked dead (powers.ts clears the dead away, as it does its own) with the sparks and
 *   flash a sun's swallow has. No hearts: every number as before, bit for bit.
 */
/** Suns pull free bodies only within this (the universe's units), as ownStep. */
const REACH = 90;
/** Free suns pull systems only within this (ownStep's 70). */
const SYS_REACH = 70;
/** Sparks at a heart's rim are carried along by nothing (a heart never moves). */
const STILL = { x: 0, y: 0, z: 0 };
/** A gone system's place for the pull pass: out of every reach. */
const FAR = 1e30;
/** The grid gives way to the plain loop if the systems spread over more cells than this (never in the universe's own size). */
const MOST_CELLS = 1 << 18;
/** A heart pulls within this many of its radii, whole up to HEART_WHOLE and fading to nothing at the edge (so nothing jolts). */
const HEART_REACH = 6;
const HEART_WHOLE = 4.5;
/**
 * A heart's mass from its radius: as the cube, so every heart takes the same time whatever its size. A body let go at rest 4
 * radii out crosses the rim in about 12 seconds; a round orbit there takes about 70.
 */
const heartMass = (r) => (0.55 * r * r * r) / powers_1.G;
exports.heartMass = heartMass;
function makeLiveStepper(opts = {}) {
    const soft = typeof opts.soft === 'number' && opts.soft >= 0 ? opts.soft : 0.05;
    const pairs = opts.forces ?? nbody_1.allPairs;
    const useGrid = opts.grid !== false;
    const hearts = opts.hearts ?? [];
    const quiet = opts.quiet === true;
    let world = (0, nbody_1.newWorld)({ soft, cap: 64 });
    let slot = new Int32Array(64); // world index -> index in sb.free
    let sunIdx = new Int32Array(64); // the free suns' world indices, listed each light pass
    let sysAt = new Float64Array(0); // each shown system's place this pass (x, y, z; FAR when gone)
    let onMoving = new Uint8Array(0); // which systems are on sb.moving this call (its `includes` per system was count x count)
    let cellStart = new Int32Array(0); // the grid: first item of each cell in cellItems
    let cellFill = new Int32Array(0);
    let cellItems = new Int32Array(0); // system indices by cell, ascending within a cell
    let cellOf = new Int32Array(0);
    let cand = new Int32Array(0); // 0 .. count - 1, for a body with no place
    let listStart = new Int32Array(0); // per cell: where its candidate list starts in pool (-1: not made this pass)
    let listLen = new Int32Array(0);
    let pool = new Int32Array(0); // the candidate lists, one after another
    let pulls = new Float64Array(4 * 8); // moving pullers for systems: x, y, z, m
    let far = new Uint8Array(8); // ...and whether each pulls across the galaxy (a hole, the well: 1) or within SYS_REACH (a sun: 0)
    const wellAt = { x: 0, y: 0, z: 0 };
    // What the last call's closing pull stood for: if the next call finds exactly this, that pull is the opening pull (half the cost).
    let seen = new Float64Array(64 * 5); // x, y, z, m, kind per body
    let seenN = -1;
    let seenSystems = null;
    let seenCount = -1;
    let seenStrength = Number.NaN;
    const seenWell = new Float64Array(4); // present, x, y, z
    let seenOff = new Float32Array(0);
    let seenHow = new Uint8Array(0);
    let seenGrown = new Float32Array(0);
    let seenHearts = new Float64Array(0); // x, y, z, m, r per heart, as the last call found them
    let seenHeartsN = 0;
    // The sparks' own dice (a fixed seed, so the same flight sparks the same way every time).
    let dice = 0x5bd1e995;
    const roll = () => {
        dice = (Math.imul(dice, 1664525) + 1013904223) >>> 0;
        return dice / 4294967296;
    };
    /** Today's loop (every system on every free body), kept as the reference `outerGrid` must equal bit for bit (the `grid: false` option runs it). */
    const outerAll = (sb, systems, count, strength, light) => {
        const w = world;
        const n = w.n;
        const e2 = 0.25;
        const well = sb.well;
        // CYCLICAL, push 4 (speed, the same numbers): each system's place read once a pass (a gone one far out of every reach),
        // and the free suns listed once, so the light pass is not every pair of bodies.
        if (sysAt.length < count * 3)
            sysAt = new Float64Array(count * 3);
        for (let k = 0; k < count; k += 1) {
            const gone = sb.how[k] === powers_1.GONE;
            const system = systems[k];
            sysAt[k * 3] = gone ? FAR : system.x + sb.off[k * 3];
            sysAt[k * 3 + 1] = gone ? FAR : system.y + sb.off[k * 3 + 1];
            sysAt[k * 3 + 2] = gone ? FAR : system.z + sb.off[k * 3 + 2];
        }
        let suns = 0;
        if (light)
            for (let j = 0; j < n; j += 1)
                if (w.kind[j] === powers_1.SUN)
                    sunIdx[suns++] = j;
        for (let i = 0; i < n; i += 1) {
            const b = sb.free[slot[i]];
            let ax = 0;
            let ay = 0;
            let az = 0;
            let hardest = 0;
            let lx = 0;
            let ly = 0;
            let lz = 0;
            const bx = w.x[i];
            const by = w.y[i];
            const bz = w.z[i];
            for (let k = 0; k < count; k += 1) {
                const dx = sysAt[k * 3] - bx;
                const dz = sysAt[k * 3 + 2] - bz;
                if (dx > REACH || dx < -REACH || dz > REACH || dz < -REACH)
                    continue;
                const dy = sysAt[k * 3 + 1] - by;
                const r2 = dx * dx + dy * dy + dz * dz + e2;
                if (r2 > REACH * REACH)
                    continue;
                const d = Math.sqrt(r2);
                const a = (powers_1.G * (0, powers_1.massOf)(sb, systems[k], k)) / (r2 * d);
                ax += dx * a;
                ay += dy * a;
                az += dz * a;
                if (a * d > hardest) {
                    hardest = a * d;
                    lx = dx / d;
                    ly = dy / d;
                    lz = dz / d;
                }
            }
            if (well !== null) {
                const dx = well.x - bx;
                const dy = well.y - by;
                const dz = well.z - bz;
                const r2 = dx * dx + dy * dy + dz * dz + e2;
                if (r2 >= 0.3) {
                    const a = (powers_1.G * 45 * strength) / (r2 * Math.sqrt(r2));
                    ax += dx * a;
                    ay += dy * a;
                    az += dz * a;
                }
            }
            if (light) {
                // A free sun is a light too: the hardest pull of any light.
                for (let s = 0; s < suns; s += 1) {
                    const j = sunIdx[s];
                    if (j === i)
                        continue;
                    const dx = w.x[j] - bx;
                    const dy = w.y[j] - by;
                    const dz = w.z[j] - bz;
                    const r2 = dx * dx + dy * dy + dz * dz + e2;
                    const d = Math.sqrt(r2);
                    const a = (powers_1.G * w.m[j]) / (r2 * d);
                    if (a * d > hardest) {
                        hardest = a * d;
                        lx = dx / d;
                        ly = dy / d;
                        lz = dz / d;
                    }
                }
                if (hardest > 0) {
                    b.lx = lx;
                    b.ly = ly;
                    b.lz = lz;
                }
            }
            w.ax[i] += ax;
            w.ay[i] += ay;
            w.az[i] += az;
        }
    };
    /**
     * The pull of everything but the free bodies on each free body (suns of systems, the well); fills light when asked.
     * CYCLICAL scale: the systems are bucketed once a pass in cells of REACH on x/z, and a body visits only its own cell and the
     * eight round it (a system farther than REACH on x or z is skipped anyway), so the cost is bodies x a handful, not bodies x
     * every system. The same numbers as outerAll, bit for bit.
     */
    const outerGrid = (sb, systems, count, strength, light) => {
        const w = world;
        const n = w.n;
        const e2 = 0.25;
        const well = sb.well;
        // CYCLICAL, push 4 (speed, the same numbers): each system's place read once a pass (a gone one far out of every reach),
        // and the free suns listed once, so the light pass is not every pair of bodies.
        if (sysAt.length < count * 3)
            sysAt = new Float64Array(count * 3);
        for (let k = 0; k < count; k += 1) {
            const gone = sb.how[k] === powers_1.GONE;
            const system = systems[k];
            sysAt[k * 3] = gone ? FAR : system.x + sb.off[k * 3];
            sysAt[k * 3 + 1] = gone ? FAR : system.y + sb.off[k * 3 + 1];
            sysAt[k * 3 + 2] = gone ? FAR : system.z + sb.off[k * 3 + 2];
        }
        // ---- the grid: counting sort of the shown systems into cells, ascending system index within a cell ----
        let minCx = Infinity;
        let maxCx = -Infinity;
        let minCz = Infinity;
        let maxCz = -Infinity;
        let finite = true;
        for (let k = 0; k < count; k += 1) {
            if (sb.how[k] === powers_1.GONE)
                continue;
            const sx = sysAt[k * 3];
            const sz = sysAt[k * 3 + 2];
            if (sx - sx !== 0 || sz - sz !== 0 || sysAt[k * 3 + 1] - sysAt[k * 3 + 1] !== 0) {
                finite = false;
                break;
            }
            const cx = Math.floor(sx / REACH);
            const cz = Math.floor(sz / REACH);
            if (cx < minCx)
                minCx = cx;
            if (cx > maxCx)
                maxCx = cx;
            if (cz < minCz)
                minCz = cz;
            if (cz > maxCz)
                maxCz = cz;
        }
        if (!finite)
            return outerAll(sb, systems, count, strength, light);
        const nx = maxCx >= minCx ? maxCx - minCx + 1 : 0;
        const nz = maxCz >= minCz ? maxCz - minCz + 1 : 0;
        if ((nx + 2) * (nz + 2) > MOST_CELLS)
            return outerAll(sb, systems, count, strength, light);
        if (cellStart.length < nx * nz + 1)
            cellStart = new Int32Array(nx * nz + 1);
        if (cellItems.length < count) {
            cellItems = new Int32Array(count);
            cellOf = new Int32Array(count);
        }
        if (cand.length < count)
            cand = new Int32Array(count);
        cellStart.fill(0, 0, nx * nz + 1);
        for (let k = 0; k < count; k += 1) {
            if (sb.how[k] === powers_1.GONE) {
                cellOf[k] = -1;
                continue;
            }
            const c = (Math.floor(sysAt[k * 3 + 2] / REACH) - minCz) * nx + (Math.floor(sysAt[k * 3] / REACH) - minCx);
            cellOf[k] = c;
            cellStart[c + 1] += 1;
        }
        for (let c = 0; c < nx * nz; c += 1)
            cellStart[c + 1] += cellStart[c];
        if (cellFill.length < nx * nz)
            cellFill = new Int32Array(nx * nz);
        for (let c = 0; c < nx * nz; c += 1)
            cellFill[c] = cellStart[c];
        for (let k = 0; k < count; k += 1)
            if (cellOf[k] >= 0)
                cellItems[cellFill[cellOf[k]]++] = k;
        // Each cell's candidate list (its block of nine cells, ascending system index) is made the first time a body needs it
        // this pass and shared by every body in that cell. The cells run one past the systems' own on every side.
        const ex = nx + 2;
        const ez = nz + 2;
        if (listStart.length < ex * ez) {
            listStart = new Int32Array(ex * ez);
            listLen = new Int32Array(ex * ez);
        }
        listStart.fill(-1, 0, ex * ez);
        let poolUsed = 0;
        let suns = 0;
        if (light)
            for (let j = 0; j < n; j += 1)
                if (w.kind[j] === powers_1.SUN)
                    sunIdx[suns++] = j;
        for (let i = 0; i < n; i += 1) {
            const b = sb.free[slot[i]];
            let ax = 0;
            let ay = 0;
            let az = 0;
            let hardest = 0;
            let lx = 0;
            let ly = 0;
            let lz = 0;
            const bx = w.x[i];
            const by = w.y[i];
            const bz = w.z[i];
            // The candidates: the systems in this body's cell and the eight round it, in ascending system index (so every sum is
            // taken in the order outerAll takes it). A body with no place (NaN) takes every system, as outerAll does.
            let src = pool;
            let off = 0;
            let nc = 0;
            if (bx - bx === 0 && bz - bz === 0) {
                const gx = Math.floor(bx / REACH) - minCx;
                const gz = Math.floor(bz / REACH) - minCz;
                if (gx >= -1 && gx <= nx && gz >= -1 && gz <= nz) {
                    const key = (gz + 1) * ex + gx + 1;
                    if (listStart[key] < 0) {
                        if (pool.length < poolUsed + count) {
                            const grown = new Int32Array(Math.max(pool.length * 2, poolUsed + count));
                            grown.set(pool);
                            pool = grown;
                        }
                        let made = 0;
                        for (let cz = gz - 1; cz <= gz + 1; cz += 1) {
                            if (cz < 0 || cz >= nz)
                                continue;
                            for (let cx = gx - 1; cx <= gx + 1; cx += 1) {
                                if (cx < 0 || cx >= nx)
                                    continue;
                                const cell = cz * nx + cx;
                                for (let p = cellStart[cell]; p < cellStart[cell + 1]; p += 1)
                                    pool[poolUsed + made++] = cellItems[p];
                            }
                        }
                        for (let p = 1; p < made; p += 1) {
                            const v = pool[poolUsed + p];
                            let q = p - 1;
                            while (q >= 0 && pool[poolUsed + q] > v) {
                                pool[poolUsed + q + 1] = pool[poolUsed + q];
                                q -= 1;
                            }
                            pool[poolUsed + q + 1] = v;
                        }
                        listStart[key] = poolUsed;
                        listLen[key] = made;
                        poolUsed += made;
                    }
                    src = pool;
                    off = listStart[key];
                    nc = listLen[key];
                }
            }
            else {
                for (let k = 0; k < count; k += 1)
                    cand[k] = k;
                src = cand;
                nc = count;
            }
            for (let c = 0; c < nc; c += 1) {
                const k = src[off + c];
                const dx = sysAt[k * 3] - bx;
                const dz = sysAt[k * 3 + 2] - bz;
                if (dx > REACH || dx < -REACH || dz > REACH || dz < -REACH)
                    continue;
                const dy = sysAt[k * 3 + 1] - by;
                const r2 = dx * dx + dy * dy + dz * dz + e2;
                if (r2 > REACH * REACH)
                    continue;
                const d = Math.sqrt(r2);
                const a = (powers_1.G * (0, powers_1.massOf)(sb, systems[k], k)) / (r2 * d);
                ax += dx * a;
                ay += dy * a;
                az += dz * a;
                if (a * d > hardest) {
                    hardest = a * d;
                    lx = dx / d;
                    ly = dy / d;
                    lz = dz / d;
                }
            }
            if (well !== null) {
                const dx = well.x - bx;
                const dy = well.y - by;
                const dz = well.z - bz;
                const r2 = dx * dx + dy * dy + dz * dz + e2;
                if (r2 >= 0.3) {
                    const a = (powers_1.G * 45 * strength) / (r2 * Math.sqrt(r2));
                    ax += dx * a;
                    ay += dy * a;
                    az += dz * a;
                }
            }
            if (light) {
                // A free sun is a light too: the hardest pull of any light.
                for (let s = 0; s < suns; s += 1) {
                    const j = sunIdx[s];
                    if (j === i)
                        continue;
                    const dx = w.x[j] - bx;
                    const dy = w.y[j] - by;
                    const dz = w.z[j] - bz;
                    const r2 = dx * dx + dy * dy + dz * dz + e2;
                    const d = Math.sqrt(r2);
                    const a = (powers_1.G * w.m[j]) / (r2 * d);
                    if (a * d > hardest) {
                        hardest = a * d;
                        lx = dx / d;
                        ly = dy / d;
                        lz = dz / d;
                    }
                }
                if (hardest > 0) {
                    b.lx = lx;
                    b.ly = ly;
                    b.lz = lz;
                }
            }
            w.ax[i] += ax;
            w.ay[i] += ay;
            w.az[i] += az;
        }
    };
    const outer = (sb, systems, count, strength, light) => {
        if (useGrid)
            outerGrid(sb, systems, count, strength, light);
        else
            outerAll(sb, systems, count, strength, light);
    };
    const accelerate = (sb, systems, count, strength, light) => {
        pairs(world);
        outer(sb, systems, count, strength, light);
        for (const heart of hearts)
            heartPull(heart, strength);
    };
    /** One heart's pull on every free body within its reach. */
    const heartPull = (heart, strength) => {
        const w = world;
        const reach = heart.r * HEART_REACH;
        const whole = heart.r * HEART_WHOLE;
        for (let i = 0; i < w.n; i += 1) {
            const dx = heart.x - w.x[i];
            const dy = heart.y - w.y[i];
            const dz = heart.z - w.z[i];
            const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
            // At its very middle there is no way to pull (a body is swallowed long before: this is one held there by the hand).
            if (!(d < reach) || d < heart.r * 0.05)
                continue;
            const u = d <= whole ? 1 : (reach - d) / (reach - whole);
            const a = (powers_1.G * heart.m * strength * u * u * (3 - 2 * u)) / (d * d * d);
            w.ax[i] += dx * a;
            w.ay[i] += dy * a;
            w.az[i] += dz * a;
        }
    };
    /** Whether the hearts are just as the last call found them. */
    const heartsAsSeen = () => {
        if (seenHeartsN !== hearts.length)
            return false;
        for (let i = 0; i < hearts.length; i += 1) {
            const heart = hearts[i];
            if (seenHearts[i * 5] !== heart.x || seenHearts[i * 5 + 1] !== heart.y || seenHearts[i * 5 + 2] !== heart.z || seenHearts[i * 5 + 3] !== heart.m || seenHearts[i * 5 + 4] !== heart.r)
                return false;
        }
        return true;
    };
    /** Every body past a heart's rim is swallowed (one in the hand never is: the hand has it). */
    const swallow = (sb) => {
        for (const heart of hearts) {
            for (let i = 0; i < world.n; i += 1) {
                const b = sb.free[slot[i]];
                if (!b.alive || (sb.grab !== null && sb.grab.body === b))
                    continue;
                const dx = b.x - heart.x;
                const dy = b.y - heart.y;
                const dz = b.z - heart.z;
                if (dx * dx + dy * dy + dz * dz > heart.r * heart.r)
                    continue;
                b.alive = false;
                if (!quiet) {
                    const sun = b.kind !== powers_1.PLANET;
                    (0, powers_1.burst)(sb, b, STILL, sun ? 160 : 30, Math.max(sun ? 12 : 6, heart.r * 0.5), b.tone, roll);
                    (0, powers_1.flash)(sb, b, sun ? 10 : 3, b.heat);
                }
                // CRASH MARKS (X1): told to the galaxy's record, as every crash is (a quiet stepper, the foresight's copy, tells it too: a coming swallow is foreseen).
                sb.onCrash?.({ t: Number.NaN, x: b.x, y: b.y, z: b.z, a: { kind: powers_1.HOLE, m: heart.m, body: null, system: -1, planet: -1, heart: true }, b: { kind: b.kind, m: b.m, body: b, system: -1, planet: -1 }, fast: true, outcome: 'swallowed', lumps: [] });
            }
        }
    };
    return (sb, systems, count, h, strength) => {
        const cap = (0, powers_1.freeCap)(sb);
        // Warm-up: the world and the scratch grow to what the state may hold, and are kept.
        const need = Math.max(cap, sb.free.length);
        if (world.cap < need) {
            world = (0, nbody_1.newWorld)({ soft, cap: need });
            slot = new Int32Array(world.cap);
            sunIdx = new Int32Array(world.cap);
            seenN = -1; // the new world holds no pull
        }
        // ---- the systems (ownStep's part) ----
        const free = sb.free;
        let np = 0;
        const grabbedSystem = sb.grab !== null && sb.grab.what === 'system' ? sb.grab.index : -1;
        const need4 = (free.length + 1) * 4;
        if (pulls.length < need4)
            pulls = new Float64Array(need4 * 2);
        if (far.length < free.length + 1)
            far = new Uint8Array((free.length + 1) * 2);
        for (let i = 0; i < free.length; i += 1) {
            const b = free[i];
            if (!b.alive || b.kind === powers_1.PLANET)
                continue; // planets do not pull systems
            pulls[np * 4] = b.x;
            pulls[np * 4 + 1] = b.y;
            pulls[np * 4 + 2] = b.z;
            pulls[np * 4 + 3] = b.m * (b.kind === powers_1.HOLE ? strength : 1);
            far[np] = b.kind === powers_1.HOLE ? 1 : 0;
            np += 1;
        }
        if (sb.well !== null) {
            wellAt.x = sb.well.x;
            wellAt.y = sb.well.y;
            wellAt.z = sb.well.z;
            pulls[np * 4] = wellAt.x;
            pulls[np * 4 + 1] = wellAt.y;
            pulls[np * 4 + 2] = wellAt.z;
            pulls[np * 4 + 3] = 45 * strength;
            far[np] = 1;
            np += 1;
        }
        if (np > 0) {
            if (onMoving.length < count)
                onMoving = new Uint8Array(Math.max(count, universe_1.MOST_SYSTEMS));
            onMoving.fill(0, 0, count);
            for (const k of sb.moving)
                if (k < count)
                    onMoving[k] = 1;
            for (let k = 0; k < count; k += 1) {
                if (sb.how[k] === powers_1.GONE || k === grabbedSystem)
                    continue;
                const system = systems[k];
                const cx = system.x + sb.off[k * 3];
                const cy = system.y + sb.off[k * 3 + 1];
                const cz = system.z + sb.off[k * 3 + 2];
                let moved = false;
                for (let p = 0; p < np; p += 1) {
                    const pm = pulls[p * 4 + 3];
                    const dx = pulls[p * 4] - cx;
                    const dy = pulls[p * 4 + 1] - cy;
                    const dz = pulls[p * 4 + 2] - cz;
                    const r2 = dx * dx + dy * dy + dz * dz + 1;
                    // BODY EDITOR F5: by its kind, not its mass (a sun edited to 50 suns pulled every system in the galaxy).
                    if (far[p] === 0 && r2 > SYS_REACH * SYS_REACH)
                        continue;
                    const a = (powers_1.G * pm) / (r2 * Math.sqrt(r2));
                    sb.vel[k * 3] += dx * a * h;
                    sb.vel[k * 3 + 1] += dy * a * h;
                    sb.vel[k * 3 + 2] += dz * a * h;
                    moved = true;
                }
                if (moved && onMoving[k] === 0) {
                    onMoving[k] = 1;
                    sb.moving.push(k);
                }
            }
        }
        for (const k of sb.moving) {
            if (k === grabbedSystem)
                continue;
            sb.off[k * 3] += sb.vel[k * 3] * h;
            sb.off[k * 3 + 1] += sb.vel[k * 3 + 1] * h;
            sb.off[k * 3 + 2] += sb.vel[k * 3 + 2] * h;
        }
        // ---- the free bodies: every alive one into the world, leapfrog, back out ----
        (0, nbody_1.clearWorld)(world);
        const w = world;
        let held = -1;
        let n = 0;
        for (let i = 0; i < free.length; i += 1) {
            const b = free[i];
            if (!b.alive)
                continue;
            if (sb.grab !== null && sb.grab.body === b)
                held = n;
            slot[n] = i;
            w.kind[n] = b.kind;
            w.x[n] = b.x;
            w.y[n] = b.y;
            w.z[n] = b.z;
            w.vx[n] = b.vx;
            w.vy[n] = b.vy;
            w.vz[n] = b.vz;
            w.m[n] = b.m * (b.kind === powers_1.HOLE ? strength : 1);
            n += 1;
        }
        w.n = n;
        if (n === 0)
            return;
        const half = h * 0.5;
        // The closing pull of the last call is this call's opening pull when nothing it depended on has changed since.
        let same = seenN === n && seenSystems === systems && seenCount === count && seenStrength === strength && seen.length >= n * 5;
        if (same) {
            const well = sb.well;
            same = well === null ? seenWell[0] === 0 : seenWell[0] === 1 && seenWell[1] === well.x && seenWell[2] === well.y && seenWell[3] === well.z;
        }
        if (same) {
            same = seenOff.length === sb.off.length && seenHow.length === sb.how.length && seenGrown.length === sb.grown.length;
            for (let k = 0; same && k < count * 3; k += 1)
                if (seenOff[k] !== sb.off[k])
                    same = false;
            for (let k = 0; same && k < count; k += 1)
                if (seenHow[k] !== sb.how[k] || seenGrown[k] !== sb.grown[k])
                    same = false;
        }
        for (let i = 0; same && i < n; i += 1) {
            if (seen[i * 5] !== w.x[i] || seen[i * 5 + 1] !== w.y[i] || seen[i * 5 + 2] !== w.z[i] || seen[i * 5 + 3] !== w.m[i] || seen[i * 5 + 4] !== w.kind[i])
                same = false;
        }
        if (same && !heartsAsSeen())
            same = false;
        if (!same)
            accelerate(sb, systems, count, strength, false);
        for (let i = 0; i < n; i += 1) {
            if (i === held)
                continue;
            w.vx[i] += w.ax[i] * half;
            w.vy[i] += w.ay[i] * half;
            w.vz[i] += w.az[i] * half;
            w.x[i] += w.vx[i] * h;
            w.y[i] += w.vy[i] * h;
            w.z[i] += w.vz[i] * h;
        }
        accelerate(sb, systems, count, strength, true);
        for (let i = 0; i < n; i += 1) {
            const b = free[slot[i]];
            if (i === held)
                continue;
            b.vx = w.vx[i] + w.ax[i] * half;
            b.vy = w.vy[i] + w.ay[i] * half;
            b.vz = w.vz[i] + w.az[i] * half;
            b.x = w.x[i];
            b.y = w.y[i];
            b.z = w.z[i];
        }
        // Remember what the closing pull (still in the world's ax/ay/az) stands for.
        if (seen.length < n * 5)
            seen = new Float64Array(w.cap * 5);
        for (let i = 0; i < n; i += 1) {
            seen[i * 5] = w.x[i];
            seen[i * 5 + 1] = w.y[i];
            seen[i * 5 + 2] = w.z[i];
            seen[i * 5 + 3] = w.m[i];
            seen[i * 5 + 4] = w.kind[i];
        }
        seenN = n;
        seenSystems = systems;
        seenCount = count;
        seenStrength = strength;
        seenWell[0] = sb.well === null ? 0 : 1;
        if (sb.well !== null) {
            seenWell[1] = sb.well.x;
            seenWell[2] = sb.well.y;
            seenWell[3] = sb.well.z;
        }
        if (seenOff.length !== sb.off.length)
            seenOff = new Float32Array(sb.off.length);
        if (seenHow.length !== sb.how.length)
            seenHow = new Uint8Array(sb.how.length);
        if (seenGrown.length !== sb.grown.length)
            seenGrown = new Float32Array(sb.grown.length);
        seenOff.set(sb.off);
        seenHow.set(sb.how);
        seenGrown.set(sb.grown);
        if (seenHearts.length < hearts.length * 5)
            seenHearts = new Float64Array(hearts.length * 5);
        for (let i = 0; i < hearts.length; i += 1) {
            const heart = hearts[i];
            seenHearts[i * 5] = heart.x;
            seenHearts[i * 5 + 1] = heart.y;
            seenHearts[i * 5 + 2] = heart.z;
            seenHearts[i * 5 + 3] = heart.m;
            seenHearts[i * 5 + 4] = heart.r;
        }
        seenHeartsN = hearts.length;
        if (hearts.length > 0)
            swallow(sb);
    };
}
