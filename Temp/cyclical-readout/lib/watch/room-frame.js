"use strict";
/**
 * The frame both room windows are drawn in (SPEC-rooms-your-room.md, part 1; Luke, 2026-11-16: "in the pre room
 * version of the room i need it so the ui is congruent with the streaming version"): a live room (`WatchRoom.tsx`) and
 * your own room before GO LIVE (`OwnRoomWindow.tsx`).
 *
 * One set of class lists, read by both, so the two cannot drift apart: the picture with its bar of keys under it on
 * the left and the side column on the right; on a phone the picture, then the column. What each window puts in the
 * frame is its own business (a live room's chat, your room's JUST YOU HERE); where things sit is decided here.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.NO_FRAME_FULLSCREEN = exports.ROOM_PICTURE_KEYS = exports.ROOM_TOP_KEY_ASLEEP = exports.ROOM_TOP_KEYS_ASLEEP = exports.ROOM_BAR_ASLEEP = exports.ROOM_BAR_OVER = exports.ROOM_BAR_AWAKE_MS = exports.ROOM_CORNER_KEYS_AWAKE_MS = exports.ROOM_QUALITY_MARK = exports.ROOM_PIP_MARK = exports.ROOM_LEAVE_FULL_MARK = exports.ROOM_FULL_MARK = exports.ROOM_COG = exports.ROOM_TITLE_KEY_PRESSED = exports.ROOM_TITLE_KEY = exports.ROOM_SIDE_BODY = exports.ROOM_SIDE = exports.ROOM_BAR_PLACE = exports.ROOM_BAR = exports.ROOM_PICTURE_FIT = exports.ROOM_PICTURE_BOX = exports.ROOM_SCREEN = exports.ROOM_STAGE = exports.ROOM_COLUMNS = exports.ROOM_ROOT = void 0;
exports.roomSide = roomSide;
/** The whole room, inside its window. */
exports.ROOM_ROOT = 'flex flex-col gap-2 sm:h-full sm:min-h-0';
/** The stage and the side column, side by side from `sm` up. */
exports.ROOM_COLUMNS = 'flex flex-col gap-2 sm:min-h-0 sm:flex-1 sm:flex-row sm:gap-3';
/** The left column: the screen, and any line said under it. */
exports.ROOM_STAGE = 'flex min-w-0 flex-col gap-1 sm:min-h-0 sm:flex-1';
/** The picture with its bar under it, on the black plate: the two go fullscreen together. */
exports.ROOM_SCREEN = 'flex flex-col bg-ink-plate sm:min-h-0 sm:flex-1';
/** The picture's box, in the screen (a live room adds where it stands: in the room, or floating). */
exports.ROOM_PICTURE_BOX = 'flex min-h-0 flex-1 items-center justify-center';
/** On a desktop the picture takes the column's height; on a phone its own shape. */
exports.ROOM_PICTURE_FIT = 'aspect-video w-full sm:aspect-auto sm:h-full';
/** The bar of keys under the picture. `relative`: on a phone the SUBS list opens as a sheet across the bar, just above it. */
exports.ROOM_BAR = 'relative flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 bg-ink-plate px-2 py-1 text-label text-sun max-sm:gap-x-1';
/** Where it is and the time, on the bar: a row of its own on a phone, so the keys fit on the one under it. */
exports.ROOM_BAR_PLACE = 'flex min-w-12 flex-1 items-center gap-2 max-sm:order-first max-sm:basis-full';
/** The right column: the QUEUE line with the cog, then whoever is here. `relative`: the edge to drag it by sits on its left. */
exports.ROOM_SIDE = 'flex flex-col gap-1 sm:relative sm:min-h-0 sm:w-80 sm:shrink-0 lg:w-96';
/** The same, at the width the reader dragged it to (`room-side-width.ts`), given as `--room-side-w`. */
const ROOM_SIDE_SIZED = 'flex flex-col gap-1 sm:relative sm:min-h-0 sm:w-(--room-side-w) sm:shrink-0';
/** The right column's classes and style: the frame's own width, or the one the reader dragged it to (Luke, 2026-11-16). */
function roomSide(width) {
    return width === null ? { className: exports.ROOM_SIDE, style: undefined } : { className: ROOM_SIDE_SIZED, style: { '--room-side-w': `${width}px` } };
}
/** What fills the rest of the side column: a live room's chat, your room's JUST YOU HERE. */
exports.ROOM_SIDE_BODY = 'flex flex-col gap-1 sm:min-h-0 sm:flex-1';
/**
 * The room's own keys on its window's title line (R1206-04): VIS, CANVAS, REMOTE, DEVICES and CHAT, drawn as the line's other
 * keys are (`[ FIT ]`), in the title line's own ink, not the black-plate look they have in the picture's corner.
 */
