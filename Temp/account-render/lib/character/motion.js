"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.facingYaw = exports.MOTION_FPS = exports.SIDE_YAW = exports.DANCES = exports.MOTION_IDS = exports.EXTRA_MOTION_IDS = exports.MOTION_FALLBACK = exports.CORE_MOTION_IDS = void 0;
exports.motionsFor = motionsFor;
exports.posedFigure = posedFigure;
exports.lowestPoint = lowestPoint;
exports.posedPlacements = posedPlacements;
exports.frameYaw = frameYaw;
exports.motionTicks = motionTicks;
/**
 * Code-made motion for a character (SPEC-profile-characters.md, Luke 2026-11-13).
 *
 * **Motion isn't artwork (Luke's ruling, core.md's Asset Rules).** The shapes are what a person builds by hand on the
 * workbench; this file only turns their joints over time. It never adds a shape, changes one's size or colour, or draws
 * anything. Every motion is a short list of keyframes of joint turns, in degrees, written here as numbers so they can be
 * tuned by eye. Frames are stepped (the site's no-easing rule), so a keyframe *is* a frame: nothing is blended between
 * two. `hold` repeats a frame for that many ticks without drawing it twice.
 *
 * **How a turn moves a figure.** A turn on a joint swings that joint's own shapes and everything below it round the
 * joint's point (forward kinematics, from the root out). So a turn on the hips tips the whole figure from the hips, on
 * the body tips the body and head, on the head nods only the head. A joint the motion doesn't name follows its parent,
 * which is how shapes added beyond a preset (on their own nodes) still go along. The root can also be lifted (`root`),
 * and the whole figure faces a way (`yaw`): three-quarters to the right for walking, square to the front for dancing.
 * Left-facing frames are the right-facing ones mirrored when shown, never drawn here.
 *
 * **Sag still applies.** Each frame is turned into a plain posed figure (`posedFigure`) and sag is worked out on it
 * afresh (`sagOf`), so whatever hangs off a swinging part swings and droops as it would on the bench.
 *
 * **A keyframe format that a hand-keyed tool could write later** (the spec keeps that door open): joint ids to turns,
 * a lift, a facing and a hold. Nothing here assumes the frames were typed by hand or by code.
 *
 * Pure: no React, no three. Checked in Node by `Temp/check-profile-character.cjs`.
 */
const figure_1 = require("./figure");
const sag_1 = require("./sag");
const skeleton_1 = require("./skeleton");
const turns_1 = require("./turns");
/** The first set (2026-11-13): every strip ever baked holds these. */
exports.CORE_MOTION_IDS = ['stand', 'idle', 'walk', 'dance1', 'dance2', 'dance3', 'wave', 'hop', 'turn', 'sit', 'sleep'];
/**
 * The companion's wider life (Luke, 2026-11-14: "more animations for it for all of its use cases"): stretching, two more
 * dances, running, cheering, slumping, being picked up and landing, a deep curled-up sleep, watching, reading and turning
 * a page, typing along, and climbing. A strip baked before these has none of them: it plays the motion beside each name
 * instead (`sheet.ts` fills them in on reading), until its owner's browser bakes it again (`rebake.ts`).
 */
