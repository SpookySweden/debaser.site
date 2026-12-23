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
/** The most bytes of blocks kept. */
const KEEP = 40e6;
/** How long a piece of making goes on before the messages are looked at again (ms). */
const PIECE = 12;
/**
 * The kinds as this file writes them. A word that came by message is a copy, and V8 in Node 22 (not in 24; 2026-12-22) can get `kind === 'spiral'` wrong for a copy
 * in code it has made fast: a spiral's gas was asked as a dwarf's, and the deal failed. So a kind is looked up here before anything is asked with it.
 */
const KINDS = new Map(['dwarf', 'spiral', 'giant', 'birth', 'dark', 'reflection', 'planetary', 'remnant'].map((word) => [word, word]));
const ownWord = (word) => KINDS.get(word) ?? word;
/**
 * The helper's hand: `take` a message, `more` (is there making left?) and `on` with it for a while. `say` posts an answer.
 */
function makeHelper(say, now) {
    const kept = new Map();
    const nameOf = (b) => `${b.name}/${b.side}`;
    let hushed = false;
    const line = [];
    const put = (name, block) => {
        const made = { block, bytes: block.cells.byteLength + block.straight.byteLength + block.lit.byteLength + block.bare.byteLength, lit: '' };
        kept.set(name, made);
        let all = 0;
        for (const k of kept.values())
            all += k.bytes;
        for (const [old, k] of kept) {
            if (all <= KEEP || old === name)
                break;
            kept.delete(old);
            all -= k.bytes;
        }
        return made;
    };
    const making = (b) => (0, makers_1.makeNebula)({ ...b.making, kind: ownWord(b.making.kind), side: b.side });
    /** Goes on with the making for so long (ms). */
    const goOn = (ms) => {
        const job = line[0];
        if (job === undefined || hushed)
            return;
        const until = now() + ms;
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
        more: () => line.length > 0 && !hushed,
        goOn: () => goOn(PIECE),
        take(msg) {
            if (msg.type === 'hush') {
                hushed = msg.on;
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
            (0, march_1.grainTable)();
            const parts = msg.parts.map(({ block, age, on, x, y, z }) => {
                const name = nameOf(block);
                const mine = kept.get(name) ?? put(name, (0, volume_1.finish)(making(block)));
                // (Asked for: to the end of the line of those that may go.)
                kept.delete(name);
                kept.set(name, mine);
                const lit = `${age}/${on.map(Number).join('')}`;
                if (mine.lit !== lit) {
                    (0, volume_1.finish)((0, volume_1.lightVolume)(mine.block, age, (k) => on[k]));
                    mine.lit = lit;
                }
                return { v: mine.block, on, x, y, z };
            });
            const began = now();
            const tiles = msg.frames.map((f) => (0, volume_1.finish)((0, kept_1.paint)(parts, f, msg.inks, msg.long)));
            say({ type: 'seen', id: msg.id, tiles }, tiles.flatMap((t) => [t.under.buffer, t.over.buffer]));
            // (What is being made gets half as long again: with looks asked one after another it would else never be done, and the looks stay rough.)
            goOn(Math.min(400, (now() - began) * 0.5));
        },
    };
}
/** A helper nobody has asked anything for this long is ended (its memory goes back): the galaxy was left, or its tab is hidden. */
const IDLE_MS = 60000;
/** One that has had something out this long without a word is given up. */
const SILENT_MS = 20000;
function createHelper(start, options = {}) {
    const now = options.now ?? (() => performance.now());
    const idleMs = options.idleMs ?? IDLE_MS;
    const silentMs = options.silentMs ?? SILENT_MS;
    let worker = null;
    let failed = false;
    let next = 0;
    let heard = 0;
    /** (Judged from the last time the page itself was awake: a long sleep of the tab is no silence.) */
    let asked = 0;
    let resting = false;
    const looks = new Map();
    const makes = new Map();
    const deals = new Map();
    let timer = null;
    function end() {
        if (timer !== null)
            clearTimeout(timer);
        timer = null;
        if (worker !== null) {
            worker.onmessage = null;
            // (Only taken, never acted on: an error it raised before this must not climb to the page, which would start the sky again.)
            worker.onerror = (e) => e.preventDefault?.();
            worker.onmessageerror = null;
            worker.terminate();
        }
        worker = null;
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
    function fail() {
        end();
        failed = true;
    }
    function send(msg) {
        if (failed)
            return false;
        try {
            if (worker === null) {
                worker = start();
                worker.onmessage = (e) => {
                    heard = now();
                    const said = e.data;
                    if (said.type === 'failed')
                        fail();
                    else if (said.type === 'dealt') {
                        const then = deals.get(said.id);
                        deals.delete(said.id);
                        then?.(said.all);
                    }
                    else if (said.type === 'made') {
                        const then = makes.get(said.id);
                        makes.delete(said.id);
                        then?.();
                    }
                    else {
                        const then = looks.get(said.id);
                        looks.delete(said.id);
                        then?.(said.tiles);
                    }
                };
                worker.onerror = (e) => {
                    e.preventDefault?.();
                    fail();
                };
                worker.onmessageerror = () => fail();
                heard = now();
            }
            worker.postMessage(msg);
        }
        catch {
            fail();
            return false;
        }
        if (looks.size + makes.size + deals.size === 0)
            heard = now();
        rest();
        return true;
    }
    return {
        alive() {
            const at = now();
            if (at - asked > 1000)
                heard = Math.max(heard, at);
            asked = at;
            // (Told to rest with only making left: its silence is no fault.)
            if (resting && looks.size + deals.size === 0)
                heard = at;
            if (!failed && looks.size + makes.size + deals.size > 0 && at - heard > silentMs)
                fail();
            return !failed;
        },
        looks: () => looks.size,
        makes: () => makes.size,
        look(ask, then) {
            const id = (next += 1);
            if (send({ type: 'look', id, ...ask }))
                looks.set(id, then);
        },
        make(block, then) {
            const id = (next += 1);
            if (send({ type: 'make', id, block }))
                makes.set(id, then);
        },
        deal(galaxy, then) {
            const id = (next += 1);
            if (send({ type: 'deal', id, galaxy }))
                deals.set(id, then);
        },
        hush(on) {
            resting = on;
            if (worker !== null)
                send({ type: 'hush', on });
        },
        end,
    };
}
/** Where the thread is started from (`boot.ts` fills it in, and only a browser loads that). */
exports.nebulaThread = { start: null };