exports.ROOM_TITLE_KEY = 'cursor-pointer key px-1 py-0.75 text-label font-bold leading-none';
/** The same, switched on (VIS showing, the canvas or a remote screen up): filled with the ink, its words in the paper. */
exports.ROOM_TITLE_KEY_PRESSED = 'cursor-pointer key key-fill key-on [--key-fill:var(--color-ink)] px-1 py-0.75 text-label font-bold leading-none text-paper';
/** The settings key's mark: the cog, asked for as a symbol rather than a coloured emoji. */
exports.ROOM_COG = '⚙︎';
/*
 * The picture's keys as the marks most video players use (Luke, 2026-11-17: "convert the fullscreen and back button into
 * symbols like used in most video players", "pip should also by symbolised as well as the quality button"). The site's face
 * is IBM Plex Mono's Latin subset, so each of these comes from the reader's own symbol font (Segoe UI Symbol on Windows,
 * Apple Symbols on a Mac, Noto on Android): only marks every system has, none with a coloured emoji form. Each key keeps
 * its words in its accessible name and tooltip.
 */
/** FULL: arrows out to the corners. */
exports.ROOM_FULL_MARK = '⤢';
/** Leaving fullscreen: arrows in from the corners. */
exports.ROOM_LEAVE_FULL_MARK = '⤡';
/** Picture in picture: a small box over a larger one. */
exports.ROOM_PIP_MARK = '⧉';
/** QUALITY: the letters every player's quality key wears; a gear would read as the room's cog. */
exports.ROOM_QUALITY_MARK = 'HD';
/**
 * The visualiser and canvas keys are words again, not marks (Luke, 2026-11-17: "for the canvas and visualiser can we revert
 * their buttons to how they were before the symbol change"): `[ VIS ]`, and `[ CANVAS ]` / `[ PICTURE ]`, in their own files
 * as their art slots' fallbacks. Their quiet corner plate and 5-minute hide stay.
 */
/**
 * How long the visualiser and canvas keys stay in the picture's corner after the pointer was last over the picture (Luke,
 * 2026-11-17: "dissapear after not hovering on the player for 5 minutes"). The one number to change.
 */
exports.ROOM_CORNER_KEYS_AWAKE_MS = 5 * 60 * 1000;
/**
 * Fullscreen, how long the bar of keys stays over the foot of the picture after the pointer last moved (Luke, 2026-11-19:
 * "make it so that the media buttons at the bottom dissapear after a few seconds of no mouse movement or as soon as the
 * mouse is moved off the video"). Only in fullscreen: in the room the bar sits under the picture and always shows.
 */
exports.ROOM_BAR_AWAKE_MS = 3 * 1000;
/**
 * Fullscreen, the bar lies over the foot of the picture (so the picture has the whole screen) instead of under it; asleep,
 * it is clear and its keys take no press, but the strip itself still feels the pointer, so moving over the foot of the
 * screen wakes it even over another site's player, whose frame keeps the pointer's moves to itself.
 */
// Through `:fullscreen` (as RoomFloatChrome hides its strip), so it outranks ROOM_BAR's own `relative` instead of racing it.
exports.ROOM_BAR_OVER = '[:fullscreen_&]:absolute [:fullscreen_&]:inset-x-0 [:fullscreen_&]:bottom-0 [:fullscreen_&]:z-30';
exports.ROOM_BAR_ASLEEP = 'opacity-0 *:pointer-events-none';
/**
 * The keys along the TOP of a fullscreen room, gone with the pointer at rest (Luke, 2026-12-23), by the same clock as the bar
 * (`ROOM_BAR_AWAKE_MS`). For a strip of keys, read off the fullscreen box's `data-room-top-awake`: clear, its keys taking no
 * press, the strip itself still feeling the pointer, so moving onto it wakes it over another site's player as the bar's does.
 */
exports.ROOM_TOP_KEYS_ASLEEP = '[[data-room-top-awake=asleep]_&]:opacity-0! [[data-room-top-awake=asleep]_&_*]:pointer-events-none';
/** The same for a key that stands alone (`[ BKG ]`): it takes no press itself. */
exports.ROOM_TOP_KEY_ASLEEP = `${exports.ROOM_TOP_KEYS_ASLEEP} [[data-room-top-awake=asleep]_&]:pointer-events-none`;
/**
 * `[ KEYS IN THE PICTURE ]` (ROOMBARS, Luke 2026-11-21): the room bar's look, lying along the foot of the picture. ROOM_BAR's own
 * `relative` is left out, as it would outrank `absolute` here.
 */
exports.ROOM_PICTURE_KEYS = 'absolute inset-x-0 bottom-0 z-30 flex flex-wrap items-center gap-x-2 gap-y-1 bg-ink-plate px-2 py-1 text-label text-sun max-sm:gap-x-1';
/**
 * No frame round whatever is fullscreen: a room look's lines ran round the whole screen (Luke, 2026-11-19: "the green outline
 * of the entire screen its a bit jarring" - JUNGLE's Emerald). `.frame` draws its outline as a 2px border holding four
 * background stripes, so both go. `[&:fullscreen]`, the element itself: this Tailwind has no `fullscreen:` variant (a
 * `fullscreen:` class compiles to nothing), and `[:fullscreen_&]` only reaches what is inside the fullscreen element.
 */
exports.NO_FRAME_FULLSCREEN = '[&:fullscreen]:border-0 [&:fullscreen]:bg-none';
