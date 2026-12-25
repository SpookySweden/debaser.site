"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const bake_thread_1 = require("../bake-thread");
const live_1 = require("./live");
const switch_1 = require("./switch");
/**
 * Where the grown land comes alive: loaded by `switch.ts` the first time a world is looked at with `GROWN.rain` on, in the thread that runs the terrain. The tiles'
 * two helpers are started from `land.worker.ts` from now on, which bakes the same tiles and grows land besides. (Apart from the rest because of the bundler's line,
 * as `../bake-boot.ts` is: no Node check loads this file.)
 */
const hand = (0, live_1.makeLandHand)();
if (typeof Worker !== 'undefined') {
    (0, bake_thread_1.endBakeThreads)();
    (0, bake_thread_1.registerBakeThreads)({
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore TS1343
        bake: () => hand.tap(new Worker(new URL('./land.worker.ts', import.meta.url))),
    });
    switch_1.landHand.see = hand.see;
    switch_1.landHand.landOf = hand.landOf;
    switch_1.landHand.gaveUp = hand.gaveUp;
}
