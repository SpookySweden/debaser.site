"use strict";
/**
 * THE MARKS (SPEC-dock.md, step 2; Luke, 2026-12-02, to "The bend": "Pixel-block marks, swappable (Recommended)", and to
 * "Row buttons get pixel marks too": "Yes, the row too (Recommended)"; `.claude/rules/art.md`, "The window keys' and the
 * dock's pixel-block marks").
 *
 * Code builds the marks of the window keys (close, fold, fill, back to size, detach, fullscreen and back) and of the dock's buttons from plain
 * blocks on a small pixel grid. Each grid below is the whole drawing: `#` is a block in the key's ink, `.` is nothing. The
 * builder adds what makes a block look chunky and physical: a 1-pixel glint on the edges that face up and left, and a shadow
 * one block below and right. The inks come from the theme and the strength of glint and shadow from the constitution (CSS, not
 * here). Never a character, never a scene; nothing else on the site is made this way.
 *
 * Each mark is also an art slot (`slots.ts`, `npm run art`): Luke's drawing at `file` replaces it the moment it exists.
 *
 * This module imports nothing, so checks can compile it on its own.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.MARK_FILES = exports.DOCK_MARKS = exports.KEY_MARKS = exports.BLOCK_PX = exports.DOCK_GRID = exports.KEY_GRID = void 0;
exports.keyMarkFile = keyMarkFile;
exports.dockMarkFile = dockMarkFile;
exports.buildMark = buildMark;
/** A window key's mark: 7 blocks square, shown 2 pixels a block with its shadow (16 x 16). */
exports.KEY_GRID = 7;
/** A dock button's mark: 11 blocks square, shown 2 pixels a block with its shadow (24 x 24). */
exports.DOCK_GRID = 11;
/** How many screen pixels one block takes. */
exports.BLOCK_PX = 2;
exports.KEY_MARKS = {
    close: ['#.....#', '##...##', '.##.##.', '..###..', '.##.##.', '##...##', '#.....#'],
    fold: ['#######', '#######'],
    fill: ['#######', '#######', '#.....#', '#.....#', '#.....#', '#.....#', '#######'],
    restore: ['..#####', '..#####', '..#...#', '#####.#', '#####.#', '#...###', '#####..'],
    detach: ['###....', '#......', '#.#....', '...#...', '....#.#', '......#', '....###'],
    // The whole site fullscreen, and back: four corners pushed out, four corners pulled in (the OS window's key, 2026-12-17).
    screen: ['##...##', '#.....#', '.......', '.......', '.......', '#.....#', '##...##'],
    unscreen: ['..#.#..', '..#.#..', '###.###', '.......', '###.###', '..#.#..', '..#.#..'],
};
exports.DOCK_MARKS = {
    // A globe with its meridians (R1201-33: "window being a globe icon").
    os: ['...#####...', '..#..#..#..', '.#..#.#..#.', '###########', '#..#...#..#', '#..#...#..#', '#..#...#..#', '###########', '.#..#.#..#.', '..#..#..#..', '...#####...'],
    // A TV set: aerials, case, screen, knob (R1201-33: "room being a tv icon").
    room: ['.#.....#...', '..#...#....', '...#.#.....', '##########.', '#........##', '#.######.##', '#.######.#.', '#.######.##', '#........#.', '##########.', '.#......#..'],
    // Two beamed notes.
    player: ['...#######', '...#######', '...#.....#', '...#.....#', '...#.....#', '...#.....#', '.###...###', '####..####', '####..####', '.##....##.'],
    // A strip of film with a play mark in it.
    media: ['###########', '#.#.#.#.#.#', '###########', '#...#.....#', '#...###...#', '#...#####.#', '#...###...#', '#...#.....#', '###########', '#.#.#.#.#.#', '###########'],
    // A speech bubble with lines of writing.
    forum: ['###########', '#.........#', '#.#######.#', '#.........#', '#.#####...#', '#.........#', '###########', '..##.......', '..#........'],
    // A card: a picture box and lines.
    account: ['###########', '#.........#', '#.###.###.#', '#.#.#.....#', '#.###.##..#', '#.........#', '#.#######.#', '#.........#', '###########'],
    // Four boxes in a grid.
    modules: ['####.####', '#..#.#..#', '#..#.#..#', '####.####', '.........', '####.####', '#..#.#..#', '#..#.#..#', '####.####'],
    // An envelope.
    comms: ['###########', '##.......##', '#.#.....#.#', '#..#...#..#', '#...#.#...#', '#....#....#', '#.........#', '###########'],
    // A list of names: a dot and a line each.
    users: ['##.#######', '##.#######', '..........', '##.#######', '##.#######', '..........', '##.#######', '##.#######'],
    // A pad: its cross and two buttons.
    arcade: ['..#........', '..#........', '#####...#..', '..#.....#..', '..#...#...#', '........#..', '........#..'],
    // A folder.
    files: ['####.......', '#..#######.', '#.........#', '###########', '#.........#', '#.........#', '#.........#', '###########'],
    // Two crossed swords.
    leaguebot: ['#.......#', '.#.....#.', '..#...#..', '...#.#...', '....#....', '...#.#...', '.###.###.', '.#.....#.', '#.......#'],
    // Two playing cards fanned, outlines only (CARDBOT, SPEC-cardbot.md; inside the 2026-12-02 dock-marks exception).
    cardbot: ['..######.', '..#....#.', '######.#.', '#....#.#.', '#....#.#.', '#....#.#.', '#....###.', '#....#...', '######...'],
    // A magnifying glass.
    search: ['.####....', '#....#...', '#....#...', '#....#...', '#....#...', '.####....', '.....##..', '......##.', '.......##'],
    // A record: rings round its middle.
    music: ['...#####...', '.##.....##.', '.#..###..#.', '#..#...#..#', '#.#..#..#.#', '#.#.###.#.#', '#.#..#..#.#', '#..#...#..#', '.#..###..#.', '.##.....##.', '...#####...'],
    // Lines of what plays next, the first marked.
    queue: ['#.#######', '##.......', '#.#######', '.........', '..#######', '.........', '..#######'],
    // A clock face.
    history: ['..#####..', '.#.....#.', '#...#...#', '#...#...#', '#...###.#', '#.......#', '#.......#', '.#.....#.', '..#####..'],
    // A tray with letters in it.
    desk: ['..#####..', '..#...#..', '..#####..', '#.......#', '#.......#', '###...###', '#.#####.#', '#.......#', '#########'],
};
/** Where each mark's hand-drawn file goes: the slot Luke fills (`slots.ts`). OS and ROOM keep their R1201-33 files. */
function keyMarkFile(id) {
    return `/assets/marks/key-${id}.png`;
}
function dockMarkFile(id) {
    if (id === 'os')
        return '/assets/icons/globe.png';
    if (id === 'room')
        return '/assets/icons/tv.png';
    return `/assets/marks/dock-${id}.png`;
}
/** Every file the marks ask for, for the build's list of drawings to look for (next.config.ts). */
exports.MARK_FILES = [
    ...Object.keys(exports.KEY_MARKS).map(keyMarkFile),
    ...Object.keys(exports.DOCK_MARKS).filter((id) => id !== 'os' && id !== 'room').map(dockMarkFile),
];
const built = new Map();
/**
 * Builds a mark from its grid, centred in a square of `grid` blocks (a mark drawn smaller than its square is centred, so
 * every mark of a family sits on the same middle). Each grid is built once and kept.
 */