exports.MOTION_FALLBACK = {
    stretch: 'idle',
    dance4: 'dance2',
    dance5: 'dance3',
    run: 'walk',
    cheer: 'hop',
    slump: 'sit',
    dangle: 'idle',
    land: 'hop',
    curl: 'sleep',
    watch: 'sit',
    read: 'sit',
    flick: 'sit',
    type: 'idle',
    climb: 'walk',
    // (Luke, 2026-11-14: "the character plays a cute animation when grabbing it", and, asked which grab, "Both".)
    lifted: 'hop',
    catch: 'hop',
    // (Luke, 2026-11-14: "throwing the companion around ... splat against the edge of the screen".) Thrown through the air,
    // flat against the glass, and seeing stars after.
    flung: 'idle',
    splat: 'stand',
    dizzy: 'idle',
    // (Luke, 2026-11-28: "the character will also crawl down and sit to watch the tv", SPEC-player-tv.md.)
    crawl: 'walk',
};
exports.EXTRA_MOTION_IDS = Object.keys(exports.MOTION_FALLBACK);
exports.MOTION_IDS = [...exports.CORE_MOTION_IDS, ...exports.EXTRA_MOTION_IDS];
/** The dances a PARTY character, or a companion hearing music, picks between. */
exports.DANCES = ['dance1', 'dance2', 'dance3', 'dance4', 'dance5'];
/** Three-quarters round: enough to read as walking sideways and still show the figure's front. */
exports.SIDE_YAW = 50;
/** Every frame is stepped at this rate. 10 a second sits in the spec's 8-12. */
exports.MOTION_FPS = 10;
const facingYaw = (facing) => (facing === 'side' ? exports.SIDE_YAW : 0);
exports.facingYaw = facingYaw;
// ---------------------------------------------------------------------------------------------------------------------
// The motions. BASE's are the shared set; each other preset replaces the ones it moves differently. GOBLIN, ROBOT and
// BASE have three joints (hips, body, head) and their legs hang off the hips as one piece, so they waddle rather than
// step (Luke: "Waddle is fine"). GUY's arms swing and wave.
// ---------------------------------------------------------------------------------------------------------------------
const BASE = {
    // The figure as built, square to the front: what the workbench's FRONT view shows. The bake's proof compares this one.
    stand: { facing: 'front', loop: true, frames: [{}] },
    // Stands, breathes, looks round now and then.
    idle: {
        facing: 'side',
        loop: true,
        frames: [
            { hold: 8 },
            { joints: { body: { x: 2 } }, root: { y: 0.01 }, hold: 6 },
            { hold: 8 },
            { joints: { body: { x: 2 } }, root: { y: 0.01 }, hold: 6 },
            { joints: { head: { y: 25 } }, hold: 10 },
            { hold: 4 },
        ],
    },
    // A waddle: rocking from side to side on the hips, bobbing, leaning into it.
    walk: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { hips: { z: 7 }, body: { x: 6, z: -4 } }, root: { y: 0 } },
            { joints: { hips: { z: 4 }, body: { x: 6, z: -2 } }, root: { y: 0.04 } },
            { joints: { hips: { z: 0 }, body: { x: 6 } }, root: { y: 0.06 } },
            { joints: { hips: { z: -4 }, body: { x: 6, z: 2 } }, root: { y: 0.03 } },
            { joints: { hips: { z: -7 }, body: { x: 6, z: 4 } }, root: { y: 0 } },
            { joints: { hips: { z: -4 }, body: { x: 6, z: 2 } }, root: { y: 0.04 } },
            { joints: { hips: { z: 0 }, body: { x: 6 } }, root: { y: 0.06 } },
            { joints: { hips: { z: 4 }, body: { x: 6, z: -2 } }, root: { y: 0.03 } },
        ],
    },
    // Bounce: side to side on the beat.
    dance1: {
        facing: 'front',
        loop: true,
        frames: [
            { joints: { hips: { z: 8 }, body: { z: -12 }, head: { z: 10 } }, root: { y: 0 }, hold: 2 },
            { joints: { hips: { z: 0 }, body: { z: 0 }, head: { z: 0 } }, root: { y: 0.1 } },
            { joints: { hips: { z: -8 }, body: { z: 12 }, head: { z: -10 } }, root: { y: 0 }, hold: 2 },
            { joints: { hips: { z: 0 }, body: { z: 0 }, head: { z: 0 } }, root: { y: 0.1 } },
        ],
    },
    // Twist: hips one way, shoulders the other.
    dance2: {
        facing: 'front',
        loop: true,
        frames: [
            { joints: { hips: { y: 25 }, body: { y: -35 }, head: { y: 20 } }, hold: 2 },
            { joints: { hips: { y: 0 }, body: { y: 0 }, head: { y: 0 } }, root: { y: 0.05 } },
            { joints: { hips: { y: -25 }, body: { y: 35 }, head: { y: -20 } }, hold: 2 },
            { joints: { hips: { y: 0 }, body: { y: 0 }, head: { y: 0 } }, root: { y: 0.05 } },
        ],
    },
    // Nod along: the body dips forward and the head goes with it.
    dance3: {
        facing: 'front',
        loop: true,
        frames: [
            { joints: { body: { x: 0 }, head: { x: -10 } }, root: { y: 0.03 } },
            { joints: { body: { x: 18 }, head: { x: 22 } }, root: { y: 0 }, hold: 2 },
            { joints: { body: { x: 0 }, head: { x: -10 } }, root: { y: 0.03 } },
            { joints: { body: { x: 18 }, head: { x: 22 }, hips: { z: 6 } }, root: { y: 0 }, hold: 2 },
        ],
    },
    // No arms to wave with: a hello wobble, tipping side to side with the head cocked.
    wave: {
        facing: 'front',
        loop: false,
        frames: [
            { joints: { body: { z: 10 }, head: { z: 14 } }, hold: 2 },
            { joints: { body: { z: -10 }, head: { z: -14 } }, hold: 2 },
            { joints: { body: { z: 10 }, head: { z: 14 } }, hold: 2 },
            { joints: { body: { z: -10 }, head: { z: -14 } }, hold: 2 },
            { joints: { head: { z: 10 } }, hold: 4 },
        ],
    },
    // Crouch, up, down, land.
    hop: {
        facing: 'side',
        loop: false,
        frames: [
            { joints: { body: { x: 14 }, head: { x: -8 } }, root: { y: -0.05 }, hold: 2 },
            { joints: { body: { x: -4 } }, root: { y: 0.2 } },
            { joints: { body: { x: -6 } }, root: { y: 0.34 } },
            { joints: { body: { x: -4 } }, root: { y: 0.3 } },
            { joints: { body: { x: 2 } }, root: { y: 0.12 } },
            { joints: { body: { x: 12 } }, root: { y: -0.04 }, hold: 2 },
            { hold: 2 },
        ],
    },
    // Turns round to face whoever clicked, and looks at them.
    turn: {
        facing: 'side',
        loop: false,
        frames: [
            { yaw: 34 },
            { yaw: 17 },
            { yaw: 0, hold: 2 },
            { yaw: 0, joints: { head: { z: 12 } }, hold: 8 },
            { yaw: 0, hold: 2 },
        ],
    },
    // Down on the floor: the legs (hung off the hips) swing forward and the body stays upright. For the companion.
    sit: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { hips: { x: -70 }, body: { x: 70 } }, root: { y: -0.36 }, hold: 20 },
            { joints: { hips: { x: -70 }, body: { x: 72 }, head: { y: 20 } }, root: { y: -0.36 }, hold: 12 },
        ],
    },
    // Sitting, slumped, breathing slowly. For the companion.
    sleep: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { hips: { x: -70 }, body: { x: 95 }, head: { x: 25 } }, root: { y: -0.36 }, hold: 12 },
            { joints: { hips: { x: -70 }, body: { x: 98 }, head: { x: 28 } }, root: { y: -0.37 }, hold: 12 },
        ],
    },
    // Waking up, or bored: leans back with its head thrown back, tips to each side, settles.
    stretch: {
        facing: 'front',
        loop: false,
        frames: [
            { joints: { body: { x: -6 } }, root: { y: 0.02 }, hold: 2 },
            { joints: { body: { x: -12 }, head: { x: -18 } }, root: { y: 0.05 }, hold: 5 },
            { joints: { body: { x: -12, z: 9 }, head: { x: -18, z: 6 } }, root: { y: 0.05 }, hold: 3 },
            { joints: { body: { x: -12, z: -9 }, head: { x: -18, z: -6 } }, root: { y: 0.05 }, hold: 3 },
            { joints: { body: { x: 4 } }, hold: 2 },
        ],
    },
    // Spin: right round on the spot, an eighth of a turn a frame, bobbing.
    dance4: {
        facing: 'front',
        loop: true,
        frames: [0, 1, 2, 3, 4, 5, 6, 7].map((index) => ({
            yaw: index * 45,
            joints: { hips: { z: index % 2 === 0 ? 5 : -5 }, head: { z: index % 2 === 0 ? -6 : 6 } },
            root: { y: index % 2 === 0 ? 0 : 0.06 },
        })),
    },
    // Headbang: the body throws the head down and back.
    dance5: {
        facing: 'front',
        loop: true,
        frames: [
            { joints: { body: { x: 22 }, head: { x: 30 } }, root: { y: 0 } },
            { joints: { body: { x: 8 }, head: { x: 5 } }, root: { y: 0.03 } },
            { joints: { body: { x: -6 }, head: { x: -14 } }, root: { y: 0.06 } },
            { joints: { body: { x: 8 }, head: { x: 5 } }, root: { y: 0.03 } },
        ],
    },
    // A run: the waddle leaning hard into it, twice as quick, with a bigger bounce. For chasing the pointer.
    run: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { hips: { z: 9 }, body: { x: 16, z: -5 } }, root: { y: 0 } },
            { joints: { hips: { z: 0 }, body: { x: 18 } }, root: { y: 0.09 } },
            { joints: { hips: { z: -9 }, body: { x: 16, z: 5 } }, root: { y: 0 } },
            { joints: { hips: { z: 0 }, body: { x: 18 } }, root: { y: 0.09 } },
        ],
    },
    // Two jumps for joy, head back. A win, a post filed, a book finished.
    cheer: {
        facing: 'front',
        loop: false,
        frames: [
            { joints: { body: { x: 10 } } },
            { joints: { body: { x: -8 }, head: { x: -14 } }, root: { y: 0.26 }, hold: 2 },
            { joints: { body: { x: -4 } }, root: { y: 0.1 } },
            { joints: { body: { x: 8 } } },
            { joints: { body: { x: -8, z: 6 }, head: { x: -14 } }, root: { y: 0.3 }, hold: 2 },
            { joints: { body: { x: -4 } }, root: { y: 0.1 } },
            { joints: { head: { z: 8 } }, hold: 3 },
        ],
    },
    // Droops, shakes its head slowly, picks itself up. A game lost.
    slump: {
        facing: 'side',
        loop: false,
        frames: [
            { joints: { body: { x: 14 }, head: { x: 14 } }, hold: 2 },
            { joints: { body: { x: 26 }, head: { x: 30 } }, hold: 8 },
            { joints: { body: { x: 26 }, head: { x: 30, y: 14 } }, hold: 4 },
            { joints: { body: { x: 26 }, head: { x: 30, y: -14 } }, hold: 4 },
            { joints: { body: { x: 26 }, head: { x: 30 } }, hold: 6 },
            { joints: { body: { x: 10 }, head: { x: 8 } }, hold: 2 },
        ],
    },
    // Picked up by the pointer: it hangs, swinging from the hips.
    dangle: {
        facing: 'front',
        loop: true,
        frames: [
            { joints: { hips: { z: 14 }, body: { z: -8 }, head: { z: -6 } }, hold: 2 },
            { joints: { hips: { z: 0 } } },
            { joints: { hips: { z: -14 }, body: { z: 8 }, head: { z: 6 } }, hold: 2 },
            { joints: { hips: { z: 0 } } },
        ],
    },
    // Dropped: lands bent right over, and straightens.
    land: {
        facing: 'side',
        loop: false,
        frames: [
            { joints: { body: { x: 26 }, head: { x: 12 } }, hold: 2 },
            { joints: { body: { x: 12 }, head: { x: -6 } }, hold: 2 },
            { hold: 2 },
        ],
    },
    // A deep sleep, after a long while alone: folded right over its own legs.
    curl: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { hips: { x: -70 }, body: { x: 122 }, head: { x: 38 } }, root: { y: -0.36 }, hold: 14 },
            { joints: { hips: { x: -70 }, body: { x: 125 }, head: { x: 40 } }, root: { y: -0.37 }, hold: 14 },
        ],
    },
    // Sitting, leaning back a touch, looking up at a screen: a video, a game.
    watch: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { hips: { x: -70 }, body: { x: 62 }, head: { x: -26 } }, root: { y: -0.36 }, hold: 24 },
            { joints: { hips: { x: -70 }, body: { x: 62 }, head: { x: -26, z: 8 } }, root: { y: -0.36 }, hold: 10 },
            { joints: { hips: { x: -70 }, body: { x: 64 }, head: { x: -22 } }, root: { y: -0.36 }, hold: 14 },
        ],
    },
    // Sitting with its head down over a book (the book itself is Luke's to draw: an art slot beside it).
    read: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { hips: { x: -70 }, body: { x: 80 }, head: { x: 30 } }, root: { y: -0.36 }, hold: 20 },
            { joints: { hips: { x: -70 }, body: { x: 80 }, head: { x: 30, y: -10 } }, root: { y: -0.36 }, hold: 10 },
            { joints: { hips: { x: -70 }, body: { x: 82 }, head: { x: 34 } }, root: { y: -0.36 }, hold: 12 },
        ],
    },
    // A page turned: its head flicks across and back.
    flick: {
        facing: 'side',
        loop: false,
        frames: [
            { joints: { hips: { x: -70 }, body: { x: 80 }, head: { x: 30, y: 24 } }, root: { y: -0.36 }, hold: 2 },
            { joints: { hips: { x: -70 }, body: { x: 78 }, head: { x: 16, y: 24 } }, root: { y: -0.36 }, hold: 2 },
            { joints: { hips: { x: -70 }, body: { x: 80 }, head: { x: 30 } }, root: { y: -0.36 }, hold: 2 },
        ],
    },
    // Typing along with you: leaning in, its head bobbing at every key.
    type: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { body: { x: 12 }, head: { x: 6 } } },
            { joints: { body: { x: 12 }, head: { x: 16 } } },
            { joints: { body: { x: 14 }, head: { x: 6 } } },
            { joints: { body: { x: 12 }, head: { x: 16, y: 10 } } },
        ],
    },
    // Picked up by the pointer: a start, its head thrown back, then a wriggle from side to side that settles, before it
    // hangs (`dangle`).
    lifted: {
        facing: 'front',
        loop: false,
        frames: [
            { joints: { body: { x: -10 }, head: { x: -18 } }, root: { y: 0.06 }, hold: 2 },
            { joints: { hips: { z: 18 }, body: { z: -12 }, head: { z: 14 } } },
            { joints: { hips: { z: -18 }, body: { z: 12 }, head: { z: -14 } } },
            { joints: { hips: { z: 12 }, body: { z: -8 }, head: { z: 10 } } },
            { joints: { hips: { z: -12 }, body: { z: 8 }, head: { z: -10 } } },
            { joints: { head: { z: 8 } }, hold: 2 },
        ],
    },
    // Catching something handed to it (a letter dropped on it): looks up, jumps for it, hugs it and wriggles, pleased.
    catch: {
        facing: 'front',
        loop: false,
        frames: [
            { joints: { body: { x: -6 }, head: { x: -16 } }, hold: 2 },
            { joints: { body: { x: -8 }, head: { x: -16 } }, root: { y: 0.24 }, hold: 2 },
            { joints: { body: { x: 8 } }, root: { y: 0.04 } },
            { joints: { body: { x: 10, z: 8 }, head: { z: 12 } }, hold: 2 },
            { joints: { body: { x: 10, z: -8 }, head: { z: -12 } }, hold: 2 },
            { joints: { body: { x: 10, z: 8 }, head: { z: 12 } }, hold: 2 },
            { joints: { head: { z: 10 } }, hold: 3 },
        ],
    },
    // Thrown: through the air head first, its back arched and its head up, its legs trailing and kicking behind it.
    flung: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { hips: { x: 34, z: 6 }, body: { x: -18 }, head: { x: -24 } }, root: { y: 0.1 } },
            { joints: { hips: { x: 40 }, body: { x: -24 }, head: { x: -30, z: 8 } }, root: { y: 0.1 } },
            { joints: { hips: { x: 34, z: -6 }, body: { x: -18 }, head: { x: -24 } }, root: { y: 0.1 } },
            { joints: { hips: { x: 40 }, body: { x: -24 }, head: { x: -30, z: -8 } }, root: { y: 0.1 } },
        ],
    },
    // Splat against the edge of the screen: square on to the glass, crooked, its head knocked back, slipping a little.
    splat: {
        facing: 'front',
        loop: true,
        frames: [
            { joints: { hips: { z: 6 }, body: { x: -8, z: -10 }, head: { x: -14, z: 16 } }, hold: 6 },
            { joints: { hips: { z: 6 }, body: { x: -8, z: -13 }, head: { x: -14, z: 21 } }, hold: 2 },
        ],
    },
    // Seeing stars: it reels, its body going round one way and its head lolling the other, twice; then shakes its head
    // hard, one way and the other, and is itself again.
    dizzy: {
        facing: 'front',
        loop: false,
        frames: [
            ...[0, 1].flatMap(() => [
                { joints: { hips: { z: 6 }, body: { z: 10 }, head: { x: 8, z: -14 } }, hold: 2 },
                { joints: { body: { x: 8 }, head: { x: -12 } }, hold: 2 },
                { joints: { hips: { z: -6 }, body: { z: -10 }, head: { x: 8, z: 14 } }, hold: 2 },
                { joints: { body: { x: -6 }, head: { x: 14 } }, hold: 2 },
            ]),
            { joints: { head: { y: 32 } } },
            { joints: { head: { y: -32 } } },
            { joints: { head: { y: 24 } } },
            { joints: { head: { y: -24 } } },
            { joints: { head: { z: 6 } }, hold: 2 },
        ],
    },
    // Climbing up into a profile's room: its back to you, rocking from one side to the other as it goes.
    climb: {
        facing: 'front',
        loop: true,
        frames: [
            { yaw: 180, joints: { hips: { z: 8 }, body: { z: -4 } } },
            { yaw: 180, root: { y: 0.05 } },
            { yaw: 180, joints: { hips: { z: -8 }, body: { z: 4 } } },
            { yaw: 180, root: { y: 0.05 } },
        ],
    },
    // Crawling down over the player bar to its TV: pitched right forward, head up to see where it is going, rocking from
    // one side to the other.
    crawl: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { hips: { x: 12, z: 9 }, body: { x: 24, z: -6 }, head: { x: -26 } }, root: { y: -0.04 } },
            { joints: { hips: { x: 12 }, body: { x: 30 }, head: { x: -32 } }, root: { y: -0.07 } },
            { joints: { hips: { x: 12, z: -9 }, body: { x: 24, z: 6 }, head: { x: -26 } }, root: { y: -0.04 } },
            { joints: { hips: { x: 12 }, body: { x: 30 }, head: { x: -32 } }, root: { y: -0.07 } },
        ],
    },
};
/** A motion with GUY's arms added, frame by frame: each arm's turn, on top of what the frame already turns. */
function withArms(motion, arms) {
    return {
        ...motion,
        frames: motion.frames.map((frame, index) => {
            const { left, right } = arms(index);
            return {
                ...frame,
                joints: { ...frame.joints, ...(left === undefined ? {} : { 'arm.left': left }), ...(right === undefined ? {} : { 'arm.right': right }) },
            };
        }),
    };
}
/** GUY: the same, with arms. A walk swings them; a wave is a real wave with the right arm. */
const GUY = {
    // Arms up over its head, then down.
    stretch: withArms(BASE.stretch, (index) => {
        const up = [70, 165, 165, 165, 25][index];
        return { left: { z: -up }, right: { z: up } };
    }),
    // Arms out as it spins.
    dance4: withArms(BASE.dance4, (index) => ({ left: { z: index % 2 === 0 ? -80 : -100 }, right: { z: index % 2 === 0 ? 80 : 100 } })),
    // A fist in the air.
    dance5: withArms(BASE.dance5, (index) => ({ right: { z: [120, 150, 165, 150][index] } })),
    run: withArms(BASE.run, (index) => {
        const swing = [40, 0, -40, 0][index];
        return { left: { x: swing }, right: { x: -swing } };
    }),
    // Both arms thrown up on each jump.
    cheer: withArms(BASE.cheer, (index) => {
        const up = [30, 160, 100, 30, 160, 100, 140][index];
        return { left: { z: -up }, right: { z: up } };
    }),
    // Arms hanging straight down from drooped shoulders.
    slump: withArms(BASE.slump, (index) => {
        const hang = [-14, -26, -26, -26, -26, -10][index];
        return { left: { x: hang }, right: { x: hang } };
    }),
    // Held up by its arms.
    dangle: withArms(BASE.dangle, () => ({ left: { z: -155 }, right: { z: 155 } })),
    // Arms out for balance.
    land: withArms(BASE.land, (index) => {
        const out = [70, 40, 0][index];
        return { left: { z: -out }, right: { z: out } };
    }),
    curl: withArms(BASE.curl, () => ({ left: { x: -50 }, right: { x: -50 } })),
    // Propped back on its hands.
    watch: withArms(BASE.watch, () => ({ left: { x: 30 }, right: { x: 30 } })),
    // Arms out in front, as if holding the book.
    read: withArms(BASE.read, () => ({ left: { x: -70 }, right: { x: -70 } })),
    flick: withArms(BASE.flick, (index) => ({ left: { x: -70 }, right: { x: [-95, -110, -70][index] } })),
    type: withArms(BASE.type, (index) => ({ left: { x: index % 2 === 0 ? -70 : -55 }, right: { x: index % 2 === 0 ? -55 : -70 } })),
    // Arms flung out wide in surprise, then up over its head as it is lifted.
    lifted: withArms(BASE.lifted, (index) => {
        const up = [100, 140, 150, 155, 155, 155][index];
        return { left: { z: -up }, right: { z: up } };
    }),
    // Reaching up for it, then both arms folded in front, holding it to its chest.
    catch: withArms(BASE.catch, (index) => {
        if (index === 0)
            return { left: { z: -120 }, right: { z: 120 } };
        if (index === 1)
            return { left: { z: -165 }, right: { z: 165 } };
        return { left: { x: -80 }, right: { x: -80 } };
    }),
    // Arms out ahead of it, flailing.
    flung: withArms(BASE.flung, (index) => ({ left: { x: [-150, -120, -150, -120][index] }, right: { x: [-120, -150, -120, -150][index] } })),
    // Spread out flat on the glass, one arm higher than the other, slipping.
    splat: withArms(BASE.splat, (index) => ({ left: { z: [-100, -94][index] }, right: { z: [118, 110][index] } })),
    // Arms out for balance as it reels, and down by its sides to shake its head.
    dizzy: withArms(BASE.dizzy, (index) => {
        if (index >= 8)
            return { left: { z: -18 }, right: { z: 18 } };
        const out = index % 2 === 0 ? 62 : 44;
        return { left: { z: -out }, right: { z: index % 4 < 2 ? out + 14 : out - 10 } };
    }),
    // Reaching up, one hand then the other.
    climb: withArms(BASE.climb, (index) => ({ left: { z: [-165, -150, -135, -150][index] }, right: { z: [135, 150, 165, 150][index] } })),
    // One hand reaching ahead, then the other.
    crawl: withArms(BASE.crawl, (index) => ({ left: { x: [-100, -75, -50, -75][index] }, right: { x: [-50, -75, -100, -75][index] } })),
    walk: {
        facing: 'side',
        loop: true,
        frames: BASE.walk.frames.map((frame, index) => {
            const swing = [24, 14, 0, -14, -24, -14, 0, 14][index];
            return {
                ...frame,
                joints: { ...frame.joints, 'arm.left': { x: swing }, 'arm.right': { x: -swing } },
            };
        }),
    },
    wave: {
        facing: 'front',
        loop: false,
        frames: [
            { joints: { 'arm.right': { z: 120 } } },
            { joints: { 'arm.right': { z: 150 }, head: { z: 8 } }, hold: 2 },
            { joints: { 'arm.right': { z: 125 }, head: { z: 8 } }, hold: 2 },
            { joints: { 'arm.right': { z: 155 }, head: { z: 8 } }, hold: 2 },
            { joints: { 'arm.right': { z: 125 }, head: { z: 8 } }, hold: 2 },
            { joints: { 'arm.right': { z: 150 }, head: { z: 8 } }, hold: 2 },
            { joints: { 'arm.right': { z: 60 } } },
        ],
    },
    dance1: {
        facing: 'front',
        loop: true,
        frames: BASE.dance1.frames.map((frame, index) => ({
            ...frame,
            joints: {
                ...frame.joints,
                'arm.left': { z: [-40, -110, -40, -110][index] },
                'arm.right': { z: [110, 40, 110, 40][index] },
            },
        })),
    },
    dance3: {
        facing: 'front',
        loop: true,
        frames: BASE.dance3.frames.map((frame, index) => ({
            ...frame,
            joints: {
                ...frame.joints,
                'arm.left': { z: index % 2 === 0 ? -150 : -120 },
                'arm.right': { z: index % 2 === 0 ? 150 : 120 },
            },
        })),
    },
    sit: {
        facing: 'side',
        loop: true,
        frames: BASE.sit.frames.map((frame) => ({ ...frame, joints: { ...frame.joints, 'arm.left': { x: -20 }, 'arm.right': { x: -20 } } })),
    },
};
/** GOBLIN: walks on its belly, so it rocks harder and its big head bobs. */
const GOBLIN = {
    walk: {
        facing: 'side',
        loop: true,
        frames: BASE.walk.frames.map((frame, index) => ({
            ...frame,
            joints: {
                hips: { z: [10, 6, 0, -6, -10, -6, 0, 6][index] },
                body: { x: 4 },
                head: { x: [0, 6, 10, 6, 0, 6, 10, 6][index], z: [-6, -3, 0, 3, 6, 3, 0, -3][index] },
            },
            root: { y: [0, 0.03, 0.05, 0.03, 0, 0.03, 0.05, 0.03][index] },
        })),
    },
    // Its belly is already on the floor: it settles down and its ears droop with its head.
    sit: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { body: { x: 8 } }, root: { y: -0.06 }, hold: 20 },
            { joints: { body: { x: 8 }, head: { y: 20 } }, root: { y: -0.06 }, hold: 12 },
        ],
    },
    sleep: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { body: { x: 20 }, head: { x: 20 } }, root: { y: -0.08 }, hold: 12 },
            { joints: { body: { x: 22 }, head: { x: 22 } }, root: { y: -0.09 }, hold: 12 },
        ],
    },
    // No legs to fold: its seated motions are its own settle, with the head doing the work.
    curl: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { body: { x: 34 }, head: { x: 34, z: 12 } }, root: { y: -0.1 }, hold: 14 },
            { joints: { body: { x: 36 }, head: { x: 36, z: 12 } }, root: { y: -0.11 }, hold: 14 },
        ],
    },
    watch: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { body: { x: -6 }, head: { x: -22 } }, root: { y: -0.06 }, hold: 24 },
            { joints: { body: { x: -6 }, head: { x: -22, z: 8 } }, root: { y: -0.06 }, hold: 10 },
            { joints: { body: { x: -4 }, head: { x: -18 } }, root: { y: -0.06 }, hold: 14 },
        ],
    },
    read: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { body: { x: 12 }, head: { x: 26 } }, root: { y: -0.06 }, hold: 20 },
            { joints: { body: { x: 12 }, head: { x: 26, y: -10 } }, root: { y: -0.06 }, hold: 10 },
            { joints: { body: { x: 14 }, head: { x: 30 } }, root: { y: -0.06 }, hold: 12 },
        ],
    },
    flick: {
        facing: 'side',
        loop: false,
        frames: [
            { joints: { body: { x: 12 }, head: { x: 26, y: 24 } }, root: { y: -0.06 }, hold: 2 },
            { joints: { body: { x: 10 }, head: { x: 12, y: 24 } }, root: { y: -0.06 }, hold: 2 },
            { joints: { body: { x: 12 }, head: { x: 26 } }, root: { y: -0.06 }, hold: 2 },
        ],
    },
};
/** ROBOT: on tracks, so it glides rather than bobs; its binocular head scans. */
const ROBOT = {
    walk: {
        facing: 'side',
        loop: true,
        frames: [0, 1, 2, 3, 4, 5, 6, 7].map((index) => ({
            joints: { body: { x: [3, 4, 3, 2, 3, 4, 3, 2][index] }, head: { y: [-10, -10, -5, 0, 10, 10, 5, 0][index] } },
            root: { y: index % 2 === 0 ? 0 : 0.015 },
        })),
    },
    idle: {
        facing: 'side',
        loop: true,
        frames: [
            { hold: 8 },
            { joints: { head: { y: -30 } }, hold: 8 },
            { hold: 6 },
            { joints: { head: { y: 30 } }, hold: 8 },
            { joints: { head: { x: 15 } }, hold: 6 },
        ],
    },
    sit: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { body: { x: 6 } }, root: { y: -0.08 }, hold: 20 },
            { joints: { body: { x: 6 }, head: { y: 25 } }, root: { y: -0.08 }, hold: 12 },
        ],
    },
    // Powered down: the head drops, the body sinks a touch.
    sleep: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { body: { x: 10 }, head: { x: 35 } }, root: { y: -0.1 }, hold: 16 },
            { joints: { body: { x: 10 }, head: { x: 33 } }, root: { y: -0.1 }, hold: 16 },
        ],
    },
    // Full speed on its tracks: leaning in, shuddering a little.
    run: {
        facing: 'side',
        loop: true,
        frames: [0, 1, 2, 3].map((index) => ({ joints: { body: { x: index % 2 === 0 ? 9 : 11 } }, root: { y: index % 2 === 0 ? 0 : 0.02 } })),
    },
    // Powered right down: the head hangs.
    curl: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { body: { x: 16 }, head: { x: 52 } }, root: { y: -0.1 }, hold: 20 },
            { joints: { body: { x: 16 }, head: { x: 50 } }, root: { y: -0.1 }, hold: 20 },
        ],
    },
    // Binoculars up at the screen.
    watch: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { body: { x: -4 }, head: { x: -28 } }, root: { y: -0.08 }, hold: 24 },
            { joints: { body: { x: -4 }, head: { x: -28, y: 12 } }, root: { y: -0.08 }, hold: 10 },
            { joints: { body: { x: -4 }, head: { x: -24 } }, root: { y: -0.08 }, hold: 14 },
        ],
    },
    // Scanning the page, line by line.
    read: {
        facing: 'side',
        loop: true,
        frames: [
            { joints: { body: { x: 8 }, head: { x: 30, y: 12 } }, root: { y: -0.08 }, hold: 14 },
            { joints: { body: { x: 8 }, head: { x: 30 } }, root: { y: -0.08 }, hold: 14 },
            { joints: { body: { x: 8 }, head: { x: 30, y: -12 } }, root: { y: -0.08 }, hold: 14 },
        ],
    },
    flick: {
        facing: 'side',
        loop: false,
        frames: [
            { joints: { body: { x: 8 }, head: { x: 30, y: 28 } }, root: { y: -0.08 }, hold: 2 },
            { joints: { body: { x: 6 }, head: { x: 14, y: 28 } }, root: { y: -0.08 }, hold: 2 },
            { joints: { body: { x: 8 }, head: { x: 30 } }, root: { y: -0.08 }, hold: 2 },
        ],
    },
};
const BY_PRESET = { base: {}, goblin: GOBLIN, robot: ROBOT, guy: GUY };
/** A preset's motions: its own where it has them, BASE's otherwise. An unknown preset id gets BASE's. */
function motionsFor(presetId) {
    const own = BY_PRESET[presetId] ?? {};
    return Object.fromEntries(exports.MOTION_IDS.map((id) => [id, own[id] ?? BASE[id]]));
}
// ---------------------------------------------------------------------------------------------------------------------
// Posing.
// ---------------------------------------------------------------------------------------------------------------------
const RAD = Math.PI / 180;
const STILL = { rotation: turns_1.IDENTITY, offset: { x: 0, y: 0, z: 0 } };
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
function apply(move, point) {
    return add((0, turns_1.rotateVec)(move.rotation, point), move.offset);
}
/** `outer` after `inner`. */
function compose(outer, inner) {
    return { rotation: (0, turns_1.quatMultiply)(outer.rotation, inner.rotation), offset: add((0, turns_1.rotateVec)(outer.rotation, inner.offset), outer.offset) };
}
/** A turn through `pivot`. */
function turnAbout(pivot, rotation) {
    return { rotation, offset: sub(pivot, (0, turns_1.rotateVec)(rotation, pivot)) };
}
function turnQuat(turn) {
    if (turn === undefined)
        return turns_1.IDENTITY;
    return (0, turns_1.quatFromEuler)({ x: (turn.x ?? 0) * RAD, y: (turn.y ?? 0) * RAD, z: (turn.z ?? 0) * RAD });
}
/**
 * A figure in one keyframe's pose, facing `yaw` degrees, as a plain figure: every joint where the pose puts it, and every
 * shape unpinned at its posed place in the world. Sag is then worked out on that (`posedPlacements`).
 *
 * The figure as built is the rest pose, including whatever the owner posed on the bench, so a motion moves from there.
 * The facing turns round the root's upright line, so the figure turns on the spot.
 */
