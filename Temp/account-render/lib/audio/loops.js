"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GLOBE = exports.LOOP_SAMPLE_MS = exports.MAX_LOOPS = void 0;
exports.loopLabel = loopLabel;
exports.originMark = originMark;
exports.loopFace = loopFace;
exports.loopNotes = loopNotes;
exports.originInk = originInk;
exports.originLabel = originLabel;
exports.originWhereLabel = originWhereLabel;
exports.loopState = loopState;
exports.loopServerState = loopServerState;
exports.subscribeToLoops = subscribeToLoops;
exports.saveLoop = saveLoop;
exports.recentId = recentId;
exports.placeId = placeId;
exports.rememberPlay = rememberPlay;
exports.clearLoop = clearLoop;
exports.clearAllLoops = clearAllLoops;
const web_audio_1 = require("../web/web-audio");
/** The most entries kept. Past this the oldest go, because a history nobody prunes is a list nobody reads. */
exports.MAX_LOOPS = 30;
/**
 * How often the player writes your position into the grid.
 *
 * **Not per `timeupdate`.** That fires several times a second, and every write wakes every listener and
 * re-serialises the whole list - a store write per tick is a page that stutters while it plays. Five
 * seconds is fine enough that pressing a plate returns you to within a few bars of where you were, and
 * coarse enough that a track costs about a dozen writes rather than three hundred.
 *
 * It is the loop's own clock, deliberately, not the queue's heartbeat: a broadcast has to stay under
 * `QUEUE_STALE_SECONDS` to keep a lamp green, while this only has to be recent enough to be useful.
 */
exports.LOOP_SAMPLE_MS = 5000;
/** Where the loops live. Named like the player's own key so the storage reads as one set of settings. */
const LOOPS_KEY = 'debaser.audio.loops.v1';
/**
 * What a loop is called when the track it points at is gone.
 *
 * The same shape as `unresolvedTrackTitle`: a loop stores the track's `src` and not a copy of it, so a
 * renamed file is not a stale label here and a deleted one leaves a loop the app cannot place. The row
 * says so rather than drawing blank.
 */
function loopLabel(loop, shelf) {
    const track = shelf.find((entry) => entry.src === loop.trackId);
    // A WEB track is on no shelf by design: the title it was recorded under is its name.
    if (track === undefined && (0, web_audio_1.isWebAudioSrc)(loop.trackId))
        return loop.label;
    return track?.title ?? `${loop.label} (NOT ON THE SHELF)`;
}
/**
 * The mark on an icon: what kind of thing this is, in one glyph.
 *
 * A *character*, not a picture - the same rule as `app/lib/ui/icons.ts`, and the reason is the asset rules
 * rather than taste: nothing on this site draws an icon in CSS or SVG, and the grid needs the kinds
 * tellable apart at a glance.
 *
 * **The shelf's mark is a music note, and it is the only mark that carries a colour.** The glyph says
 * *what* it is (a piece of music) and the colour says *where from* (your own listening, which is what most
 * of the grid is). The other two are a person's head and a note for a broadcast, so no two entries read
 * alike - which is the whole job, since the grid withholds the text that would otherwise explain them.
 */
function originMark(origin) {
    switch (origin) {
        case 'profile':
            return '☻';
        case 'queue':
            return '♫';
        case 'shelf':
        case 'own':
            return '♪';
    }
}
/**
 * The face an icon wears: text-character art, built from type and nothing else.
 *
 * **Why characters.** The asset rules forbid drawing an icon in code (no CSS or SVG art) and no
 * generated or rasterised pictures; the owner asked for these to be *constructed* from what is to hand
 * instead, and a face made of letters is the oldest version of that - the emoticon. It is also the
 * only kind of picture that is exactly as crisp at every size, because it is a font.
 *
 * **The frame says where it came from, the eyes say how it feels.** Two characters each side, three in
 * the middle, always seven in all - so a change of mood swaps the letters inside a box that never
 * changes width, and nothing beside the icon moves (the reveal rule in CLAUDE.md):
 *
 *   d(-_-)b   the shelf - a face in headphones
 *   [(-_-)]   somebody's profile - a face in a picture frame
 *   ((-_-))   heard on a queue - a face between radio waves
 *
 * A track a followed queue displaced rests with a sad face (`._.`), because it was not left by choice.
 */
function loopFace(origin, mood, takenOver = false) {
    const [left, right] = FACE_FRAMES[origin];
    const eyes = mood === 'rest' && takenOver ? '._.' : FACE_EYES[mood];
    return `${left}${eyes}${right}`;
}
const FACE_FRAMES = {
    shelf: ['d(', ')b'],
    own: ['d(', ')b'],
    profile: ['[(', ')]'],
    queue: ['((', '))'],
};
const FACE_EYES = {
    rest: '-_-',
    hover: '^o^',
    press: '>_<',
    scared: 'O_O',
    playing: '^_^',
};
/**
 * What floats above the face: notes while it is pointed at or singing, alarm while its X is.
 * Empty at rest and when pressed. Drawn in a line the tile always reserves, so it appearing moves nothing.
 */
