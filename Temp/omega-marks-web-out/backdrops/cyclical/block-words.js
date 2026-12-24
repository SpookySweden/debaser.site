"use strict";
/**
 * CYCLICAL OMEGA's block (`block.ts`) and the page: the words between them. The switch is the end of an address (`?block=1`), read
 * by `../../../components/backdrops/OmegaBlock.tsx`; off, nothing here is used.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.blockAsked = exports.CUTS = exports.BLOCK_FADES = exports.BLOCK = void 0;
exports.blockLines = blockLines;
/** What the page asks of the block. The ones held down go on until their `stop`. */
exports.BLOCK = {
    on: 'block-on',
    off: 'block-off',
    turn: 'block-turn',
    turnBack: 'block-turn-back',
    turnStop: 'block-turn-stop',
    more: 'block-more',
    less: 'block-less',
    moreStop: 'block-more-stop',
    map: 'block-map',
    still: 'block-still',
    rings: 'block-rings',
    look: 'block-look',
};
/** With motion off, these fade from one still picture to the next. */
exports.BLOCK_FADES = new Set([exports.BLOCK.turn, exports.BLOCK.turnBack, exports.BLOCK.more, exports.BLOCK.less, exports.BLOCK.map, exports.BLOCK.rings]);
/** How many cuts the whole depth is. */
exports.CUTS = 12;
/** Whether an address asks for the block. */
const blockAsked = (search) => new URLSearchParams(search).get('block') === '1';
exports.blockAsked = blockAsked;
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
/** The large words: how far it is turned, how much is let in. */
function blockLines(says) {
    if (says === null)
        return ['ONE MOMENT', ''];
    if (says.view === 'panes')
        return ['SET PARALLEL TO OFF FIRST', ''];
    if (says.made === 'failed')
        return ['THIS BROWSER COULD NOT MAKE IT', 'RELOAD THE PAGE TO TRY AGAIN'];
    if (says.view === 'away')
        return ['PRESS W', 'FOR THE WHOLE UNIVERSE'];
    if (!says.can && says.view === 'map')
        return ['YOUR MAP', says.wait > 0 ? `TURNS AGAIN IN ${clock(says.wait)}` : 'IT CAN NOT TURN JUST NOW'];
    if (says.made === 'making')
        return ['MAKING THE UNIVERSE', 'A FEW SECONDS'];
    if (says.view === 'map')
        return ['YOUR MAP', 'NOT TURNED'];
    const turned = says.angle === 0 ? 'NOT TURNED' : `TURNED ${Math.abs(says.angle)}°${says.angle < 0 ? ' BACK' : ''}`;
    // (Whole cuts: the last only once all are in.)
    const cuts = Math.min(exports.CUTS - 1, Math.round(says.cuts));
    return [turned, says.cuts >= exports.CUTS ? `ALL ${exports.CUTS} CUTS LET IN` : `${cuts} CUT${cuts === 1 ? '' : 'S'} OF ${exports.CUTS} LET IN`];
}
