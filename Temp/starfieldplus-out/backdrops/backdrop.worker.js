"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const fire_1 = require("./starfieldplus/terrain/grown/fire");
const block_1 = require("./cyclical/block");
const sim_1 = require("./fluid/sim");
const music_1 = require("./starfieldplus/music");
const photo_1 = require("./starfieldplus/photo");
const sim_2 = require("./starfieldplus/sim");
// TERRAIN BAKE2: in a real worker, the terrain's bake helpers (two more threads) are registered; a Node check has no WorkerGlobalScope.
if (typeof globalThis.WorkerGlobalScope !== 'undefined')
    void Promise.resolve().then(() => __importStar(require('./starfieldplus/terrain/bake-boot'))).catch(() => { }); // (a chunk that fails to load: the terrain bakes alone, as it always did)
// FIRE AND TIME's helper, the same way, and only with its switch on.
if (fire_1.GROWN_FIRE.on && typeof globalThis.WorkerGlobalScope !== 'undefined')
    void Promise.resolve().then(() => __importStar(require('./starfieldplus/terrain/grown/fire-boot'))).catch(() => { }); // (No scars then.)
// The block's helper thread, registered the same way (`./cyclical/block-boot.ts`): started only when its switch is on.
if (typeof globalThis.WorkerGlobalScope !== 'undefined')
    void Promise.resolve().then(() => __importStar(require('./cyclical/block-boot'))).catch(() => { });
const ENGINES = {
    fluid: sim_1.fluidEngine,
    starfieldplus: sim_2.starfieldplusEngine,
    cyclical: block_1.blockEngine,
};
let engine = null;
let context = null;
let canvas = null;
let state = null;
let image = null;
let pixels = new Uint32Array(0);
let env = { w: 1, h: 1, pointer: null, solids: [], random: Math.random };
let values = {};
let palette = {};
let ground = 0;
let loud = null;
// MUSIC reads the song's loudness here from what the page last sent (`./starfieldplus/music.ts` reads the page's sound graph).
music_1.loudness.current = () => loud;
/** PHOTO's page half, while an action that brought one is being done. */
let shot = null;
const say = (message) => self.postMessage(message);
// PHOTO makes the picture here, from the canvas as last drawn (what is on the screen), and posts the file to the page.
photo_1.photographer.current = () => {
    if (shot === null || canvas === null || !(0, photo_1.shutter)())
        return;
    (0, photo_1.pictureOf)(canvas, shot)?.then((blob) => say({ type: 'picture', blob }), () => undefined);
};
/** The same picture the page paints: the engine's colours, and the empty background in the theme's ground. */
function draw() {
    if (engine === null || context === null || image === null || state === null)
        return;
    // The ground the empty cells get, for a background whose faintest light must stand off it (STARFIELDPLUS's far stages), as
    // the page tells its engine.
    env.ground = ground;
    engine.render(state, values, pixels, palette, env);
    if (ground !== 0)
        for (let i = 0; i < pixels.length; i += 1)
            if (pixels[i] === 0)
                pixels[i] = ground;
    context.putImageData(image, 0, 0);
}
self.onmessage = (event) => {
    const message = event.data;
    try {
        if (message.type === 'init') {
            if (message.canvas !== undefined) {
                canvas = message.canvas;
                context = canvas.getContext('2d');
            }
            const was = engine;
            engine = ENGINES[message.engine] ?? null;
            if (engine === null || canvas === null || context === null)
                throw new Error(`no background "${message.engine}" here`);
            const kept = state !== null && engine === was && engine.keeps === true;
            // The same world on a new grid: sizing the canvas empties it, so the last picture is put back, stretched, until the next step's.
            const last = kept && typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(canvas.width, canvas.height) : null;
            last?.getContext('2d')?.drawImage(canvas, 0, 0);
            canvas.width = message.w;
            canvas.height = message.h;
            if (last !== null) {
                context.imageSmoothingEnabled = false;
                context.drawImage(last, 0, 0, message.w, message.h);
            }
            values = message.values;
            palette = message.palette;
            ground = message.ground;
            env = { w: message.w, h: message.h, pointer: null, solids: message.solids, random: Math.random };
            if (!kept)
                state = engine.init(env, values);
            image = context.createImageData(message.w, message.h);
            pixels = new Uint32Array(image.data.buffer);
            return;
        }
        if (engine === null || state === null) {
            // The hover label waits for its answer before it asks again: one asked before the thread has a picture is told "nothing".
            if (message.type === 'probe')
                say({ type: 'probed', id: message.id, text: null });
            return;
        }
        if (message.type === 'step') {
            if (message.values !== undefined)
                values = message.values;
            if (message.palette !== undefined)
                palette = message.palette;
            if (message.ground !== undefined)
                ground = message.ground;
            if (message.loud !== undefined)
                loud = message.loud;
            if (message.solids !== undefined)
                env = { ...env, solids: message.solids };
            env.pointer = message.pointer;
            env.trail = message.trail;
            for (let n = 0; n < message.steps; n += 1) {
                engine.step(state, values, env);
                // The way the pointer came is spent on the first step, as on the page.
                env.trail = undefined;
            }
            draw();
            say({ type: 'drawn', meters: message.meters ? (engine.meters?.(state, values, env) ?? []) : null, card: engine.card?.(state, values, env), scene: engine.scene?.(state), marks: engine.marks?.(state, values, env) });
        }
        else if (message.type === 'action') {
            shot = message.shot ?? null;
            try {
                engine.action?.(state, message.name, values, env);
            }
            finally {
                shot = null;
            }
        }
        else if (message.type === 'press')
            engine.press?.(state, message.x, message.y, values, env, message.move === true);
        else if (message.type === 'probe')
            say({ type: 'probed', id: message.id, text: engine.probe?.(state, message.x, message.y, values, env) ?? null });
    }
    catch (failure) {
        say({ type: 'failed', message: failure instanceof Error ? failure.message : String(failure) });
    }
};
