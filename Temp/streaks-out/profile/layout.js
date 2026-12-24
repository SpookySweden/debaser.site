"use strict";
/**
 * The profile as blocks (SPEC-profile-pages.md, part 1; R1205-11).
 *
 * A profile page is a set of blocks placed on a grid of 12 columns and fixed-height rows. The owner leaves as
 * much empty space as they like: nothing packs upward, so a gap stays a gap and the background shows through it
 * (Luke, 2026-12-05: "Free grid (Recommended)"). This file is the one place that knows the block kinds, how big
 * each may be, the default arrangement, what a valid layout is and the order a layout is read in. It draws
 * nothing: `app/components/ProfileBlocks.tsx` draws a layout, and (push 2) `ProfileLayoutEditor.tsx` edits one.
 *
 * Pure (its one import, ./showcase.ts, is pure too), so the check (`Temp/check-profile-blocks.cjs`), the page, the editor and the
 * repositories all read the same rules.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_LOOK_BYTES = exports.MAX_LAYOUT_BYTES = exports.plainWords = exports.DEFAULT_PROFILE_LAYOUT = exports.mostOf = exports.PROFILE_BLOCK_KINDS = exports.PROFILE_BLOCKS = exports.TEXT_BOX_REPORT_MAX = exports.TEXT_BOX_WORDS_MAX = exports.TEXT_BOX_TITLE_MAX = exports.PROFILE_GRID = void 0;
exports.readingOrder = readingOrder;
exports.layoutRows = layoutRows;
exports.checkLayout = checkLayout;
exports.sameLayout = sameLayout;
exports.kindsNotPlaced = kindsNotPlaced;
exports.placeBlock = placeBlock;
exports.nudgeBlock = nudgeBlock;
exports.removeBlock = removeBlock;
exports.withBoxWords = withBoxWords;
exports.withFramePicture = withFramePicture;
exports.withShowcasePicks = withShowcasePicks;
exports.textBoxReportWords = textBoxReportWords;
exports.layoutSaveProblem = layoutSaveProblem;
exports.lookSaveProblem = lookSaveProblem;
exports.storedLayout = storedLayout;
exports.layoutOrDefault = layoutOrDefault;
const showcase_1 = require("./showcase");
/** The grid every layout is placed on. */
exports.PROFILE_GRID = {
    /** Columns across the page. */
    columns: 12,
    /** A row's height in the spacing scale (`--spacing` x 10 = 40 px), and the gap between cells (x 2 = 8 px). */
    rowSpacing: 10,
    gapSpacing: 2,
    /** How tall a page may grow, in rows (about 2400 px), so a page cannot grow forever. */
    maxRows: 60,
    /** How many blocks a page may hold. */
    maxBlocks: 24,
    /**
     * Below this many pixels of page width the blocks stack in one column, in reading order (globals.css, the
     * `profile-page` container query, which must say the same number). The SPEC said "about 900"; 820 keeps the grid
     * on a 1280-wide screen with the side panel open (its page is about 880 wide), where a 3-column PICTURE still
     * holds the 176 px drawing.
     */
    stackBelow: 820,
};
/** A TEXT BOX's title, and its words: the bio's limit (SPEC part 1, "Blocks at first"). */
exports.TEXT_BOX_TITLE_MAX = 40;
exports.TEXT_BOX_WORDS_MAX = 400;
/** The most of a TEXT BOX a report copies: its title and its words, and nothing else (coordinator-1206, 2026-12-06). */
exports.TEXT_BOX_REPORT_MAX = exports.TEXT_BOX_TITLE_MAX + exports.TEXT_BOX_WORDS_MAX;
exports.PROFILE_BLOCKS = {
    // At least 3 rows: its title line, the comment menu, the country and the status line need them.
    name: { label: 'NAME CARD', min: { w: 4, h: 3 }, max: { w: 12, h: 6 }, required: true },
    picture: { label: 'PICTURE', min: { w: 2, h: 4 }, max: { w: 6, h: 14 } },
    song: { label: 'SONG', min: { w: 3, h: 3 }, max: { w: 12, h: 14 } },
    wire: { label: 'COMMENT WIRE', min: { w: 3, h: 1 }, max: { w: 12, h: 2 } },
    comments: { label: 'COMMENTS', min: { w: 3, h: 2 }, max: { w: 12, h: 16 } },
    tags: { label: 'TAGS', min: { w: 2, h: 2 }, max: { w: 8, h: 12 } },
    bio: { label: 'BIO', min: { w: 2, h: 2 }, max: { w: 8, h: 10 } },
    board: { label: 'BOARD ACTIVITY', min: { w: 3, h: 2 }, max: { w: 12, h: 16 } },
    letters: { label: 'LETTERS', min: { w: 3, h: 2 }, max: { w: 12, h: 12 } },
    playlists: { label: 'PLAYLISTS', min: { w: 3, h: 2 }, max: { w: 12, h: 12 } },
    // The room needs width: its characters walk across it.
    room: { label: 'ROOM', min: { w: 8, h: 4 }, max: { w: 12, h: 14 } },
    // The owner's words; up to four on a page. Three columns at least, so a title and a line of words fit beside the
    // editor's keys.
    textbox: { label: 'TEXT BOX', min: { w: 3, h: 3 }, max: { w: 12, h: 12 }, most: 4, start: { w: 4, h: 4 } },
    // One more of the owner's own filed pictures, with no comments.
    frame: { label: 'PICTURE FRAME', min: { w: 2, h: 3 }, max: { w: 8, h: 14 }, start: { w: 3, h: 6 } },
    // Four picks side by side at its full starting width (every card whole; coordinator-1206), in two rows if made narrower;
    // one SHOWCASE per page.
    showcase: { label: 'SHOWCASE', min: { w: 4, h: 4 }, max: { w: 12, h: 14 }, start: { w: 12, h: 9 } },
};
exports.PROFILE_BLOCK_KINDS = Object.keys(exports.PROFILE_BLOCKS);
/** How many of a kind one page may hold. */
const mostOf = (kind) => exports.PROFILE_BLOCKS[kind].most ?? 1;
exports.mostOf = mostOf;
/**
 * The page nobody has arranged (every profile until its owner saves a layout): today's page, opened out
 * (SPEC part 1, "The default layout"). The NAME CARD top left, the PICTURE under it and the SONG beside it, the WIRE
 * across under both; TAGS and BIO in the right-hand column with a gap between; BOARD ACTIVITY, COMMENTS, LETTERS and
 * PLAYLISTS in two columns with a gutter of empty space between them; the ROOM across the foot. Gaps are left on
 * purpose: they are where the background shows.
 */
