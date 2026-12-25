"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.makeRecordHand = makeRecordHand;
/**
 * THE RECORD, ALIVE: the job of a helper that grows land (`helper.ts`): it makes whole squares for the drawer (`record-made.ts`), growing the pieces they are read from. It is told the world by what it is made from and makes it itself, with the
 * switches of the new ground set in this thread alone: today's ground on the page never learns of them.
 *
 * TWO OF THEM share the work without the page's doing: each says to the other what it has taken in hand (a square or a piece), and hands over every piece it has grown and every square's shares. So both hold the same land, none makes what the
 * other has, and if one falls silent the other goes on alone. Whatever both should begin in the same moment comes out the same, byte for byte: nothing here goes by who was first.
 */
const planet_1 = require("../planet");
const make_1 = require("../metre/make");
const net_1 = require("../metre/net");
const ball_1 = require("./ball");
const by_rain_1 = require("./by-rain");
const deep_1 = require("./deep");
const pieces_1 = require("./pieces");
const record_above_1 = require("./record-above");
const record_file_1 = require("./record-file");
const record_made_1 = require("./record-made");
const seas_1 = require("./seas");
/** So long it works between two messages (milliseconds), but for a step begun: dealing a square out is one, some 35. */
const SLICE = 6;
/** Squares begun at once: while one waits for a piece the other helper has in hand, the next goes on. */
const OPEN = 3;
/** Pieces of land kept, 0.4 MB each; the longest unread go first, and none a square in hand still reads. */
const PIECES = 140;
/** ...and of METRE's, 0.5 MB each. */
const METRES = 30;
/** The whole world's coarse land, as a thing to grow. */
const WORLD = -1;
function makeRecordHand(post, later, now = () => performance.now()) {
    let land = null, made = null, mate = null, hand = 0, dead = false, going = false, ready = false;
    let goals = [], growing = null;
    const open = new Map(), theirs = new Set(), read = new Map(), sent = new Map();
    const grown = [0, 0];
    let turn = 0, no = 0;
    const has = (n) => land !== null && (n <= record_made_1.FACE_FROM ? made?.hasFace((0, record_made_1.faceOfName)(n)) === true : levelOf(n) === record_made_1.NEAREST ? made?.metres.has(n) === true : levelOf(n) > ball_1.FINEST ? land.deep?.has(n) === true : land.kept.has(n));
    /** What a piece is grown from, or a face of the ball told from. */
    const parentsOf = (n) => (n <= record_made_1.FACE_FROM ? (0, record_above_1.regionsAbove)(land, (0, record_made_1.faceOfName)(n)) : levelOf(n) === record_made_1.NEAREST ? (0, net_1.metreParents)(n) : (0, pieces_1.parentsOf)(n));
    function* face(f) { const courses = (0, record_above_1.coursesOfFace)(land, f); yield; return { told: (0, record_above_1.tellFace)(land, f), courses }; }
    const say = (m, give = []) => mate?.postMessage(m, give);
    /** What a square's lacking pieces need first, and they themselves: the coarse before the fine. */
    const needs = (lacks) => { const found = new Set(), add = (n) => { if (found.has(n) || has(n))
        return; for (const p of parentsOf(n))
        add(p); found.add(n); }; for (const n of lacks)
        add(n); return [...found]; };
    const limit = () => {
        if (land === null)
            return;
        let over = land.kept.size + (land.deep?.size ?? 0) - PIECES, near = (made?.metres.size ?? 0) - METRES;
        if (over <= 0 && near <= 0)
            return;
        const safe = new Set(growing === null ? [] : parentsOf(growing.name));
        for (const b of open.values()) {
            for (const n of b.holds)
                safe.add(n);
            for (const n of needs(b.lacks)) {
                safe.add(n);
                for (const p of parentsOf(n))
                    safe.add(p);
            }
        }
        for (const n of [...land.kept.keys(), ...(land.deep?.keys() ?? [])].filter((v) => !safe.has(v)).sort((a, b) => (read.get(a) ?? 0) - (read.get(b) ?? 0))) {
            if (over <= 0)
                break;
            land.kept.delete(n);
            land.deep?.delete(n);
            read.delete(n);
            over -= 1;
        }
        for (const n of [...(made?.metres.keys() ?? [])].filter((v) => !safe.has(v)).sort((a, b) => (read.get(a) ?? 0) - (read.get(b) ?? 0))) {
            if (near <= 0)
                break;
            made?.metres.delete(n);
            read.delete(n);
            near -= 1;
        }
    };
    const drop = () => { if (growing !== null)
        say({ mine: growing.name, on: false }); growing = null; };
    const letGo = (b) => { open.delete(b.name); for (const n of b.holds)
        read.set(n, turn); say({ mine: b.name, on: false }); };
    const send = (b, S) => post({ type: 'record-square', name: b.name, no, square: S, ms: b.ms, grown }, [S.h, S.kind, S.wet, S.cover, S.lines, S.cuts, S.paper, S.courses, S.cut, S.up, ...Object.values(S.layers ?? {}).filter((v) => ArrayBuffer.isView(v))].flatMap((v) => (v === undefined ? [] : [v.buffer])));
    /** One stretch of work; false: there is nothing to do until somebody speaks. */
    const work = () => {
        if (land === null || made === null)
            return false;
        const from = now();
        turn += 1;
        if (growing !== null) {
            let s = growing.steps.next();
            while (s.done !== true && now() - from < SLICE)
                s = growing.steps.next();
            growing.ms += now() - from;
            if (s.done !== true)
                return true;
            const { name, ms } = growing;
            growing = null;
            if (name === WORLD) {
                land.world = s.value;
                ready = true;
                post({ type: 'record-ready', ms }, []);
                return true;
            }
            if (name <= record_made_1.FACE_FROM) {
                const { told, courses } = s.value, f = (0, record_made_1.faceOfName)(name);
                made.takeFace(f, told, courses);
                grown[1] += ms;
                if (mate !== null) {
                    const t = { parts: told.parts.slice(), water: told.water.slice(), h: told.h.slice() }, c = courses.slice();
                    say({ face: f, told: t, courses: c }, [t.parts, t.water, t.h, c].map((v) => v.buffer));
                }
                return true;
            }
            if (levelOf(name) === record_made_1.NEAREST)
                made.metres.set(name, s.value);
            read.set(name, turn);
            grown[1] += ms;
            if (mate !== null) {
                const piece = structuredClone(s.value), give = Object.values(piece).filter((v) => ArrayBuffer.isView(v)).map((v) => v.buffer);
                say({ piece }, give);
            }
            limit();
            return true;
        }
        if (!ready) {
            growing = { name: WORLD, steps: (0, pieces_1.worldSteps)(land.w), ms: 0 };
            return true;
        }
        // A square that has all it needs goes on.
        for (const b of open.values()) {
            if (b.lacks.some((n) => !has(n)))
                continue;
            made.holds = b.holds;
            let s = b.it.next();
            while (s.done !== true && s.value === undefined && now() - from < SLICE)
                s = b.it.next();
            b.ms += now() - from;
            if (s.done !== true) {
                b.lacks = s.value ?? [];
                return true;
            }
            // (First that it is told, then that it is let go: the other way round the other helper would begin it in between.)
            goals = goals.filter((n) => n !== b.name);
            if (s.value !== null) {
                no += 1;
                sent.set(b.name, [hand, no]);
            }
            if (b.name[0] < '2') {
                if (mate !== null) {
                    const shares = made.giveTop(b.name).slice();
                    say({ top: b.name, no: s.value === null ? 0 : no, shares }, [shares.buffer]);
                }
                letGo(b);
                if (s.value !== null)
                    send(b, s.value);
                return true;
            }
            const mine = made.give(b.name);
            if (mate !== null && mine !== null) {
                const shares = mine.shares.slice(), h = mine.land.h.slice(), lines = mine.land.lines.slice();
                say({ told: b.name, no, shares, land: { h, lines } }, [shares.buffer, h.buffer, lines.buffer]);
            }
            letGo(b);
            if (s.value !== null)
                send(b, s.value);
            return true;
        }
        // Then a piece one of them waits for, that nobody has in hand.
        for (const b of open.values())
            for (const n of needs(b.lacks)) {
                if (theirs.has(n) || !parentsOf(n).every(has))
                    continue;
                const l = n <= record_made_1.FACE_FROM ? -1 : levelOf(n);
                growing = { name: n, steps: l < 0 ? face((0, record_made_1.faceOfName)(n)) : l === record_made_1.NEAREST ? (0, make_1.metreSteps)(land, n) : l > ball_1.FINEST ? (0, deep_1.deepSteps)(land, n) : (0, pieces_1.pieceSteps)(land, n), ms: 0 };
                grown[0] += 1;
                say({ mine: n, on: true });
                return true;
            }
        // Then the next square, but none whose parent the other is just telling. (The second helper begins with the second, so that both don't take the same.)
        if (open.size < OPEN) {
            const free = goals.filter((n) => !open.has(n) && !theirs.has(n) && !theirs.has(parentOf(n)) && !open.has(parentOf(n))), name = free[open.size === 0 && theirs.size === 0 && free.length > 1 ? hand : 0];
            if (name !== undefined) {
                open.set(name, { name, it: made.square(name), lacks: [], holds: new Set(), ms: 0 });
                say({ mine: name, on: true });
                return true;
            }
        }
        // Nothing is wanted: the ball is told to its end, a square at a time; then its faces go.
        if (open.size === 0) {
            const left = made.untold(), name = left.filter((n) => !theirs.has(n))[hand] ?? left.find((n) => !theirs.has(n));
            if (name !== undefined) {
                open.set(name, { name, it: made.shared(name), lacks: [], holds: new Set(), ms: 0 });
                say({ mine: name, on: true });
                return true;
            }
            if (left.length === 0 && !goals.some((n) => n[0] < '2'))
                made.letFacesGo();
        }
        return false;
    };
    const go = () => {
        if (going || dead)
            return;
        going = true;
        later(() => { going = false; if (dead)
            return; let more = false; try {
            more = work();
        }
        catch (e) {
            dead = true;
            open.clear();
            mate?.close();
            post({ type: 'record-failed', why: e instanceof Error ? e.message : String(e) }, []);
        } if (more)
            go(); });
    };
    const hear = (m) => {
        if (land === null || made === null)
            return;
        if ('mine' in m) {
            if (!m.on)
                theirs.delete(m.mine);
            else {
                theirs.add(m.mine);
                // (Both took the same in the same moment: the second gives way, and says so. Whatever is taken in hand is always answered for, or the other would wait for it for ever.)
                if (hand === 1) {
                    const b = open.get(String(m.mine));
                    if (b !== undefined)
                        letGo(b);
                    if (growing !== null && growing.name === m.mine)
                        drop();
                }
            }
        }
        else if ('face' in m) {
            const n = record_made_1.FACE_FROM - m.face;
            theirs.delete(n);
            if (!has(n))
                made.takeFace(m.face, m.told, m.courses);
            if (growing?.name === n)
                drop();
        }
        else if ('top' in m) {
            const b = open.get(m.top);
            if (b !== undefined && (m.no > 0 || !goals.includes(m.top)))
                letGo(b);
            if (m.no > 0) {
                sent.set(m.top, [1 - hand, m.no]);
                goals = goals.filter((n) => n !== m.top);
            }
            theirs.delete(m.top);
            if (!made.hasTop(m.top))
                made.takeTop(m.top, m.shares);
        }
        else if ('piece' in m) {
            const n = m.piece.name;
            theirs.delete(n);
            read.set(n, turn);
            if (!has(n)) {
                if (levelOf(n) === record_made_1.NEAREST)
                    made.metres.set(n, m.piece);
                else if (levelOf(n) > ball_1.FINEST)
                    (land.deep ?? (land.deep = new Map())).set(n, m.piece);
                else
                    land.kept.set(n, m.piece);
            }
            if (growing?.name === n)
                drop();
            limit();
        }
        else {
            const b = open.get(m.told);
            if (b !== undefined)
                letGo(b);
            theirs.delete(m.told);
            sent.set(m.told, [1 - hand, m.no]);
            goals = goals.filter((n) => n !== m.told);
            if (!made.knows(m.told))
                made.take(m.told, m.shares, m.land);
        }
        go();
    };
    return (m) => {
        if (m.type === 'record-init') {
            by_rain_1.GROWN.rain = true;
            if (!('made' in m.world))
                seas_1.GROWN.seas = true;
            land = (0, pieces_1.makeLand)('made' in m.world ? m.world.made : (0, planet_1.makeWorld)(m.world.body, m.world.sun, m.world.seed, m.world.age));
            land.deep = new Map();
            made = new record_made_1.RecordMade(land, m.shares === null ? null : (0, record_file_1.readShares)(m.shares.head, m.shares.body));
            mate = m.mate;
            hand = m.hand;
            if (mate !== null)
                mate.onmessage = (e) => hear(e.data);
        }
        else if (m.type === 'record-alone') {
            mate = null;
            theirs.clear();
        }
        else {
            for (const [n, [whose, k]] of sent)
                if (k <= m.got[whose])
                    sent.delete(n);
            goals = inTurn(m.names.filter((n) => !sent.has(n)));
            const wanted = new Set(goals);
            for (const b of [...open.values()])
                if (!wanted.has(b.name))
                    letGo(b);
        }
        go();
    };
}
/**
 * THE ORDER they are made in: the coarsest first, and in a level neighbours one after another, a quarter of a quarter at a time. A level comes in whole (`record-live.ts`), so nobody sees which of it was first; but neighbours are read from the same
 * land, and taken as the list has them more than half of all land was grown twice, let go in between.
 */
function inTurn(names) {
    const key = new Map(names.map((n) => { const [l, f, i, j] = n.split('/').map(Number); let k = l * 6 + f, bit = 2 ** Math.max(0, 2 * l - 1); for (let b = 0; b < 2 * l; b += 1, bit /= 2)
        k = k * 4 + (Math.floor(i / bit) & 1) + 2 * (Math.floor(j / bit) & 1); return [n, k]; }));
    return [...names].sort((a, b) => key.get(a) - key.get(b));
}
const levelOf = (n) => (0, ball_1.whereIs)(n).l;
/** The name of the square over one. */
const parentOf = (name) => { const [l, f, i, j] = name.split('/').map(Number); return `${l - 1}/${f}/${i >> 2}/${j >> 2}`; };
