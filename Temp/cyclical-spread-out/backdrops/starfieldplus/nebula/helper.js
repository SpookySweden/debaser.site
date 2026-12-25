"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nebulaThread = void 0;
exports.makeHelper = makeHelper;
exports.createHelper = createHelper;
/**
 * NEBULAE, THE HELPER THREAD (the shape of `../terrain/bake-thread.ts`): clouds are made, lit and looked at on a thread of their own, and
 * the page is handed finished pictures (`./kept.ts`). A cloud is a pure function of what is asked, so every machine makes the same one.
 *
 *   - `deal`: which clouds a galaxy will ever have, where and when (`cyclical/nebula-deal.ts`): once a galaxy;
 *   - `make`: a cloud's block, a piece at a time between other work, so a long one keeps no picture waiting;
 *   - `hush`: nothing is made meanwhile (you are flying);
 *   - `look`: a picture of one cloud or of several together, whose blocks are there (or small ones, made on the spot), at an age, from a place: done at once.
 *
 * The helper keeps the blocks, the last used last, up to `KEEP` bytes; one asked for again after that is made again. Messages and
 * handed-over buffers only (no shared memory). The line that starts the thread is in `boot.ts`, which Node never loads.
 */
const field_1 = require("../../cyclical/field");
const gas_there_1 = require("../../cyclical/gas-there");
const book_1 = require("../../cyclical/book");
const nebula_deal_1 = require("../../cyclical/nebula-deal");
const purse_1 = require("../../cyclical/purse");
const makers_1 = require("./makers");
const march_1 = require("./march");
const volume_1 = require("./volume");
const kept_1 = require("./kept");
/** The most bytes of blocks kept: the finest of the few clouds that matter most (some 15 million each), and the small ones of the rest. (With less, one was let go and made again on the spot in the middle of a roll: four seconds on a small machine.) */
const KEEP = 100e6;
/** How long it may be at a look without a word (ms). */
const BUSY_MS = 2000;
/** How long a piece of making goes on before the messages are looked at again (ms). */
const PIECE = 12;
/** ...and of a patient look: somebody stands there waiting for it. */
const PATIENT = 40;
/**
 * The kinds as this file writes them. A word that came by message is a copy, and V8 in Node 22 (not in 24; 2026-12-22) can get `kind === 'spiral'` wrong for a copy
 * in code it has made fast: a spiral's gas was asked as a dwarf's, and the deal failed. So a kind is looked up here before anything is asked with it.
 */
const KINDS = new Map(['dwarf', 'spiral', 'giant', 'birth', 'dark', 'reflection', 'planetary', 'remnant'].map((word) => [word, word]));
const ownWord = (word) => KINDS.get(word) ?? word;
/**
 * The helper's hand: `take` a message, `more` (is there making left?) and `on` with it for a while. `say` posts an answer. (`slices`: it is the page's own hand, and nothing but the deal is done in one go: every look goes on a piece at a time.)
 */