exports.DEFAULT_PROFILE_LAYOUT = [
    { id: 'name', kind: 'name', x: 0, y: 0, w: 7, h: 4 },
    { id: 'tags', kind: 'tags', x: 8, y: 0, w: 4, h: 4 },
    { id: 'picture', kind: 'picture', x: 0, y: 5, w: 3, h: 8 },
    { id: 'song', kind: 'song', x: 3, y: 5, w: 5, h: 8 },
    { id: 'bio', kind: 'bio', x: 8, y: 6, w: 4, h: 4 },
    { id: 'wire', kind: 'wire', x: 0, y: 14, w: 8, h: 1 },
    { id: 'board', kind: 'board', x: 0, y: 16, w: 5, h: 4 },
    { id: 'comments', kind: 'comments', x: 7, y: 16, w: 5, h: 6 },
    { id: 'letters', kind: 'letters', x: 0, y: 21, w: 5, h: 4 },
    { id: 'playlists', kind: 'playlists', x: 7, y: 23, w: 5, h: 4 },
    // Room for a tall character and an open speech bubble over it (ProfileRoom sizes its stage to them).
    { id: 'room', kind: 'room', x: 0, y: 28, w: 12, h: 9 },
];
/**
 * The order a layout is read in: top to bottom, then left to right. It is the order the blocks are written into
 * the page, so a screen reader, the keyboard's Tab and the stacked one-column page (a narrow window, the phone) all
 * follow it, while the grid places each block where its owner put it.
 */
