"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REST_MS = exports.DEEP_MOST = exports.HIGH = exports.ROUND = exports.DRAWN_TO = exports.KEPT_BYTES = exports.KEPT_MOST = void 0;
exports.touchedBy = touchedBy;
exports.touchedByFan = touchedByFan;
exports.wantedAt = wantedAt;
exports.makeLandHand = makeLandHand;
/**
 * THE PAGE'S SIDE OF THE GROWN LAND: which pieces are wanted as the camera comes down, which helper grows which, what is kept. It draws nothing: `landOf` is what
 * the picture will read (`ask.ts`). Loaded only once `GROWN.rain` is on (`switch.ts`, `boot.ts`).
 *
 * WHEN it grows: a second thread at work slows the page's own by about a third on Luke's laptop, whatever it does (measured 2026-12-23), so land grown in a fall is paid
 * for by the picture. As much as can be is done before it: the whole world's land from the first picture of a world, REGION under the camera while one only looks at it from
 * orbit. In the fall itself one helper grows, a piece at a time with a rest after each, and only what will be seen; all else once the camera has come to rest.
 *
 * How land and tiles share the two helpers: every tile is asked for as before and nothing waits for land; a helper has at most two pieces, and grows in slices of
 * a few milliseconds with the tiles that have come in baked between them (`helper.ts`). So a tile waits one slice at the most where it comes alone, and where many wait in a row land has one slice after every third.
 */