function makeHelper(say, now, slices = false) {
    const kept = new Map();
    const nameOf = (b) => `${b.name}/${b.side}`;
    let hushed = false;
    const line = [];
    const patient = [];
    let word = now();
    /** A word now and then, or the page would take so long a silence for a helper that has failed, for good. */
    const still = () => {
        if (now() - word <= BUSY_MS)
            return;
        word = now();
        say({ type: 'busy' }, []);
    };
    /** (`wanted`: what the look in hand needs. Those are never let go, or many fine clouds in one look would each be made anew every time.) */
    const put = (name, block, wanted) => {
        const made = { block, bytes: block.cells.byteLength + block.straight.byteLength + block.lit.byteLength + block.torn.byteLength + 2 * block.bare.byteLength + block.hard.byteLength + block.falls.byteLength + block.ways.byteLength + march_1.AIR * 4 * block.m ** 3, lit: '' };
        kept.set(name, made);
        let all = 0;
        for (const k of kept.values())
            all += k.bytes;
        for (const [old, k] of kept) {
            if (all <= KEEP || old === name)
                break;
            if (wanted?.has(old) === true)
                continue;
            kept.delete(old);
            all -= k.bytes;
        }
        return made;
    };
    /** A piece of work to its end, with a word now and then. */
    function toEnd(work) {
        for (;;) {
            const step = work.next();
            if (step.done === true)
                return step.value;
            still();
        }
    }
    const making = (b) => (0, makers_1.makeNebula)({ ...b.making, kind: ownWord(b.making.kind), side: b.side });
    const answer = (id, tiles) => say({ type: 'seen', id, tiles }, tiles.flatMap((t) => [t.under.buffer, t.over.buffer, t.near.buffer, ...(t.levels ?? []).flatMap((l, n) => (n === 0 ? [l.steep.buffer] : [l.near.buffer, l.steep.buffer])), ...(t.later === undefined ? [] : [t.later.under.buffer, t.later.over.buffer])]));
    /** The blocks of a look, there and lit. (Of one look at a time to its end: two lightings would write over each other.) */
    function* readied(msg) {
        yield* (0, march_1.grainBySlices)();
        still();
        const wanted = new Set(msg.parts.map((p) => nameOf(p.block)));
        const all = [];
        for (const { block, age, on, x, y, z, size, guests, later } of msg.parts) {
            const name = nameOf(block);
            const mine = kept.get(name) ?? put(name, yield* making(block), wanted);
            // (Asked for: to the end of the line of those that may go.)
            kept.delete(name);
            kept.set(name, mine);
            const lit = `${age}/${on.map(Number).join('')}${(guests ?? []).map((g) => `/${g.x},${g.y},${g.z},${g.heat},${g.power}`).join('')}`;
            if (mine.lit !== lit) {
                // (Dropped half way, it is lit for no age.)
                mine.lit = '';
                yield* (0, volume_1.lightVolume)(mine.block, age, (k) => on[k], guests);
                mine.lit = lit;
            }
            still();
            all.push({ v: mine.block, on, x, y, z, size, ...(later === undefined || mine.block.strong.some((k) => on[k]) ? {} : { later }) });
        }
        return all;
    }
    const readyFor = (msg) => toEnd(readied(msg));
    let lookedLast = 0;
    /** A patient look, row by row. (Another look in between may have lit the same block for another age: then it is lit again before the next row.) */
    function* patiently(msg) {
        let parts = slices ? yield* readied(msg) : readyFor(msg);
        let mine = lookedLast;
        const tiles = [];
        for (const f of msg.frames) {
            const work = (0, kept_1.paint)(parts, f, msg.inks, msg.long);
            for (;;) {
                const step = work.next();
                if (step.done === true) {
                    tiles.push(step.value);
                    break;
                }
                yield;
                still();
                if (lookedLast !== mine) {
                    parts = readyFor(msg);
                    mine = lookedLast;
                }
            }
        }
        return (0, kept_1.joined)(tiles);
    }
    /** Goes on with a patient look, or else the making, for so long (ms). */
    const goOn = (ms) => {
        const first = patient[0];
        const until = now() + (first === undefined || slices ? ms : Math.max(ms, PATIENT));
        if (first !== undefined) {
            for (;;) {
                const step = first.work.next();
                if (step.done === true) {
                    patient.shift();
                    answer(first.id, step.value);
                    break;
                }
                if (now() >= until)
                    return;
            }
        }
        const job = line[0];
        if (job === undefined || hushed)
            return;
        if (!kept.has(nameOf(job.block))) {
            job.work ?? (job.work = making(job.block));
            for (;;) {
                const step = job.work.next();
                if (step.done === true) {
                    put(nameOf(job.block), step.value);
                    break;
                }
                if (now() >= until)
                    return;
            }
        }
        line.shift();
        say({ type: 'made', id: job.id }, []);
    };
    return {
        more: () => patient.length > 0 || (line.length > 0 && !hushed),
        goOn: (ms = PIECE) => goOn(ms),
        take(msg) {
            if (msg.type === 'hush') {
                hushed = msg.on;
                return;
            }
            if (msg.type === 'drop') {
                for (let k = patient.length - 1; k >= 0; k -= 1)
                    if (patient[k].drops)
                        patient.splice(k, 1);
                return;
            }
            if (msg.type === 'look' && (slices || msg.patient === true)) {
                patient.push({ id: msg.id, drops: msg.patient === true, work: patiently(msg) });
                return;
            }
            if (msg.type === 'make') {
                line.push({ id: msg.id, block: msg.block, work: null });
                return;
            }
            if (msg.type === 'deal') {
                const { field, suns, from, to, lives: each, seed, told } = msg.galaxy;
                if (told !== undefined) {
                    const byBook = (0, book_1.livesOf)(told.book);
                    say({ type: 'dealt', id: msg.id, all: (0, nebula_deal_1.allOf)(suns, (0, purse_1.gasByBook)(told.book, suns, told.fate, (0, field_1.fieldFor)(ownWord(field.kind), field.seed, field.radius, field.stage)), seed, byBook) }, []);
                    return;
                }
                const lives = { from, to, of: (k) => each[k] };
                say({ type: 'dealt', id: msg.id, all: (0, nebula_deal_1.allOf)(suns, (0, gas_there_1.standInGas)((0, field_1.fieldFor)(ownWord(field.kind), field.seed, field.radius, field.stage), lives, suns.length), seed, lives) }, []);
                return;
            }
            const parts = readyFor(msg);
            lookedLast = msg.id;
            const began = now();
            const tiles = (0, kept_1.joined)(msg.frames.map((f) => {
                const tile = toEnd((0, kept_1.paint)(parts, f, msg.inks, msg.long));
                still();
                return tile;
            }));
            answer(msg.id, tiles);
            // (What is being made gets half as long again: with looks asked one after another it would else never be done, and the looks stay rough.)
            goOn(Math.min(400, (now() - began) * 0.5));
        },
    };
}
/** All of it; and less each time a helper was silent, or was long at one picture. */
const LESS = [
    { dots: 1, side: Infinity, still: false },
    { dots: 0.6, side: 56, still: false },
    { dots: 0.36, side: 32, still: false },
];
/** What the page asks of its own hand. */
const OWN = { dots: 0.25, side: 32, still: true };
/** A helper nobody has asked anything for this long is ended (its memory goes back): the galaxy was left, or its tab is hidden. */
const IDLE_MS = 60000;
/**
 * A SLOW HELPER IS NOT A DEAD ONE. One that has had something out this long without a word (of the time the page was awake) is ended, and after a pause another is started and asked for less, with twice the patience; after `TRIES`
 * the page makes small still pictures itself, `SLICE` of each of its own, and tries a helper again after a while, and again, the whole visit long. (Till 2026-12-24 the first silence was the end of it: the old clouds till you left.)
 */