function posedFigure(figure, frame, yaw) {
    const skeleton = figure.skeleton;
    const rest = (0, skeleton_1.jointFrames)(skeleton);
    const rootId = skeleton.rootId;
    const rootAt = rest[rootId]?.position ?? { x: 0, y: 0, z: 0 };
    const lift = { x: frame.root?.x ?? 0, y: frame.root?.y ?? 0, z: frame.root?.z ?? 0 };
    // Facing first (outermost), then the lift, then each joint's turn from the root out.
    const facing = turnAbout({ x: rootAt.x, y: 0, z: rootAt.z }, (0, turns_1.quatFromEuler)({ x: 0, y: yaw * RAD, z: 0 }));
    const lifted = compose(facing, { rotation: turns_1.IDENTITY, offset: lift });
    const moves = {};
    const joints = {};
    const visit = (id, parentMove, parentAt, seen) => {
        const joint = skeleton.joints[id];
        const at = rest[id]?.position;
        if (joint === undefined || at === undefined || seen.has(id))
            return;
        seen.add(id);
        const posedAt = apply(parentMove, at);
        const move = compose(parentMove, turnAbout(at, turnQuat(frame.joints?.[id])));
        moves[id] = move;
        const position = parentAt === null ? posedAt : sub(posedAt, parentAt);
        joints[id] = { id, parentId: joint.parentId, position, rest: position };
        for (const child of Object.values(skeleton.joints)) {
            if (child.parentId === id)
                visit(child.id, move, posedAt, seen);
        }
    };
    visit(rootId, lifted, null, new Set());
    const shapes = figure.shapes.map((shape) => {
        const built = (0, figure_1.placementOf)(figure, shape, rest);
        const move = (shape.pin !== null ? moves[shape.pin] : undefined) ?? moves[rootId] ?? STILL;
        return {
            ...shape,
            pin: null,
            position: apply(move, built.position),
            rotation: (0, turns_1.eulerFromQuat)((0, turns_1.quatMultiply)(move.rotation, built.rotation)),
        };
    });
    return { skeleton: { joints, rootId }, shapes };
}
function sagged(figure, frame, yaw) {
    const posed = posedFigure(figure, frame, yaw);
    const placements = (0, sag_1.sagOf)(posed).placements;
    return posed.shapes.flatMap((shape) => shape.hidden || placements[shape.id] === undefined ? [] : [{ shape, placement: placements[shape.id] }]);
}
/** The lowest point drawn: a box round each turned shape. */
function lowestPoint(drawn) {
    let low = Infinity;
    for (const { shape, placement } of drawn) {
        const q = placement.rotation;
        const reach = (axis) => Math.abs((0, turns_1.rotateVec)(q, axis).y);
        low = Math.min(low, placement.position.y - reach({ x: shape.size.x / 2, y: 0, z: 0 }) - reach({ x: 0, y: shape.size.y / 2, z: 0 }) - reach({ x: 0, y: 0, z: shape.size.z / 2 }));
    }
    return low;
}
/** Where the figure as built stands, per figure object. */
const FLOORS = new WeakMap();
function floorOf(figure) {
    const known = FLOORS.get(figure);
    if (known !== undefined)
        return known;
    const floor = lowestPoint(sagged(figure, {}, 0));
    FLOORS.set(figure, floor);
    return floor;
}
/**
 * Where each shown shape is drawn in this frame: posed, then sagged. Hidden shapes are left out, as on the bench.
 *
 * **Nothing goes through the floor.** A frame that would put any part lower than the figure stands as built is lifted
 * until it doesn't, so a rock on the hips lifts one side rather than sinking the other, and a figure sits *on* the floor.
 */
function posedPlacements(figure, frame, yaw) {
    const drawn = sagged(figure, frame, yaw);
    const floor = floorOf(figure);
    const low = lowestPoint(drawn);
    if (!(low < floor - 1e-9) || !Number.isFinite(floor))
        return drawn;
    const lift = floor - low;
    return drawn.map(({ shape, placement }) => ({
        shape,
        placement: { position: { ...placement.position, y: placement.position.y + lift }, rotation: placement.rotation },
    }));
}
/** The yaw a keyframe of `motion` faces. */
function frameYaw(motion, frame) {
    return frame.yaw ?? (0, exports.facingYaw)(motion.facing);
}
/**
 * The ticks a motion plays, as indexes into its keyframes: each keyframe repeated `hold` times. What the sheet stores, so
 * a hold costs nothing in the picture.
 */
function motionTicks(motion) {
    return motion.frames.flatMap((frame, index) => Array.from({ length: Math.max(1, Math.round(frame.hold ?? 1)) }, () => index));
}