function loopNotes(mood) {
    switch (mood) {
        case 'hover':
            return '♪ ♫';
        case 'playing':
            return '♪';
        case 'scared':
            return '! !';
        case 'rest':
        case 'press':
            return '';
    }
}
/**
 * The Tailwind ink each mark wears.
 *
 * A class rather than a colour value, because a component that writes a hex is the fault
 * `Temp/check-surreal.cjs` fails on - every fill on this site resolves to one of the nine tokens. The
 * shelf's note is Royal Blue (`ena`), which is the same blue the player's hardware plates use, so the
 * site's own music reads as the site's own music.
 */
function originInk(origin) {
    return origin === 'shelf' || origin === 'own' ? 'text-accent-ink' : 'text-ink';
}
/** What a plate says about where it came from, under the title. */
function originLabel(entry) {
    if (entry.kind === 'taken-over') {
        return `TAKEN OVER BY ${(entry.displacedBy ?? 'SOMEONE').toUpperCase()}`;
    }
    switch (entry.origin) {
        case 'profile':
            return 'FROM A PROFILE';
        case 'queue':
            return 'HEARD ON A QUEUE';
        case 'shelf':
            return 'FROM THE SHELF';
        case 'own':
            return 'YOU HAD THIS ON';
    }
}
/**
 * The globe, as a glyph.
 *
 * A character like every other mark here (`app/lib/ui/icons.ts`), and the right one for the job: it is the
 * universal sign for "this goes somewhere on the web", which is exactly what the link beside it does. The
 * asset rules forbid drawing one, and a glyph is what a text-mode machine had.
 */
exports.GLOBE = '⊕';
/**
 * Where an entry came from, in the reader's words - what the globe's link says it opens.
 *
 * Separate from `originLabel` because they answer different questions: that one says *what kind of thing*
 * this is, and this one names the actual place. A caption shows both, so a reader knows where the globe
 * goes before spending a press on it.
 *
 * A track with no recorded href reads as `null` rather than as a guess, and the caption then draws no
 * globe at all. An empty link and a link to the wrong place look the same to a reader, and only one of
 * them is honest.
 */
function originWhereLabel(entry) {
    if (entry.originHref === undefined)
        return null;
    // Saved in this browser under an old name (WEB, ARCHIVE, the catalogue's MEDIA page); its old address redirects.
    if (entry.originWhere === 'WEB' || entry.originWhere === 'ARCHIVE')
        return 'MEDIA';
    if (entry.originWhere === 'THE MEDIA PAGE')
        return 'THE FILES PAGE';
    return entry.originWhere ?? 'WHERE THIS CAME FROM';
}
/* ------------------------------------------------------------------------------------------------
 * The store
 * ------------------------------------------------------------------------------------------------ */
/**
 * The loops, as a tiny external store.
 *
 * The same shape as `DesktopSidebar`'s panel and `MusicPlayer`'s bar setting: a module-level value read
 * through `useSyncExternalStore`, so a window can draw the list and a catch-up can write to it without
 * either knowing about the other. A provider would work too and would be more machinery than a list
 * read in two places needs.
 */
const listeners = new Set();
/** One shared empty array, so a reader with no loops does not get a new identity on every render. */
const NONE = [];
/** Whether one parsed entry is really a loop - a hand-edited storage entry costs its own row, not a throw. */
/**
 * A stored entry that still makes sense.
 *
 * `origin`, `playedAt` and `plays` are *optional here and defaulted below*, which is a deliberate
 * migration rather than laxity: the key `debaser.audio.loops.v1` held entries written before this store
 * became quick access, and a reader who used the old tab would otherwise lose their whole history to a
 * validation rule. Old entries read as `own` with no play count, which is the closest true thing.
 */