const SILENT_MS = 20000;
const PAUSE_MS = 2000;
const TRIES = 3;
const SLICE = 2;
const OWN_MS = 60000;
const OWN_MOST = 480000;
/** A look that took longer than this and was not a patient one: less is asked from now on; so many in a row quicker than `EASY_MS`, and more again. */
const LONG_MS = 8000;
const EASY_MS = 1500;
const EASY = 8;
function createHelper(start, options = {}) {
    const now = options.now ?? (() => performance.now());
    const idleMs = options.idleMs ?? IDLE_MS;
    const silentMs = options.silentMs ?? SILENT_MS;
    let worker = null;
    /** The page's own hand, while it is the one that makes them; and whether, and till when, it is. */
    let hand = null;
    let byHand = false;
    let handTill = 0;
    let handFor = OWN_MS;
    let handFails = 0;
    let failed = false;
    let level = 0;
    let misses = 0;
    let easy = 0;
    let losses = 0;
    let next = 0;
    /** How long nothing was heard while something was out and the page awake; when an answer last came; and till when it pauses (0: it does not). */
    let quiet = 0;
    let heard = 0;
    let wakes = 0;
    let asked = 0;
    let resting = false;
    const looks = new Map();
    const makes = new Map();
    const deals = new Map();
    let timer = null;
    const nothingOut = () => looks.size + makes.size + deals.size === 0;
    function stop() {
        if (worker !== null) {
            worker.onmessage = null;
            // (Only taken, never acted on: an error it raised before this must not climb to the page, which would start the sky again.)
            worker.onerror = (e) => e.preventDefault?.();
            worker.onmessageerror = null;
            worker.terminate();
        }
        worker = null;
        hand = null;
    }
    function end() {
        if (timer !== null)
            clearTimeout(timer);
        timer = null;
        stop();
        looks.clear();
        makes.clear();
        deals.clear();
    }
    /** Ends it when nobody has asked for a while; never with an answer still out (a machine that slept wakes with this first, and what was asked would be lost for good), but for a making it was told to let rest: the sky was left in a flight, and nobody will say go on. */
    function idle() {
        if (looks.size + deals.size + (resting ? 0 : makes.size) === 0)
            end();
        else
            rest();
    }
    function rest() {
        if (timer !== null)
            clearTimeout(timer);
        timer = setTimeout(idle, idleMs);
        timer.unref?.();
    }
    /** All it had made is gone with it: its looks are answered with nothing (whoever wants them asks again, for as much as is asked for now), its makings forgotten, its deals kept. */
    function anew(pause) {
        stop();
        losses += 1;
        quiet = 0;
        easy = 0;
        wakes = now() + pause;
        const gone = [...looks.values()];
        looks.clear();
        makes.clear();
        for (const { then } of gone)
            then(null);
    }
    function lost(why) {
        const said = `${why}, with ${looks.size} looks, ${makes.size} makings, ${deals.size} deals out`;
        if (byHand) {
            handFails += 1;
            if (handFails >= TRIES) {
                options.told?.(`given up: the page's own hand: ${said}`);
                const gone = [...looks.values()];
                end();
                failed = true;
                for (const { then } of gone)
                    then(null);
                return;
            }
            options.told?.(`the page's own hand once more: ${said}`);
            return anew(PAUSE_MS);
        }
        misses += 1;
        level = Math.min(LESS.length - 1, level + 1);
        if (misses >= TRIES) {
            byHand = true;
            handTill = now() + handFor;
            handFor = Math.min(OWN_MOST, handFor * 2);
            options.told?.(`the page's own hand: ${said}`);
            return anew(0);
        }
        options.told?.(`another one, asked for less (${misses}): ${said}`);
        anew(PAUSE_MS * 2 ** (misses - 1));
    }
    function hear(said) {
        quiet = 0;
        if (said.type === 'failed')
            return lost(`it says: ${said.why ?? 'failed'}`);
        if (said.type === 'busy')
            return;
        const at = now();
        if (byHand)
            handFails = 0;
        else {
            misses = 0;
            handFor = OWN_MS;
        }
        if (said.type === 'dealt') {
            const deal = deals.get(said.id);
            deals.delete(said.id);
            heard = at;
            deal?.then(said.all);
        }
        else if (said.type === 'made') {
            const then = makes.get(said.id);
            makes.delete(said.id);
            heard = at;
            then?.();
        }
        else {
            const look = looks.get(said.id);
            looks.delete(said.id);
            if (look !== undefined && !look.patient && !byHand) {
                const long = at - Math.max(look.at, heard);
                easy = long < EASY_MS ? easy + 1 : 0;
                if (long > LONG_MS)
                    level = Math.min(LESS.length - 1, level + 1);
                else if (easy >= EASY && level > 0) {
                    level -= 1;
                    easy = 0;
                }
            }
            heard = at;
            look?.then(said.tiles);
        }
    }
    /** Tells it something; false: it could not be told (it is in its pause, or was lost over it). */
    function post(msg) {
        if (failed || wakes > 0)
            return false;
        rest();
        if (nothingOut())
            quiet = 0;
        try {
            if (byHand) {
                hand ?? (hand = makeHelper(hear, now, true));
                hand.take(msg);
                return true;
            }
            if (worker === null) {
                worker = start();
                worker.onmessage = (e) => hear(e.data);
                worker.onerror = (e) => {
                    e.preventDefault?.();
                    lost(`error: ${e.message || 'with no words'}`);
                };
                worker.onmessageerror = () => lost('a message it could not read');
                if (resting)
                    worker.postMessage({ type: 'hush', on: true });
            }
            worker.postMessage(msg);
            return true;
        }
        catch (e) {
            lost(`not started, or not asked: ${String(e)}`);
            return false;
        }
    }
    /** The page's own hand goes on, for no longer than `SLICE`; and gives way to a helper again when its time is over and nothing is out. */
    function goOn(at) {
        if (at > handTill && nothingOut()) {
            byHand = false;
            // (One silence, and it is the page's turn again.)
            misses = TRIES - 1;
            options.told?.('a helper again, after the page\'s own hand');
            return anew(0);
        }
        if (hand === null || !hand.more())
            return;
        try {
            hand.goOn(SLICE);
        }
        catch (e) {
            lost(e instanceof Error ? e.message : String(e));
        }
    }
    return {
        alive() {
            const at = now();
            // (A long sleep of the tab is no silence.)
            const awake = Math.max(0, Math.min(1000, at - asked));
            asked = at;
            if (failed)
                return false;
            if (wakes > 0) {
                if (at < wakes)
                    return true;
                wakes = 0;
                for (const { msg } of [...deals.values()])
                    if (!post(msg))
                        return !failed;
            }
            if (byHand)
                goOn(at);
            // (Told to rest with only making left: its silence is no fault.)
            else if (nothingOut() || (resting && looks.size + deals.size === 0))
                quiet = 0;
            else {
                quiet += awake;
                // (Where each galaxy's clouds stand is worked out in one go: with that out, twice as patient each time.)
                if (quiet > silentMs * (deals.size > 0 ? 2 ** Math.min(misses, TRIES - 1) : 1))
                    lost('silent');
            }
            return !failed;
        },
        ready: () => !failed && wakes === 0,
        less: () => (byHand ? OWN : LESS[level]),
        losses: () => losses,
        looks: () => looks.size,
        makes: () => makes.size,
        look(ask, then) {
            const id = (next += 1);
            if (!post({ type: 'look', id, ...ask }))
                return then(null);
            looks.set(id, { then, at: now(), patient: ask.patient === true });
        },
        drop() {
            const gone = [...looks].filter(([, look]) => look.patient);
            if (gone.length === 0)
                return;
            for (const [id] of gone)
                looks.delete(id);
            post({ type: 'drop' });
            for (const [, { then }] of gone)
                then(null);
        },
        make(block, then) {
            const id = (next += 1);
            if (post({ type: 'make', id, block }))
                makes.set(id, then);
        },
        deal(galaxy, then) {
            const id = (next += 1);
            const msg = { type: 'deal', id, galaxy };
            const first = nothingOut();
            deals.set(id, { msg, then });
            if (first)
                quiet = 0;
            post(msg);
        },
        hush(on) {
            resting = on;
            if (worker !== null || hand !== null)
                post({ type: 'hush', on });
        },
        end,
    };
}
/** Where the thread is started from (`boot.ts` fills it in, and only a browser loads that). */
exports.nebulaThread = { start: null };
