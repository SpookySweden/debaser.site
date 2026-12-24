"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.looksKeys = exports.THEME_SECTION = exports.COLUMN_GAP = exports.COLUMN_W = exports.LOOKS_SECTION = void 0;
exports.choiceLayout = choiceLayout;
exports.evenRows = evenRows;
exports.sectionHeight = sectionHeight;
exports.looksHeight = looksHeight;
exports.sheetSections = sheetSections;
exports.shareColumns = shareColumns;
exports.sheetLayout = sheetLayout;
/** The LOOKS section's id: not a tab of any background. */
exports.LOOKS_SECTION = 'looks';
/** One column's width, and the room between columns (the window's `w-82` and `gap-4`). */
exports.COLUMN_W = 328;
exports.COLUMN_GAP = 16;
/*
 * Rows, as drawn (measured in Chrome, 2026-11-17, `Temp/browse/settingsui-rows.cjs`): a slider's line and the pixel after it;
 * a line of bracket keys and the pixel after it, and each line more when they wrap; a section's title line and the room under
 * it; the gap between two sections; an XY pad's block.
 */
const ROW = 25;
const KEYS = 28.5;
const KEYS_MORE = 31.5;
const TITLE = 28;
const SECTION_GAP = 8;
const PAD = 97;
/** A line of 13px Plex Mono holds this many letters a pixel: each letter is 0.6em. */
const LETTER = 7.8;
/** A bracket key's own padding and the gap after it. */
const KEY_EXTRA = 12;
/** What is left of a column for a choice's keys, beside its name and its two row keys. */
const CHOICE_ROOM = exports.COLUMN_W - 96 - 52 - 12;
/**
 * The window round the sheet (its title line, frame and padding). There is no head above the columns on a computer any more
 * (Luke, 2026-12-01, card R1201-10: "Numbers on title line"): `[ THEME ]`, the theme's name and the meters sit on the
 * window's title line beside `[ 50% ]`, so the sheet starts right under it. A background with `numbersOnTitle` has its meters
 * there as numbers only and `[ THEME ]` atop its first column, a section of its own (`THEME_SECTION`) one line of keys tall.
 */
const CHROME = 56;
/** `[ THEME ]` atop the first column, for a background whose title line has no room for it (`numbersOnTitle`). */
exports.THEME_SECTION = 'theme';
/** How tall a run of bracket keys is when it wraps in `room` pixels. */
const keysHeight = (labels, room) => KEYS + (keyLines(labels, room) - 1) * KEYS_MORE;
/** How many lines a run of bracket keys takes in `room` pixels. */
function keyLines(labels, room) {
    let lines = 1;
    let used = 0;
    for (const label of labels) {
        const width = keyWidth(label);
        if (used > 0 && used + width > room) {
            lines += 1;
            used = 0;
        }
        used += width;
    }
    return lines;
}
const keyWidth = (label) => (label.length + 4) * LETTER + KEY_EXTRA;
/**
 * Where a choice's keys go. Beside its name, in the controls' column, when they fit on one line there (POINTER `[ STIR ]
 * [ IGNORE ]`); otherwise on lines of their own under the name, the column's full width, shared out evenly so no key is left
 * alone on a line (KALEIDOSCOPE `[ OFF ] [ 2 ] [ 4 ] [ 8 ]`, then GRAIN's seven as four and three). `rows` holds the options'
 * places in the list, line by line.
 */
function choiceLayout(knob) {
    const labels = knob.options.map((option) => option.label);
    if (keyLines(labels, CHOICE_ROOM) === 1)
        return { beside: true, rows: [labels.map((_, index) => index)] };
    return { beside: false, rows: evenRows(labels, exports.COLUMN_W) };
}
/**
 * A run of bracket keys on as few lines as fit in `room`, shared out evenly between them (six keys on two lines: three and
 * three, not five and one). Each line is the keys' places in the list.
 */
