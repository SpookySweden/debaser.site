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
exports.landHand = exports.GROWN = void 0;
exports.landFiles = landFiles;
exports.growFor = growFor;
exports.landAwaited = landAwaited;
const by_rain_1 = require("./by-rain");
Object.defineProperty(exports, "GROWN", { enumerable: true, get: function () { return by_rain_1.GROWN; } });
/** What is called for every picture of a world, once it is loaded (`live.ts`; a check or a bench puts its own here); and where a world's land is to be read, as far as it is grown (`ask.ts` reads it). */
exports.landHand = { see: null, landOf: null, gaveUp: null, asked: false };
/** The land's own files, fetched once: what a picture that stands alone waits for (motion off: no later one would show the land). Null: nothing to wait for (off, or they are here, or they failed to load: today's land). */
const files = { on: null, done: false };
function landFiles() {
    if (!by_rain_1.GROWN.rain || files.done || exports.landHand.see !== null)
        return null;
    const done = () => {
        files.done = true;
    };
    files.on ?? (files.on = Promise.resolve().then(() => __importStar(require('./boot'))).then(done, done));
    return files.on;
}
/** `camera` where it is, in radii and the planet's frame (camera.ts); with none, `frame` (globe.ts: facing to the planet's) and `away`. `all`: a picture that stands alone, its land grown before it is shown. */
function growFor(w, wt, camera, frame, away, all = false) {
    if (exports.landHand.see === null) {
        if (!exports.landHand.asked)
            void landFiles();
        exports.landHand.asked = true;
        return;
    }
    const x = camera === undefined ? -frame[2] : camera.px;
    const y = camera === undefined ? -frame[5] : camera.py;
    const z = camera === undefined ? -frame[8] : camera.pz;
    const l = Math.sqrt(x * x + y * y + z * z);
    exports.landHand.see(w, wt, { x: x / l, y: y / l, z: z / l, high: (camera === undefined ? away : l) - 1, mid: middleOf(camera) }, all);
}
/** Where the middle of a camera's picture meets the ball, if it does. */
function middleOf(c) {
    if (c?.dx === undefined || c.dy === undefined || c.dz === undefined)
        return undefined;
    const b = c.px * c.dx + c.py * c.dy + c.pz * c.dz;
    const d = b * b - (c.px * c.px + c.py * c.py + c.pz * c.pz - 1);
    const t = d < 0 ? -1 : -b - Math.sqrt(d);
    return t <= 0 ? undefined : [c.px + c.dx * t, c.py + c.dy * t, c.pz + c.dz * t];
}
/** A world met is shown once its coarse land is in: never today's old land first, with other rivers than the ones that then take their place. But it is waited for no longer than this (milliseconds), nor after an error. */
const AWAITED_MS = 6000;
/** Whether that is still to come, for a world made and not shown yet, `since` when it was made: it is asked for here, once a picture (globe.ts `madeSome`; the planet keeps the look it had meanwhile). */
function landAwaited(w, wt, since, now) {
    if (!by_rain_1.GROWN.rain || now - since > AWAITED_MS)
        return false;
    if (exports.landHand.see === null)
        return landFiles() !== null;
    // (From so far that nothing but the whole world's land is wanted.)
    exports.landHand.see(w, wt, { x: 1, y: 0, z: 0, high: 1e3 });
    const land = exports.landHand.landOf?.(w);
    return land !== undefined && land.world === null && exports.landHand.gaveUp?.(w) !== true;
}