function isLoop(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    const entry = value;
    return (typeof entry.id === 'string' &&
        typeof entry.label === 'string' &&
        typeof entry.trackId === 'string' &&
        typeof entry.positionSeconds === 'number' &&
        typeof entry.savedAt === 'string' &&
        (entry.kind === 'own' || entry.kind === 'taken-over'));
}
/** One stored entry, with the fields a pre-quick-access record does not have filled in. */
function normalise(entry) {
    return {
        ...entry,
        origin: entry.origin ?? 'own',
        playedAt: entry.playedAt ?? entry.savedAt,
        plays: typeof entry.plays === 'number' ? entry.plays : 0,
    };
}
function readStored() {
    if (typeof window === 'undefined')
        return NONE;
    try {
        const raw = window.localStorage.getItem(LOOPS_KEY);
        if (raw === null)
            return NONE;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed))
            return NONE;
        return parsed.filter(isLoop).map(normalise);
    }
    catch {
        // Storage blocked, or the entry is not JSON: an empty history is the honest answer.
        return NONE;
    }
}
let loops = readStored();
function persist() {
    try {
        window.localStorage.setItem(LOOPS_KEY, JSON.stringify(loops));
    }
    catch {
        // Storage unavailable: the loops hold for this visit only, which is better than throwing.
    }
}
/** The loops as they are now, for `useSyncExternalStore`. */
function loopState() {
    return loops;
}
/** The server render has no storage, so it has no loops - and hydration matches it. */
function loopServerState() {
    return NONE;
}
/** Draws from the store: the listener fires when a loop is saved or cleared. */
function subscribeToLoops(listener) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
}
function commit(next) {
    loops = next;
    persist();
    for (const listener of listeners)
        listener();
}
/**
 * Save a *place*: a track and a second, deliberately.
 *
 * Used by the queue window for what a takeover displaced, and by anything else that wants to keep one bar
 * for its own sake. Saving the same place twice replaces rather than duplicates: two plates for one place
 * would be a list that lies about how much history it holds. The identity is the track and the whole
 * second, because a second is as fine as a position is worth keeping.
 *
 * **This is not how listening is recorded** - that is `rememberPlay`, and the two are different on
 * purpose. This one creates a *new* plate each time the place differs, which is right for a deliberate
 * loop and wrong for a play.
 */
function saveLoop(entry) {
    const at = Math.max(0, Math.floor(entry.positionSeconds));
    const now = new Date().toISOString();
    const loop = {
        id: placeId(entry.trackId, at),
        label: entry.label,
        trackId: entry.trackId,
        positionSeconds: at,
        kind: entry.kind,
        origin: entry.origin ?? 'own',
        originHref: entry.originHref,
        originWhere: entry.originWhere,
        originContext: entry.originContext,
        savedAt: now,
        playedAt: now,
        plays: 0,
        displacedBy: entry.displacedBy,
    };
    commit([loop, ...loops.filter((existing) => existing.id !== loop.id)].slice(0, exports.MAX_LOOPS));
    return loop;
}
/**
 * One plate per **track**, keyed by the track alone.
 *
 * The identity split this store's header explains, in one line: a recent is a track you played, so playing
 * it again must find the same plate and move it up the list rather than adding a second one beside it.
 * A *loop*, by contrast, is `placeId` - the track and the second.
 */
function recentId(trackId) {
    return `recent:${trackId}`;
}
/** A deliberate place: the track and the whole second. */
function placeId(trackId, positionSeconds) {
    return `${trackId}@${Math.max(0, Math.floor(positionSeconds))}`;
}
/**
 * Record that a track is playing, for the quick-access grid.
 *
 * **Called on a throttle, never per tick.** `timeupdate` fires several times a second, and the caller
 * decides how often to write here - `LOOP_SAMPLE_MS` is how often the player's own listener does. That
 * split is deliberate: this function is pure store work, so it can be called from a check with no clock
 * at all, and the throttling lives with the thing that has the clock.
 *
 * Counting is the subtle part. `plays` increments when the *track changes*, not on every write - otherwise
 * a three-minute song would report 60 plays and the icon's "you return to this" reading would be noise.
 * A write for the track already at the top of the list is a position update; a write for a different track
 * is a new play of that track.
 */
function rememberPlay(entry) {
    const id = recentId(entry.trackId);
    const existing = loops.find((candidate) => candidate.id === id);
    const at = Math.max(0, Math.floor(entry.positionSeconds));
    const now = new Date().toISOString();
    // A different track from the one at the top is a new play; the same one is the clock moving.
    const isNewPlay = loops.length === 0 || loops[0].id !== id;
    const source = {
        id,
        label: entry.label,
        trackId: entry.trackId,
        positionSeconds: at,
        kind: 'own',
        origin: entry.origin ?? 'shelf',
        // The source is only knowable at the *first* play, so an href already recorded is kept: playing the
        // same file later from somewhere else does not rewrite where the reader first found it, which is what
        // the brief asks the globe to point at ("where you initially started playing it from").
        originHref: existing?.originHref ?? entry.originHref,
        originWhere: existing?.originWhere ?? entry.originWhere,
        // The latest play's, deliberately with no fallback: a song heard in a queue and replayed from the
        // music window is no longer being heard as part of that queue.
        originContext: entry.originContext,
        lengthSeconds: entry.lengthSeconds ?? existing?.lengthSeconds,
        savedAt: existing?.savedAt ?? now,
        playedAt: now,
        plays: (existing?.plays ?? 0) + (isNewPlay ? 1 : 0),
    };
    commit([source, ...loops.filter((candidate) => candidate.id !== id)].slice(0, exports.MAX_LOOPS));
    return source;
}
/** Clear one loop - what the red X in its corner does. */
function clearLoop(id) {
    const next = loops.filter((loop) => loop.id !== id);
    // Nothing changed: do not wake every listener for a press that removed nothing.
    if (next.length !== loops.length)
        commit(next);
}
/** Clear them all, for a reader who wants the tab empty. */
function clearAllLoops() {
    if (loops.length > 0)
        commit(NONE);
}