function evenRows(labels, room) {
    const places = labels.map((_, index) => index);
    const per = Math.ceil(labels.length / keyLines(labels, room));
    const rows = [];
    for (let start = 0; start < places.length; start += per)
        rows.push(places.slice(start, start + per));
    // Even shares that would overrun the room (one long name among short ones) fall back to filling each line in turn.
    if (rows.every((row) => row.reduce((sum, index) => sum + keyWidth(labels[index]), 0) <= room))
        return rows;
    const greedy = [[]];
    let used = 0;
    for (const index of places) {
        if (used > 0 && used + keyWidth(labels[index]) > room) {
            greedy.push([]);
            used = 0;
        }
        greedy[greedy.length - 1].push(index);
        used += keyWidth(labels[index]);
    }
    return greedy;
}
/** The LOOKS section's first keys, in order: RESET, PARTY, then the background's ready-made looks. */
const looksKeys = (def) => ['RESET', 'PARTY', ...def.looks.map((look) => look.label)];
exports.looksKeys = looksKeys;
/** A choice's note: one close line of small type. */
const NOTE = 17;
/** A choice's height: one line of keys beside its name, or its name's line and then its lines of keys; its note, if any. */
const choiceHeight = (knob) => {
    const { beside, rows } = choiceLayout(knob);
    return (beside ? KEYS : ROW + 4 + KEYS + (rows.length - 1) * KEYS_MORE) + (knob.note === undefined ? 0 : NOTE);
};
function widgetsOf(def) {
    const inWidget = new Map();
    for (const widget of def.widgets)
        for (const key of widget.kind === 'pad' ? [widget.x, widget.y] : [widget.low, widget.high])
            inWidget.set(key, widget);
    return inWidget;
}
/** A tab's section as the window draws it (`KnobList` in `BackdropSettingsWindow.tsx`, the same walk). */
function sectionHeight(def, tab) {
    const inWidget = widgetsOf(def);
    const drawn = new Set();
    let height = TITLE;
    let switches = [];
    const flush = () => {
        if (switches.length > 0)
            height += keysHeight(switches, exports.COLUMN_W);
        switches = [];
    };
    const widgetHeight = (widget) => (widget.kind === 'pad' ? PAD : ROW);
    for (const knob of def.knobs) {
        const widget = inWidget.get(knob.key);
        if (widget !== undefined) {
            if (widget.tab !== tab || drawn.has(widget.id) || knob.tab !== tab)
                continue;
            flush();
            drawn.add(widget.id);
            height += widgetHeight(widget);
            continue;
        }
        if (knob.tab !== tab)
            continue;
        if (knob.kind === 'switch') {
            switches.push(knob.label);
            continue;
        }
        flush();
        height += knob.kind === 'range' ? ROW : choiceHeight(knob);
    }
    flush();
    for (const widget of def.widgets)
        if (widget.tab === tab && !drawn.has(widget.id))
            height += widgetHeight(widget);
    const actions = def.actions.filter((action) => action.tab === tab).map((action) => action.label);
    if (actions.length > 0)
        height += keysHeight(actions, exports.COLUMN_W);
    return height;
}
/** The LOOKS section: RESET, PARTY and the looks on as many lines as they take, then MORPH, then the ghost. */
function looksHeight(def) {
    const lines = evenRows((0, exports.looksKeys)(def), exports.COLUMN_W).length;
    return TITLE + KEYS + (lines - 1) * KEYS_MORE + (def.looks.length > 0 ? KEYS : 0) + KEYS;
}
/** Every section of a background's sheet, in order: `[ THEME ]` when it heads the sheet, its tabs, then LOOKS. */
function sheetSections(def) {
    const theme = def.numbersOnTitle === true ? [{ id: exports.THEME_SECTION, label: 'THEME', height: KEYS }] : [];
    return [...theme, ...def.tabs.map((tab) => ({ id: tab.id, label: tab.label, height: sectionHeight(def, tab.id) })), { id: exports.LOOKS_SECTION, label: 'LOOKS', height: looksHeight(def) }];
}
const columnHeight = (column) => column.reduce((sum, section, index) => sum + section.height + (index > 0 ? SECTION_GAP : 0), 0);
/** How many pairs of sections a sheet reads out of their own order, column by column, top to bottom. */
function outOfOrder(sections, columns) {
    const read = columns.flat().map((section) => sections.indexOf(section));
    let pairs = 0;
    for (let a = 0; a < read.length; a += 1)
        for (let b = a + 1; b < read.length; b += 1)
            if (read[a] > read[b])
                pairs += 1;
    return pairs;
}
/** How much taller than the shortest a sheet may be to read in its own order (LOOKS last, below the rest). */
const ORDER_ALLOWANCE = 16;
/**
 * The sections shared out between `count` columns, each column keeping the sections in their own order: whichever way makes
 * the tallest column shortest (every way is tried: see `sheetLayout`), unless a way that reads more nearly in order is
 * within `ORDER_ALLOWANCE` of it. Each column starts later in the list than the one before it, so the sheet reads left to right.
 */
function shareColumns(sections, count) {
    const ways = [];
    // (The first section always starts the first column, so only every `count`th way can be one.)
    for (let way = 0; way < count ** sections.length; way += count) {
        const columns = Array.from({ length: count }, () => []);
        let rest = way;
        for (const section of sections) {
            columns[rest % count].push(section);
            rest = Math.floor(rest / count);
        }
        if (columns.some((column) => column.length === 0))
            continue;
        if (columns.some((column, index) => index > 0 && sections.indexOf(column[0]) < sections.indexOf(columns[index - 1][0])))
            continue;
        ways.push({ columns, tallest: Math.max(...columns.map(columnHeight)) });
    }
    if (ways.length === 0)
        return [Array.from(sections)];
    const shortest = Math.min(...ways.map((way) => way.tallest));
    const near = ways.filter((way) => way.tallest <= shortest + ORDER_ALLOWANCE).map((way) => ({ ...way, disorder: outOfOrder(sections, way.columns) }));
    near.sort((a, b) => a.disorder - b.disorder || a.tallest - b.tallest);
    return near[0].columns;
}
/** Each background's sheet, once worked out. */
const SHEETS = new WeakMap();
/**
 * The sheet for a background: its columns, and the size its window opens at. Three columns (two when it has only two
 * sections): the window's title line holds `[ THEME ]`, the theme's name and the meters beside `[ 50% ]`, and only a
 * three-column window's title has room for them with a long theme name (R1201-10; FLUID, STARFIELD and MYSTIFY were two
 * columns, 696 wide, until then). Shorter too: every background then fits a guest's 1366 x 768 whole.
 *
 * Worked out once for each background and kept: the window asks twice each time it draws, and OMEGA's nine sections are
 * thousands of ways to share out, which held the page up for a moment on arriving anywhere in it (2026-12-11).
 */
function sheetLayout(def) {
    const known = SHEETS.get(def);
    if (known !== undefined)
        return known;
    const sections = sheetSections(def);
    const columns = shareColumns(sections, Math.min(3, sections.length));
    const tallest = Math.max(...columns.map(columnHeight));
    const layout = {
        columns,
        size: { w: columns.length * exports.COLUMN_W + (columns.length - 1) * exports.COLUMN_GAP + 24, h: CHROME + tallest },
    };
    SHEETS.set(def, layout);
    return layout;
}