function buildMark(rows, grid) {
    const kept = built.get(rows);
    if (kept !== undefined && kept.size === grid + 1)
        return kept;
    const mark = buildFresh(rows, grid);
    built.set(rows, mark);
    return mark;
}
function buildFresh(rows, grid) {
    const height = rows.length;
    const width = Math.max(...rows.map((row) => row.length));
    if (height > grid || width > grid)
        throw new Error(`a mark is ${width}x${height}, bigger than its ${grid}x${grid} grid`);
    const left = Math.floor((grid - width) / 2);
    const top = Math.floor((grid - height) / 2);
    const filled = new Set();
    const ink = [];
    rows.forEach((row, y) => {
        for (let x = 0; x < row.length; x += 1) {
            if (row[x] !== '#')
                continue;
            ink.push([left + x, top + y]);
            filled.add(`${left + x},${top + y}`);
        }
    });
    const has = (x, y) => filled.has(`${x},${y}`);
    const glintTop = ink.filter(([x, y]) => !has(x, y - 1));
    const glintLeft = ink.filter(([x, y]) => !has(x - 1, y));
    const shade = ink.map(([x, y]) => [x + 1, y + 1]).filter(([x, y]) => !has(x, y));
    return { size: grid + 1, ink, glintTop, glintLeft, shade };
}