const tiles_1 = require("../tiles");
const ball_1 = require("./ball");
const deep_switch_1 = require("./deep-switch");
const deltas_1 = require("./deltas");
const deltas_make_1 = require("./deltas-make");
const helper_1 = require("./helper");
const ask_1 = require("./ask");
const banks_1 = require("./banks");
const ground_1 = require("./ground");
const ice_1 = require("./ice");
const pieces_1 = require("./pieces");
/** Pieces kept in all, by number and by bytes; the farthest from where the camera is coming to go first. And the worlds whose land is kept. */
exports.KEPT_MOST = 120;
exports.KEPT_BYTES = 40000000;
const WORLDS_MOST = 3;
/** Pieces out at once: one helper alone grows, and rests after each. But from out in space, where a picture is cheap, both do, so that a fall finds its land there. */
const OUT_MOST = 1;
const OUT_FAR = 2;
/** How far round the coming place each fineness is wanted (radians), and from what height (radii over the ground) down: both of them while one still looks from orbit, so that a fall finds its land there. */
/** (WORLD LADDER: each finer level for a picture half as high again as the one that first shows it, over so much of one of its pieces; and the last that a tile's samples can show, `tiles.ts` MOST_LEVEL.) */
exports.DRAWN_TO = 6;
exports.ROUND = [0, 0.2, 0.1, ...ball_1.ACROSS.slice(3).map((n) => 1.6 / n)];
exports.HIGH = [0, 8, 8, ...ball_1.ACROSS.slice(3).map((n) => 28 / n)];
/** So many of its pieces are kept in all; the farthest go first. */
exports.DEEP_MOST = 80;
/** DELTAS are worked out from this height down, all of a world's, those he may come down by first (so near: radians, squared); in a fall only these, and low down those in sight. */
const FANS_HIGH = 6;
const FANS_FALL = 0.3 * 0.3;
/** Just come down, the picture is dearest: for so long (milliseconds) only what lies this near under him is grown. */
const LANDED_MS = 400;
const UNDERFOOT = 0.03;
/** With no helper threads the page grows the land itself, so many milliseconds a picture. */
const OWN_MS = 2.5;
const WIDER = 1.5;
/** A camera that loses this share of its height between two looks is falling. The one helper that grows then rests so long after each piece (milliseconds). */
const FALLS = 0.01;
exports.REST_MS = 40;
/** Looking from far out the picture is cheap, and a fall may come at any time: a shorter one there. */
const REST_FAR_MS = 8;
const FAR = 1;
/** The coming place and height are where the camera would be in so long (seconds) if it went on as it does. */
const AHEAD = 1.4;
/** A place is wanted again only so often (milliseconds): the helpers' answers ask on by themselves. */
const LOOK_MS = 60;
const P = new Float64Array(3);
const middleOf = (name) => {
    const p = (0, ball_1.whereIs)(name);
    (0, tiles_1.facePoint)(p.f, p.a0 + p.side / 2, p.b0 + p.side / 2, P);
    return P;
};
const apart = (name, at) => {
    const m = middleOf(name);
    const [x, y, z] = [m[0] - at[0], m[1] - at[1], m[2] - at[2]];
    return x * x + y * y + z * z;
};
const apart2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
/** The picture's middle counts while it lies no farther off than this (radians): one looks at the ground then, not at the sky's edge. */
const LOOKS = 0.3;
/** Which tiles a piece that came in (or was let go) changes: those that look at the ground finely enough to see it, on it or so near its side that its coming lets their own land out to it (`ground.ts`). */
const REACHES = 0.4;
const Q = new Float64Array(3);
function touchedBy(name) {
    const { l } = (0, ball_1.whereIs)(name);
    const { side } = (0, ball_1.whereIs)(name);
    const m = [...middleOf(name)];
    const r = side * (0.72 + REACHES);
    return (t) => {
        const [a, b] = [t.a0 + t.side / 2, t.b0 + t.side / 2];
        // (By its finest sample: they lie closer toward a face's corner.)
        if ((0, ask_1.levelFor)((0, tiles_1.footprintAt)(t.level, Math.abs(a) + t.side / 2, Math.abs(b) + t.side / 2), Math.max(l, ball_1.FINEST)) <= l - 1)
            return false;
        (0, tiles_1.facePoint)(t.face, a, b, Q);
        const [x, y, z] = [Q[0] - m[0], Q[1] - m[1], Q[2] - m[2]];
        const far = r + t.side * 0.72;
        return x * x + y * y + z * z < far * far;
    };
}
/** ...and those a delta changes: from orbit down, every one it lies in. */
function touchedByFan(fan) {
    return (t) => {
        (0, tiles_1.facePoint)(t.face, t.a0 + t.side / 2, t.b0 + t.side / 2, Q);
        const [x, y, z] = [Q[0] - fan.at[0], Q[1] - fan.at[1], Q[2] - fan.at[2]];
        const far = deltas_1.HALF * 1.45 + t.side * 0.72;
        return x * x + y * y + z * z < far * far;
    };
}
/** Whether a piece is kept, COUNTRY's or the ladder's. */
const has = (land, name) => land.kept.has(name) || (land.deep !== undefined && land.deep.has(name));
const put = (land, p) => {
    if ((0, ball_1.whereIs)(p.name).l > ball_1.FINEST)
        (land.deep ?? (land.deep = new Map())).set(p.name, p);
    else
        land.kept.set(p.name, p);
};
/** The pieces wanted at a place from so high, its parents among them: coarse first, then the nearest. `round`: so much wider all round; `most`: the finest there is. */
function wantedAt(at, high, round = 1, most = ball_1.FINEST) {
    const el = Math.sqrt(at[0] * at[0] + at[2] * at[2]) || 1;
    const e = [at[2] / el, 0, -at[0] / el];
    const n = [at[1] * e[2], at[2] * e[0] - at[0] * e[2], -at[1] * e[0]];
    const found = new Set();
    for (let l = 1; l <= most; l += 1) {
        if (high > exports.HIGH[l])
            break;
        // (Every piece that has a say anywhere in that round, its joints among them: asked at places closer together than two blends are wide.)
        // (The ladder's no wider than what is seen: so many small ones would fill the memory of three threads.)
        const r = exports.ROUND[l] * (l > ball_1.FINEST ? 1 : round);
        const step = Math.min(r / 2, (0.3 / ball_1.ACROSS[l]));
        const many = Math.ceil(r / step);
        for (let v = -many; v <= many; v += 1) {
            for (let u = -many; u <= many; u += 1) {
                const [a, b] = [u * step, v * step];
                if (a * a + b * b > r * r)
                    continue;
                const said = (0, ball_1.whoAt)(l, at[0] + a * e[0] + b * n[0], at[1] + a * e[1] + b * n[1], at[2] + a * e[2] + b * n[2]);
                for (let k = 0; k < said; k += 1)
                    found.add(ball_1.WHO.name[k]);
            }
        }
    }
    for (const name of [...found]) {
        const more = [name];
        while (more.length > 0) {
            for (const p of (0, pieces_1.parentsOf)(more.pop())) {
                if (found.has(p))
                    continue;
                found.add(p);
                more.push(p);
            }
        }
    }
    const far = new Map([...found].map((name) => [name, apart(name, at)]));
    return [...found].sort((a, b) => (0, ball_1.whereIs)(a).l - (0, ball_1.whereIs)(b).l || far.get(a) - far.get(b) || a - b);
}
function makeLandHand(now = () => performance.now()) {
    const helpers = new Set();
    const lands = new Map();
    const jobs = new Map();
    let nextId = 0;
    const told = { out: 0, want: 0, dropped: 0, grown: 0, ms: 0, bytes: 0, sent: 0, fans: 0 };
    const letGo = (job, tell) => {
        jobs.delete(job.id);
        job.helper.out -= 1;
        told.out = jobs.size;
        if (!tell)
            return;
        told.dropped += 1;
        job.helper.post({ type: 'land-drop', id: job.id });
    };
    /** The farthest pieces let go, by number and by bytes, but none that is wanted. */
    const limit = (k) => {
        const all = [...lands.values()].reduce((n, o) => n + o.land.kept.size, 0);
        told.bytes = all * (0, pieces_1.bytesOf)(k.land);
        let over = all - Math.min(exports.KEPT_MOST, Math.floor(exports.KEPT_BYTES / (0, pieces_1.bytesOf)(k.land)));
        for (const o of lands.values()) {
            if (over <= 0)
                break;
            const wanted = new Set(o === k ? [...k.want, ...k.fanPieces] : []);
            const far = [...o.land.kept.keys()].filter((n) => !wanted.has(n)).map((n) => [n, apart(n, k.at)]).sort((a, b) => b[1] - a[1]).slice(0, over).map(([n]) => n);
            over -= far.length;
            for (const n of far)
                o.land.kept.delete(n);
            for (const h of helpers) {
                if (h.bound !== o.w || far.length === 0)
                    continue;
                for (const n of far)
                    h.has.delete(n);
                h.post({ type: 'land-forget', names: far });
            }
        }
        told.bytes = [...lands.values()].reduce((n, o) => n + o.land.kept.size * (0, pieces_1.bytesOf)(o.land) + (o.land.deep?.size ?? 0) * deep_switch_1.DEEP_BYTES, 0);
        for (const o of lands.values()) {
            const { deep } = o.land;
            if (deep === undefined || deep.size === 0)
                continue;
            const wanted = new Set(o === k ? k.want : []);
            // (Another world's go at once: he is not coming down there now.)
            const most = o === k ? exports.DEEP_MOST : 0;
            const far = [...deep.keys()].filter((n) => !wanted.has(n)).map((n) => [n, apart(n, k.at)]).sort((a, b) => b[1] - a[1]).slice(0, Math.max(0, deep.size - most)).map(([n]) => n);
            for (const n of far)
                deep.delete(n);
            for (const h of helpers) {
                if (h.bound !== o.w || far.length === 0)
                    continue;
                for (const n of far)
                    h.has.delete(n);
                h.post({ type: 'land-forget', names: far });
            }
        }
    };
    /** What a helper lacks of a land is sent to it. */
    const share = (h, k) => {
        if (h.bound !== k.w || k.land.world === null)
            return;
        const lacks = [...k.land.kept.values()].filter((p) => !h.has.has(p.name));
        const fans = (k.w.deltas?.fans ?? []).filter((f) => !h.fans.has(f.k));
        const deep = k.land.deep === undefined ? [] : [...k.land.deep.values()].filter((p) => !h.has.has(p.name));
        if (h.world && lacks.length === 0 && fans.length === 0 && deep.length === 0)
            return;
        h.post({ type: 'land-have', world: h.world ? null : k.land.world, pieces: lacks, ...(deep.length === 0 ? {} : { deep }), ...(fans.length === 0 ? {} : { fans }) });
        for (const f of fans)
            h.fans.add(f.k);
        h.world = true;
        for (const p of lacks)
            h.has.add(p.name);
        for (const p of deep)
            h.has.add(p.name);
    };
    const isOut = (k, name) => {
        for (const j of jobs.values())
            if (j.land === k && j.name === name)
                return true;
        return false;
    };
    /** DELTAS: what the nearest one that is still to be made asks for next (a piece it is made from, or itself), of what no helper has in hand. */
    const fanNext = (k, among) => {
        k.fanPieces.clear();
        for (const m of k.fans.slice(0, among)) {
            if (k.fansDone.has(m) || isOut(k, helper_1.FIRST_FAN - m))
                continue;
            const needs = (0, deltas_make_1.fanNeeds)(k.land, m);
            // (Those it has are not let go while it waits for the others.)
            for (const n of needs)
                k.fanPieces.add(n);
            if (needs.length === 0)
                return helper_1.FIRST_FAN - m;
            const next = needs.find((n) => !isOut(k, n) && (0, pieces_1.parentsOf)(n).every((p) => k.land.kept.has(p)));
            if (next !== undefined)
                return next;
        }
        return undefined;
    };
    /** The next wanted piece whose parents are in, if it is time for one: -1 the whole world's, undefined none. */
    const nextOf = (k) => {
        if (k.land.world === null)
            return isOut(k, -1) ? undefined : -1;
        const t = now();
        if (t < k.rest)
            return undefined;
        // (The first second on the ground only what lies right under him.)
        const early = !k.falling && t >= k.fell && t - k.fell < LANDED_MS;
        // (A coast that changes is seen from farther off than the finest land: a delta he may come down by comes before that, and after REGION; the others when all under him is in.)
        let asked = early;
        for (const name of k.want) {
            if (!asked && (0, ball_1.whereIs)(name).l === ball_1.FINEST) {
                asked = true;
                const next = fanNext(k, k.fansNear);
                if (next !== undefined)
                    return next;
            }
            if (has(k.land, name) || isOut(k, name) || (0, pieces_1.parentsOf)(name).some((p) => !has(k.land, p)))
                continue;
            if (early && apart(name, k.at) > ((0, ball_1.whereIs)(name).side * 0.5 + UNDERFOOT) ** 2)
                continue;
            return name;
        }
        return early ? undefined : fanNext(k, k.fans.length);
    };
    const count = (k) => {
        told.want = k.want.filter((n) => !has(k.land, n)).length + k.fans.filter((m) => !k.fansDone.has(m)).length;
    };
    /** The helper with the least to grow is given the next piece; of two alike the last (the first has the rivers to work out, and more of the tiles). */
    const give = (k) => {
        count(k);
        if (k.failed)
            return;
        const most = !k.falling && (k.was?.high ?? 0) > FAR ? OUT_FAR : OUT_MOST;
        while (jobs.size < most) {
            let h;
            for (const o of helpers)
                if (o.bound === k.w && (h === undefined || o.out <= h.out))
                    h = o;
            if (h === undefined)
                return;
            const name = nextOf(k);
            if (name === undefined)
                return;
            share(h, k);
            nextId += 1;
            jobs.set(nextId, { id: nextId, name, helper: h, land: k });
            h.out += 1;
            h.post({ type: 'land-grow', id: nextId, name });
            told.sent += 1;
            told.out = jobs.size;
        }
    };
    /** Land that is in: every helper has it before a tile is asked for anew. */
    const came = (k, name) => {
        tiles_1.landUnder.turn += 1;
        for (const h of helpers)
            share(h, k);
        if (k.wt !== null)
            (0, tiles_1.landCame)(k.wt, name < 0 ? () => true : touchedBy(name));
    };
    /** A delta that is made, or a mouth where none stands. */
    const cameFan = (k, m, fan) => {
        k.fansDone.add(m);
        k.fanPieces.clear();
        if (fan === null || k.w.deltas === undefined)
            return;
        if (!k.w.deltas.fans.some((f) => f.k === m))
            k.w.deltas.fans.push(fan);
        told.fans += 1;
        for (const h of helpers)
            share(h, k);
        if (k.wt !== null)
            (0, tiles_1.landCame)(k.wt, touchedByFan(fan));
    };
    /** No helpers: a slice of it on this thread. The same steps, so the same land. */
    const growHere = (k, ms) => {
        const from = now();
        do {
            if (k.own === null || (k.own.name >= 0 && !k.want.includes(k.own.name) && !k.fanPieces.has(k.own.name))) {
                const name = nextOf(k);
                if (name === undefined)
                    return;
                k.own = { name, steps: name <= helper_1.FIRST_FAN ? (0, deltas_make_1.fanSteps)(k.land, helper_1.FIRST_FAN - name) : name < 0 ? (0, pieces_1.worldSteps)(k.w) : (0, ball_1.whereIs)(name).l > ball_1.FINEST && deep_switch_1.DOOR.steps !== null ? deep_switch_1.DOOR.steps(k.land, name) : (0, pieces_1.pieceSteps)(k.land, name) };
            }
            const step = k.own.steps.next();
            if (step.done !== true)
                continue;
            const { name } = k.own;
            k.own = null;
            if (name <= helper_1.FIRST_FAN) {
                cameFan(k, helper_1.FIRST_FAN - name, step.value);
                continue;
            }
            if (name < 0)
                k.land.world = step.value;
            told.grown += name < 0 ? 0 : 1;
            came(k, name);
            limit(k);
        } while (!(now() - from >= ms));
    };
    const hear = (h, msg) => {
        const job = jobs.get(msg.id);
        // (A piece that was done before its drop came to the helper: the helper has it, the page never asked again. It is let go there.)
        if (job === undefined) {
            if (msg.type === 'land-piece' && !h.has.has(msg.piece.name))
                h.post({ type: 'land-forget', names: [msg.piece.name] });
            return;
        }
        letGo(job, false);
        const k = job.land;
        if (msg.type === 'land-failed') {
            // (WORLD LADDER: without it the land ends at COUNTRY, as it does with its switch off.)
            if (job.name > 0 && (0, ball_1.whereIs)(job.name).l > ball_1.FINEST) {
                k.shallow = true;
                k.want = k.want.filter((n) => (0, ball_1.whereIs)(n).l <= ball_1.FINEST);
                give(k);
                return;
            }
            k.failed = true;
            for (const j of [...jobs.values()])
                if (j.land === k)
                    letGo(j, true);
            return;
        }
        told.ms += msg.ms;
        if (msg.type === 'land-fan') {
            if (msg.fan !== null)
                h.fans.add(msg.k);
            cameFan(k, msg.k, msg.fan);
        }
        else if (msg.type === 'land-world') {
            k.land.world = msg.world;
            h.world = true;
        }
        else {
            told.grown += 1;
            put(k.land, msg.piece);
            h.has.add(msg.piece.name);
        }
        if (msg.type !== 'land-fan')
            came(k, msg.type === 'land-world' ? -1 : msg.piece.name);
        limit(k);
        k.rest = now() + (!k.falling && (k.was?.high ?? 0) > FAR ? REST_FAR_MS : exports.REST_MS);
        give(k);
    };
    /** The finest level this world has (the ladder's files are asked for here, and until they are in it is COUNTRY). */
    const mostOf = (k) => {
        if (k.shallow || !(0, deep_switch_1.hasDeep)(k.w))
            return ball_1.FINEST;
        void (0, deep_switch_1.deepFiles)()?.catch(() => { });
        return deep_switch_1.DOOR.steps === null ? ball_1.FINEST : exports.DRAWN_TO;
    };
    const landFor = (w) => {
        let k = lands.get(w);
        if (k === undefined) {
            k = { land: (0, pieces_1.makeLand)(w), w, wt: null, own: null, fell: -Infinity, failed: false, shallow: false, falling: false, rest: 0, want: [], at: [1, 0, 0], asked: -Infinity, was: null, fansDone: new Set(), fans: [], fansNear: 0, fanPieces: new Set() };
            // (An edited world is a copy of the one before, with its own rivers: its deltas are its own.)
            if (w.deltas !== undefined)
                w.deltas = { fans: [] };
            if (lands.size >= WORLDS_MOST)
                lands.delete(lands.keys().next().value);
        }
        else
            lands.delete(w);
        // (The one looked at last is the last in the row.)
        lands.set(w, k);
        return k;
    };
    // (The tiles this thread bakes itself read the land kept here.)
    tiles_1.landUnder.read = (w, x, y, z, wide) => {
        const k = lands.get(w);
        return k !== undefined && (0, ground_1.groundAt)(k.land, x, y, z, wide);
    };
    tiles_1.landUnder.water = (w, x, y, z, h, fp) => {
        const k = lands.get(w);
        return k === undefined ? null : (0, banks_1.banksAt)(k.land, x, y, z, h, fp);
    };
    tiles_1.landUnder.bed = (w, x, y, z, wide, height) => {
        const k = lands.get(w);
        return k === undefined ? null : height === undefined ? (0, ground_1.bedAt)(k.land, x, y, z, wide) : (0, ground_1.bedOf)(k.land, x, y, z, height);
    };
    tiles_1.landUnder.ice = ice_1.GROWN.ice ? { kind: ice_1.iceKind, frozen: ice_1.lakeFrozen } : null;
    /** The mouths wanted from so high over the coming place. */
    const fansOf = (k, high) => {
        const mouths = k.land.world?.mouths ?? null;
        k.fans = [];
        k.fansNear = 0;
        if (mouths === null || mouths.length === 0 || high > FANS_HIGH)
            return;
        const { at } = k.land.world;
        // (In sight: a place as far off as the horizon, and a delta's width more.)
        const sight = high >= FAR ? 4 : 2 - 2 / (1 + high) + 0.05;
        const far = Array.from({ length: mouths.length / deltas_make_1.EACH }, (_, m) => {
            const c = mouths[m * deltas_make_1.EACH] * 3;
            return { m, d: (at[c] - k.at[0]) ** 2 + (at[c + 1] - k.at[1]) ** 2 + (at[c + 2] - k.at[2]) ** 2 };
        });
        k.fans = far.filter((f) => f.d < (k.falling ? FANS_FALL : sight)).sort((a, b) => a.d - b.d || a.m - b.m).map((f) => f.m);
        k.fansNear = far.filter((f) => f.d < FANS_FALL).length;
    };
    return {
        told,
        landOf: (w) => lands.get(w)?.land,
        gaveUp: (w) => lands.get(w)?.failed === true,
        see(w, wt, at, all = false) {
            if (!(0, pieces_1.isGrown)(w))
                return;
            const t = now();
            const k = landFor(w);
            k.wt = wt;
            if (all) {
                // (A picture that stands alone: all that is seen in it, at once.)
                k.at = [at.x, at.y, at.z];
                k.want = wantedAt(k.at, at.high, 1, mostOf(k));
                fansOf(k, at.high);
                k.rest = -Infinity;
                k.fell = -Infinity;
                growHere(k, Infinity);
                return;
            }
            // (No helper to be had: this thread grows it, a little for every picture.)
            const alone = wt.hand === null || (tiles_1.bakeHand.start?.(wt)?.alive() ?? false) === false;
            if (alone && !k.failed && k.want.length > 0) {
                try {
                    growHere(k, OWN_MS);
                }
                catch {
                    k.failed = true;
                }
            }
            // (A clock held or put back, as the checks do, is only a look more.)
            if (t >= k.asked && t - k.asked < LOOK_MS) {
                // (Its rest over, the helper has the next.)
                give(k);
                return;
            }
            const { was } = k;
            k.asked = t;
            k.was = { ...at, t };
            if (k.failed)
                return;
            // Where it will be if it goes on so: the height by the share of it that it lost since the last look, the place by its way over the ground.
            let high = at.high;
            if (k.falling)
                k.fell = t;
            k.falling = false;
            let [x, y, z] = [at.x, at.y, at.z];
            if (was !== null && t > was.t && t - was.t < 500) {
                const steps = (AHEAD * 1000) / (t - was.t);
                const kept = at.high / Math.max(1e-9, was.high);
                k.falling = kept < 1 - FALLS;
                if (kept < 1) {
                    high = at.high * kept ** steps;
                    // (Over the ground it goes slower as it comes lower, as it does on the screen: what is left of its way is the last step's, each next one less by the same share.)
                    const move = Math.min((kept * (1 - kept ** steps)) / (1 - kept), 0.5 / Math.max(1e-9, Math.sqrt((at.x - was.x) ** 2 + (at.y - was.y) ** 2 + (at.z - was.z) ** 2)));
                    [x, y, z] = [at.x + (at.x - was.x) * move, at.y + (at.y - was.y) * move, at.z + (at.z - was.z) * move];
                }
            }
            const l = Math.sqrt(x * x + y * y + z * z);
            k.at = [x / l, y / l, z / l];
            const most = mostOf(k);
            const first = wantedAt(k.at, high, 1, most);
            // (Within each fineness what lies in the middle of the picture first: that is where he is going, or looking.)
            const { mid } = at;
            if (mid !== undefined && apart2(mid, k.at) < LOOKS * LOOKS) {
                const eye = mid.map((v, n) => (v + k.at[n]) / 2);
                const far = new Map(first.map((n) => [n, apart(n, eye)]));
                first.sort((a, b) => (0, ball_1.whereIs)(a).l - (0, ball_1.whereIs)(b).l || far.get(a) - far.get(b) || a - b);
            }
            const known = new Set(first);
            // (Then a little wider, when all that is in: a camera that turns aside at the last finds its land there.)
            const wider = wantedAt(k.at, high, WIDER, most).filter((n) => !known.has(n));
            k.want = k.falling ? first : [...first, ...wider];
            fansOf(k, high);
            // (A piece begun is ended if it lies anywhere near: let go for a camera that moves a little, half its work was for nothing.)
            const wanted = new Set([...first, ...wider, ...k.fanPieces]);
            for (const j of [...jobs.values()])
                if (j.land !== k || (j.name >= 0 && !wanted.has(j.name)))
                    letGo(j, true);
            const need = k.land.world === null || k.want.some((n) => !has(k.land, n)) || k.fans.some((m) => !k.fansDone.has(m));
            // (The tiles' pool is asked, as a tile would ask it: it starts the helpers, tells them the world, and does not stop them while land is wanted.)
            const pool = tiles_1.bakeHand.start?.(wt) ?? null;
            // (A world met before this was loaded holds the pool of before: its tiles go to these helpers from now on.)
            if (wt.hand !== undefined && wt.hand !== null && pool !== null)
                wt.hand = pool;
            if (need)
                pool?.ready(wt);
            give(k);
        },
        tap(worker) {
            const h = { post: (msg) => worker.postMessage(msg), has: new Set(), fans: new Set(), world: false, bound: null, out: 0 };
            helpers.add(h);
            let heard = null;
            worker.onmessage = (e) => {
                if (e.data.type.startsWith('land-'))
                    hear(h, e.data);
                else
                    heard?.call(worker, e);
            };
            const gone = () => {
                helpers.delete(h);
                for (const j of [...jobs.values()])
                    if (j.helper === h)
                        letGo(j, false);
            };
            return {
                get onmessage() {
                    return heard;
                },
                set onmessage(f) {
                    heard = f;
                },
                get onerror() {
                    return worker.onerror;
                },
                set onerror(f) {
                    worker.onerror = f;
                },
                get onmessageerror() {
                    return worker.onmessageerror;
                },
                set onmessageerror(f) {
                    worker.onmessageerror = f;
                },
                postMessage(msg, transfer) {
                    worker.postMessage(msg, transfer);
                    if (msg.type !== 'init')
                        return;
                    // A world for this helper (the same one again is a copy to it): what it held is gone, and what it was growing.
                    h.bound = msg.world;
                    h.has.clear();
                    h.fans.clear();
                    h.world = false;
                    for (const j of [...jobs.values()])
                        if (j.helper === h)
                            letGo(j, false);
                    // (The land that is here already, before the first tile is asked of it.)
                    const k = lands.get(h.bound);
                    if (k !== undefined)
                        share(h, k);
                },
                terminate() {
                    gone();
                    worker.terminate();
                },
            };
        },
    };
}
