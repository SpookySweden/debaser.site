"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.keyOf = exports.LESS_FROM_MAKER = void 0;
exports.tasteFromHistory = tasteFromHistory;
exports.hiddenKeys = hiddenKeys;
exports.lessMakers = lessMakers;
exports.seenKeys = seenKeys;
exports.strongestWords = strongestWords;
exports.exploreWords = exploreWords;
exports.familiarWhy = familiarWhy;
exports.pickLane = pickLane;
const recommend_1 = require("../web/recommend");
/**
 * FOR YOU's engine (SPEC-recommender.md, Luke 2026-11-13): one way to pick for every lane on the site. Pure, so the checks
 * hold it: nothing here reads a clock, the browser or the network; the page hands it all of that.
 *
 * - Taste: what the person opened, played and read (their private history), stronger for finishing than for opening,
 *   halving every 30 days; NOT FOR ME counts against a thing's words and maker.
 * - A lane: candidates that fit the taste ("familiar") and, about 3 in every 10, candidates one step out on the DISCOVER
 *   map ("new"). Steady all day, different tomorrow (the daily jitter MEDIA uses). One maker can't fill a lane.
 * - Every pick has a why-line in plain words. No scores, counts or percentages ever leave this file.
 */
const DAY_MS = 86400000;
const HALF_LIFE_DAYS = 30;
/**
 * What each thing a person does says (Luke, 2026-11-14: "most often watch videos from channels they are not subscribed
 * to", so what they do here counts most): finishing counts strongly, a quick skip counts a little against. These fade.
 */
const ACTION_WEIGHT = { opened: 1, played: 2, read: 2, finished: 4, skipped: -1 };
/** How hard NOT FOR ME pushes a thing's words and maker down. A press does not fade: it holds until it is forgotten. */
const NOT_FOR_ME = 3;
/** MORE LIKE THIS: as strong as finishing it, and it does not fade. */
const MORE_LIKE_THIS = 4;
/** SHOW LESS FROM THIS CHANNEL: its maker sinks below anything a few plays could lift. */
exports.LESS_FROM_MAKER = 8;
/** Of each 10 picks, these places go to something new (7 familiar to 3 new, Luke 2026-11-13). */
const NEW_PLACES = new Set([2, 5, 8]);
/** Each earlier pick by the same maker costs a later one this much. */
const SAME_MAKER = 2;
/** A pick needs at least this much fit to be called familiar. */
const FITS = 0.5;
/** How many of the strongest words look one step out for new things. */
const EXPLORE_FROM = 8;
const normal = (word) => word.trim().toLowerCase();
const keyOf = (kind, ref) => `${kind}:${ref}`;
exports.keyOf = keyOf;
/** The person's taste: words and makers from their history, weighted by what they did and how long ago. */
function tasteFromHistory(rows, now, base = recommend_1.NO_TASTE) {
    const tags = { ...base.tags };
    const creators = { ...base.creators };
    for (const row of rows) {
        const maker = normal(row.maker);
        // SHOW LESS FROM THIS CHANNEL is about the maker alone: its words are not held against anything else.
        if (row.action === 'less') {
            if (maker !== '')
                creators[maker] = (creators[maker] ?? 0) - exports.LESS_FROM_MAKER;
            continue;
        }
        const age = Math.max(0, now - Date.parse(row.lastAt)) / DAY_MS;
        const fade = Number.isFinite(age) ? 0.5 ** (age / HALF_LIFE_DAYS) : 0;
        const weight = row.action === 'not_for_me' ? -NOT_FOR_ME : row.action === 'more' ? MORE_LIKE_THIS : ACTION_WEIGHT[row.action] * fade;
        for (const word of new Set(row.words.map(normal).filter(Boolean)))
            tags[word] = (tags[word] ?? 0) + weight;
        if (maker !== '')
            creators[maker] = (creators[maker] ?? 0) + weight;
    }
    return { tags, creators, platforms: base.platforms };
}
/** Things the person pressed NOT FOR ME on: never offered again. */
function hiddenKeys(rows) {
    return new Set(rows.filter((row) => row.action === 'not_for_me').map((row) => (0, exports.keyOf)(row.kind, row.ref)));
}
/** Makers the person pressed SHOW LESS FROM THIS CHANNEL on, as `normal` writes a name. */
function lessMakers(rows) {
    return new Set(rows.filter((row) => row.action === 'less' && row.maker.trim() !== '').map((row) => normal(row.maker)));
}
/**
 * Everything already in the history: a lane offers things like them, not the same things again. MORE LIKE THIS is the
 * exception: pressing it on a pick must not make that pick vanish from under the finger.
 */
function seenKeys(rows) {
    return new Set(rows.filter((row) => row.action !== 'more').map((row) => (0, exports.keyOf)(row.kind, row.ref)));
}
/** The person's strongest words, best first. */
function strongestWords(taste, limit) {
    return Object.entries(taste.tags)
        .filter(([, weight]) => weight > 0)
        .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
        .slice(0, limit)
        .map(([word]) => word);
}
/**
 * Words one step out: the DISCOVER map's close partners of the person's strongest words that are not in their taste yet,
 * each with the word it came from (for the why-line).
 */