function readingOrder(layout) {
    return [...layout].sort((a, b) => a.y - b.y || a.x - b.x || a.id.localeCompare(b.id));
}
/** How many rows a layout reaches down to: the grid's height. */
function layoutRows(layout) {
    return layout.reduce((rows, block) => Math.max(rows, block.y + block.h), 0);
}
function overlaps(a, b) {
    return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
const isWhole = (value) => typeof value === 'number' && Number.isInteger(value);
/** Typed words kept as plain text: line ends made one kind, and every other control character taken out. */
const CONTROL = /[\u0000-\u0009\u000B-\u001F\u007F]/g;
// Half of an emoji (a surrogate without its pair) is not text, and the database refuses JSON that holds one.
const HALF = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
const plainWords = (text) => text.replace(/\r\n?/g, '\n').replace(CONTROL, '').replace(HALF, '');
exports.plainWords = plainWords;
/** A picture's id as the stores write them: no spaces, no quotes or angle brackets, not too long. */
const PICTURE_ID = /^[^\s"'<>]{1,100}$/;
/** A TEXT BOX's words read from anything, or the reason they can't be kept. */
function readWords(raw) {
    if (raw === undefined || raw === null)
        return { title: '', words: '' };
    if (typeof raw !== 'object' || Array.isArray(raw))
        return 'has words of the wrong shape';
    const { title = '', words = '' } = raw;
    if (typeof title !== 'string' || typeof words !== 'string')
        return 'has words of the wrong shape';
    const clean = { title: (0, exports.plainWords)(title), words: (0, exports.plainWords)(words) };
    if (clean.title.length > exports.TEXT_BOX_TITLE_MAX)
        return `has a title longer than ${exports.TEXT_BOX_TITLE_MAX}`;
    if (clean.words.length > exports.TEXT_BOX_WORDS_MAX)
        return `has words longer than ${exports.TEXT_BOX_WORDS_MAX}`;
    return clean;
}
/**
 * Whether something is a layout the page may draw, and if not, every reason why. Accepts anything (a stored
 * value can be any shape) and returns a clean copy that holds only the known fields: a TEXT BOX's words (plain text,
 * capped), a PICTURE FRAME's picture id and a SHOWCASE's picks (kind and id), and nothing else a request added.
 *
 * Refused: not a list; more than 24 blocks; an unknown kind; a duplicated id; a kind placed more often than its
 * `most` (four TEXT BOXes, one of every other kind); a block outside the 12 columns or below row 60; a size outside its
 * kind's smallest and largest; words of the wrong shape or past their caps; a picture id that is not one; picks of the
 * wrong shape, more than four, of an unknown kind, with an id that is not one or the same twice; two blocks
 * overlapping; and a layout without exactly one NAME CARD.
 */
function checkLayout(value) {
    if (!Array.isArray(value))
        return { ok: false, problems: ['not a list of blocks'] };
    const problems = [];
    if (value.length > exports.PROFILE_GRID.maxBlocks)
        problems.push(`more than ${exports.PROFILE_GRID.maxBlocks} blocks`);
    const layout = [];
    const ids = new Set();
    const kinds = new Map();
    value.forEach((raw, index) => {
        const at = `block ${index + 1}`;
        if (typeof raw !== 'object' || raw === null) {
            problems.push(`${at} is not a block`);
            return;
        }
        const entry = raw;
        const kind = entry.kind;
        // Its own names only: `in` would also let `constructor` or `toString` through, and the page would throw.
        if (typeof kind !== 'string' || !Object.prototype.hasOwnProperty.call(exports.PROFILE_BLOCKS, kind)) {
            problems.push(`${at} has an unknown kind`);
            return;
        }
        const spec = exports.PROFILE_BLOCKS[kind];
        const id = typeof entry.id === 'string' && entry.id.length > 0 && entry.id.length <= 40 ? entry.id : null;
        if (id === null)
            problems.push(`${at} has no id`);
        else if (ids.has(id))
            problems.push(`${at} repeats the id ${id}`);
        const placed = (kinds.get(kind) ?? 0) + 1;
        const most = (0, exports.mostOf)(kind);
        if (placed === most + 1)
            problems.push(most === 1 ? `${spec.label} is placed twice` : `${spec.label} is placed more than ${most} times`);
        const { x, y, w, h } = entry;
        if (!isWhole(x) || !isWhole(y) || !isWhole(w) || !isWhole(h)) {
            problems.push(`${spec.label} has no whole-cell place and size`);
            return;
        }
        if (x < 0 || y < 0 || x + w > exports.PROFILE_GRID.columns || y + h > exports.PROFILE_GRID.maxRows) {
            problems.push(`${spec.label} is outside the grid`);
        }
        if (w < spec.min.w || h < spec.min.h)
            problems.push(`${spec.label} is smaller than it may be`);
        if (w > spec.max.w || h > spec.max.h)
            problems.push(`${spec.label} is bigger than it may be`);
        if (id !== null)
            ids.add(id);
        kinds.set(kind, placed);
        const block = { id: id ?? `${kind}-${index}`, kind: kind, x, y, w, h };
        if (kind === 'textbox') {
            const words = readWords(entry.text);
            if (typeof words === 'string')
                problems.push(`${spec.label} ${words}`);
            else
                block.text = words;
        }
        if (kind === 'frame' && entry.pictureId !== undefined && entry.pictureId !== null) {
            if (typeof entry.pictureId === 'string' && PICTURE_ID.test(entry.pictureId))
                block.pictureId = entry.pictureId;
            else
                problems.push(`${spec.label} has a picture that is not one`);
        }
        if (kind === 'showcase') {
            const picks = (0, showcase_1.readPicks)(entry.picks);
            if (typeof picks === 'string')
                problems.push(`${spec.label} ${picks}`);
            else
                block.picks = picks;
        }
        layout.push(block);
    });
    for (let i = 0; i < layout.length; i += 1) {
        for (let j = i + 1; j < layout.length; j += 1) {
            if (overlaps(layout[i], layout[j])) {
                problems.push(`${exports.PROFILE_BLOCKS[layout[i].kind].label} overlaps ${exports.PROFILE_BLOCKS[layout[j].kind].label}`);
            }
        }
    }
    for (const kind of exports.PROFILE_BLOCK_KINDS) {
        if (exports.PROFILE_BLOCKS[kind].required === true && !kinds.has(kind)) {
            problems.push(`the ${exports.PROFILE_BLOCKS[kind].label} is missing`);
        }
    }
    return problems.length === 0 ? { ok: true, layout } : { ok: false, problems };
}
/* The editor's moves (push 2, `ProfileLayoutEditor.tsx`). Pure, so the check tests them without a browser. */
/**
 * Whether two layouts place the same blocks in the same places, holding the same words and pictures, whatever order
 * they were listed in.
 */
function sameLayout(a, b) {
    const key = (layout) => JSON.stringify(readingOrder(layout).map(({ id, kind, x, y, w, h, text, pictureId, picks }) => [
        id,
        kind,
        x,
        y,
        w,
        h,
        text?.title ?? null,
        text?.words ?? null,
        pictureId ?? null,
        (picks ?? []).map((pick) => `${pick.kind}:${pick.id}`),
    ]));
    return key(a) === key(b);
}
/** The kinds a layout can take one more of, in the order the + BLOCK list shows them. */
function kindsNotPlaced(layout) {
    return exports.PROFILE_BLOCK_KINDS.filter((kind) => layout.filter((block) => block.kind === kind).length < (0, exports.mostOf)(kind));
}
/** The id a new block of a kind gets: the kind itself for a kind held once, else the first free `kind-n`. */
function newBlockId(layout, kind) {
    if ((0, exports.mostOf)(kind) === 1)
        return kind;
    for (let n = 1;; n += 1) {
        if (!layout.some((block) => block.id === `${kind}-${n}`))
            return `${kind}-${n}`;
    }
}
/**
 * The layout with one more block, put at the first free place reading top to bottom, then left to right: its size
 * on the default layout (or its `start` size, for a kind the default does not place) if that fits anywhere, else its
 * smallest. `null` when the page has no room for it, or already
 * holds as many of it as it may. A new TEXT BOX starts with no words; a new PICTURE FRAME with no picture.
 */
function placeBlock(layout, kind) {
    if (!kindsNotPlaced(layout).includes(kind) || layout.length >= exports.PROFILE_GRID.maxBlocks)
        return null;
    const usual = exports.DEFAULT_PROFILE_LAYOUT.find((block) => block.kind === kind);
    const sizes = [usual === undefined ? (exports.PROFILE_BLOCKS[kind].start ?? null) : { w: usual.w, h: usual.h }, exports.PROFILE_BLOCKS[kind].min].filter((size) => size !== null);
    const id = newBlockId(layout, kind);
    for (const { w, h } of sizes) {
        for (let y = 0; y + h <= exports.PROFILE_GRID.maxRows; y += 1) {
            for (let x = 0; x + w <= exports.PROFILE_GRID.columns; x += 1) {
                const candidate = { id, kind, x, y, w, h, ...(kind === 'textbox' ? { text: { title: '', words: '' } } : {}), ...(kind === 'showcase' ? { picks: [] } : {}) };
                if (!layout.some((block) => overlaps(block, candidate)))
                    return [...layout, candidate];
            }
        }
    }
    return null;
}
/**
 * The layout with one block moved or resized by a step, or `null` when the step would break the rules (off the grid,
 * onto another block, past its kind's sizes). Nothing else moves: a gap stays a gap.
 */
function nudgeBlock(layout, id, nudge) {
    const next = layout.map((block) => block.id === id
        ? { ...block, x: block.x + (nudge.dx ?? 0), y: block.y + (nudge.dy ?? 0), w: block.w + (nudge.dw ?? 0), h: block.h + (nudge.dh ?? 0) }
        : block);
    return checkLayout(next).ok ? next : null;
}
/**
 * The layout without one block. A block of the page's own content keeps it (only its place goes); a TEXT BOX or a
 * PICTURE FRAME takes its words or its choice of picture with it, since the layout is where they live. The NAME CARD
 * cannot be taken off.
 */
function removeBlock(layout, id) {
    return layout.filter((block) => block.id !== id || exports.PROFILE_BLOCKS[block.kind].required === true);
}
/** The layout with one TEXT BOX's words changed (plain text, cut to their caps as the box's fields cut them). */
function withBoxWords(layout, id, text) {
    // Cleaned again after the cut, which can split an emoji at the cap.
    const cut = (words, most) => (0, exports.plainWords)((0, exports.plainWords)(words).slice(0, most));
    const clean = { title: cut(text.title, exports.TEXT_BOX_TITLE_MAX), words: cut(text.words, exports.TEXT_BOX_WORDS_MAX) };
    return layout.map((block) => (block.id === id && block.kind === 'textbox' ? { ...block, text: clean } : block));
}
/** The layout with one PICTURE FRAME's picture chosen, or cleared with `null`. */
function withFramePicture(layout, id, pictureId) {
    return layout.map((block) => {
        if (block.id !== id || block.kind !== 'frame')
            return block;
        const { pictureId: _old, ...rest } = block;
        void _old;
        return pictureId === null ? rest : { ...rest, pictureId };
    });
}
/**
 * The layout with one SHOWCASE's picks changed. Only kind and id are kept, at most four, no pick twice: a pick carrying
 * anything more (a title, an address) is stripped. Picks the rules refuse leave the block as it was.
 */
function withShowcasePicks(layout, id, picks) {
    const clean = (0, showcase_1.readPicks)(picks.map((pick) => ({ kind: pick.kind, id: pick.id })));
    if (typeof clean === 'string')
        return layout;
    return layout.map((block) => (block.id === id && block.kind === 'showcase' ? { ...block, picks: clean } : block));
}
/** What a report about a TEXT BOX carries: its title and its words, at most `TEXT_BOX_REPORT_MAX` characters. */
function textBoxReportWords(text) {
    if (text === undefined)
        return '';
    return [text.title.trim(), text.words.trim()].filter((part) => part.length > 0).join('\n').slice(0, exports.TEXT_BOX_REPORT_MAX);
}
/**
 * How big a stored layout and look may be, in bytes of JSON. The database refuses 16 KB and 4 KB
 * (20261205115353_profile_pages.sql) and counts its own spelling of the JSON, which adds a space after every colon and
 * comma; these caps sit well under that, so a save the page allows is never refused there.
 */
exports.MAX_LAYOUT_BYTES = 12000;
exports.MAX_LOOK_BYTES = 3000;
const jsonBytes = (value) => new TextEncoder().encode(JSON.stringify(value)).length;
/**
 * Why a layout may not be saved, in the store's own words, or `undefined` when it may. `null` (back to the default)
 * may always be saved. Both repositories ask this before they store anything, so a hand-written request cannot store
 * a layout the page would refuse to draw.
 */
function layoutSaveProblem(layout) {
    if (layout === null)
        return undefined;
    const checked = checkLayout(layout);
    if (!checked.ok)
        return `THAT LAYOUT CANNOT BE SAVED: ${checked.problems[0].toUpperCase()}.`;
    if (jsonBytes(checked.layout) > exports.MAX_LAYOUT_BYTES)
        return 'THAT LAYOUT IS TOO BIG TO SAVE.';
    return undefined;
}
/** Why a look may not be saved, or `undefined`. Its names are settled in push 3; here only its shape and size. */
function lookSaveProblem(look) {
    if (look === null)
        return undefined;
    if (typeof look !== 'object' || Array.isArray(look))
        return 'THAT LOOK CANNOT BE SAVED.';
    if (jsonBytes(look) > exports.MAX_LOOK_BYTES)
        return 'THAT LOOK IS TOO BIG TO SAVE.';
    return undefined;
}
/** A stored layout read back: the clean copy when the rules accept it, else `null` (the page draws the default). */
function storedLayout(value) {
    if (value === null || value === undefined)
        return null;
    const checked = checkLayout(value);
    return checked.ok ? checked.layout : null;
}
/**
 * The layout a page draws: the stored one when it is valid, otherwise the default. Nothing stored (every profile
 * until push 2, and every profile whose owner never saved one) means the default; a stored layout the rules refuse
 * (written by an older version, or by hand) falls back to it too rather than drawing a broken page.
 */
function layoutOrDefault(stored) {
    if (stored === null || stored === undefined)
        return exports.DEFAULT_PROFILE_LAYOUT;
    const checked = checkLayout(stored);
    return checked.ok ? checked.layout : exports.DEFAULT_PROFILE_LAYOUT;
}