function exploreWords(taste, neighbours) {
    const out = new Map();
    for (const word of strongestWords(taste, EXPLORE_FROM)) {
        for (const near of neighbours(word)) {
            const key = normal(near);
            if (key === '' || (taste.tags[key] ?? 0) !== 0 || out.has(key))
                continue;
            out.set(key, word);
        }
    }
    return out;
}
const VERB = {
    media: { played: 'PLAYED', default: 'OPENED' },
    song: { default: 'PLAYED' },
    book: { finished: 'FINISHED', opened: 'OPENED', default: 'READ' },
    thread: { default: 'READ' },
    room: { default: 'JOINED' },
    letter: { default: 'OPENED' },
    lore: { default: 'READ' },
    person: { default: 'VISITED' },
    maker: { default: 'OPENED' },
};
/** What was done, when the kind has no word of its own for it. */
const ACTION_VERB = { played: 'PLAYED', read: 'READ', finished: 'FINISHED', more: 'WANTED MORE LIKE' };
/** Rows that say nothing good about a thing: never the reason a pick is here. */
const NO_REASON = ['not_for_me', 'less', 'skipped'];
const shortTitle = (title) => (title.length > 60 ? `${title.slice(0, 57).trimEnd()}...` : title).toUpperCase();
/** Why a familiar pick is here: the history row it shares most with, or its maker. */
function familiarWhy(candidate, rows, taste) {
    const maker = candidate.maker ? normal(candidate.maker) : '';
    const words = new Set(candidate.words.map(normal));
    let best = null;
    let bestShared = 0;
    for (const row of rows) {
        if (NO_REASON.includes(row.action))
            continue;
        const shared = row.words.filter((word) => words.has(normal(word))).length + (maker !== '' && normal(row.maker) === maker ? 2 : 0);
        if (shared > bestShared) {
            best = row;
            bestShared = shared;
        }
    }
    if (best !== null && best.title !== '') {
        const verb = VERB[best.kind][best.action] ?? (best.action === 'opened' ? undefined : ACTION_VERB[best.action]) ?? VERB[best.kind].default;
        return `BECAUSE YOU ${verb} ${shortTitle(best.title)}`;
    }
    if (maker !== '' && (taste.creators[maker] ?? 0) > 0)
        return `MORE FROM ${candidate.maker?.toUpperCase()}`;
    const word = candidate.words.map(normal).find((one) => (taste.tags[one] ?? 0) > 0);
    return word ? `FITS ${word.toUpperCase()}` : 'PICKED FOR TODAY';
}
/**
 * One lane: up to `size` picks, about 7 familiar to 3 new, steady for a day. Hidden and already-seen things are left
 * out. A candidate with an openly shared reason counts as familiar and says that reason.
 */
function pickLane(candidates, context) {
    const { taste, rows, explore, now, size } = context;
    const day = Math.floor(now / DAY_MS);
    const hidden = hiddenKeys(rows);
    const seen = seenKeys(rows);
    const unique = new Map();
    for (const candidate of candidates)
        if (!hidden.has(candidate.key) && !seen.has(candidate.key) && !unique.has(candidate.key))
            unique.set(candidate.key, candidate);
    const familiar = [];
    const fresh = [];
    const rest = [];
    for (const candidate of unique.values()) {
        const fit = (0, recommend_1.tasteScore)({ tags: [...candidate.words], creator: candidate.maker }, taste) + (candidate.shared?.weight ?? 0);
        const jitter = (0, recommend_1.dayJitter)(candidate.key, day);
        if (fit >= FITS) {
            familiar.push({ candidate, score: fit + jitter });
            continue;
        }
        if (fit < 0)
            continue;
        const near = candidate.words.map(normal).find((word) => explore.has(word));
        if (near !== undefined)
            fresh.push({ candidate, score: jitter, from: explore.get(near), near });
        else
            rest.push({ candidate, score: jitter });
    }
    const best = (a, b) => b.score - a.score || (a.candidate.key < b.candidate.key ? -1 : 1);
    fresh.sort(best);
    rest.sort(best);
    // Familiar picks one at a time, each maker costing more for every pick of theirs already taken.
    const familiarOrder = [];
    const byMaker = new Map();
    const left = [...familiar];
    while (left.length > 0) {
        let at = 0;
        let value = -Infinity;
        left.forEach((one, index) => {
            const maker = one.candidate.maker ? normal(one.candidate.maker) : '';
            const cost = maker === '' ? 0 : SAME_MAKER * (byMaker.get(maker) ?? 0);
            if (one.score - cost > value || (one.score - cost === value && one.candidate.key < left[at].candidate.key)) {
                at = index;
                value = one.score - cost;
            }
        });
        const [taken] = left.splice(at, 1);
        familiarOrder.push(taken);
        const maker = taken.candidate.maker ? normal(taken.candidate.maker) : '';
        if (maker !== '')
            byMaker.set(maker, (byMaker.get(maker) ?? 0) + 1);
    }
    const picks = [];
    const takeFamiliar = () => {
        const one = familiarOrder.shift();
        if (one === undefined)
            return false;
        picks.push({ key: one.candidate.key, item: one.candidate.item, why: one.candidate.shared?.why ?? familiarWhy(one.candidate, rows, taste), fresh: false });
        return true;
    };
    const takeFresh = () => {
        const one = fresh.shift();
        if (one !== undefined) {
            picks.push({ key: one.candidate.key, item: one.candidate.item, why: `NEW TO YOU: NEAR ${one.from.toUpperCase()}`, fresh: true });
            return true;
        }
        const other = rest.shift();
        if (other === undefined)
            return false;
        picks.push({ key: other.candidate.key, item: other.candidate.item, why: 'NEW TO YOU', fresh: true });
        return true;
    };
    while (picks.length < size) {
        const place = picks.length % 10;
        const took = NEW_PLACES.has(place) ? takeFresh() || takeFamiliar() : takeFamiliar() || takeFresh();
        if (!took)
            break;
    }
    return picks;
}
