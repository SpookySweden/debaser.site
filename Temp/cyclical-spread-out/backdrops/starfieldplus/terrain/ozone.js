"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.livingOf = livingOf;
exports.ozoneOf = ozoneOf;
const biome_1 = require("./biome");
const read_1 = require("./read");
/**
 * OZONE FROM LIFE (the coordinator, 2026-12-24): ozone is made of oxygen, and there is oxygen only where something has lived for long. It keeps the dusk overhead blue (`overhead.ts`); over a dead world that goes pale, toward straw.
 *
 * ONE SMALL FUNCTION, `ozoneOf`: how much of the world lives, times how far its age has come. No world's history says yet when its life began or what it has breathed: WHEN THE LADDER OF LIFE IS BUILT (BARREN, STIRRING, GREEN), IT TAKES
 * THIS ONE'S PLACE. What is weak about it:
 *   - the age is the GALAXY's, not the life's own: two green worlds of one galaxy differ only by how green they are;
 *   - whether a SEA lives is known nowhere on the site, and on a true world more than half of the oxygen is the sea's: here a thawed sea lives as its land does, and one with no land by itself.
 */
/** How much of our own world lives, reckoned the same way: that much, grown old, is our own ozone. */
const OURS = 0.6;
/** Half way through its galaxy's age a world is as old as ours. */
const GROWN_UP = 0.5;
/** So little land that it says nothing of the sea round it. */
const NO_LAND = 0.03;
/** How much of a world lives, 0 to 1: the ground something grows on, and its thawed sea as far as its land lives. By the kinds counted all over it (`kindsOn`: once a world). */
function livingOf(w) {
    if (w.thick <= 0)
        return 0;
    const count = (0, read_1.kindsOn)(w);
    let [all, green] = [0, 0];
    for (let kind = 0; kind < count.length; kind += 1) {
        all += count[kind];
        if (read_1.GREENS.has(kind))
            green += count[kind];
    }
    const thawed = count[biome_1.BIOME.DEEP] + count[biome_1.BIOME.SEA] + count[biome_1.BIOME.SHELF];
    const land = all - thawed - count[biome_1.BIOME.SEA_ICE];
    return (green + thawed * (land < NO_LAND * all ? 1 : green / land)) / all;
}
/** Steps of it: a change of one is nothing the eye sees, and the sky's table is made anew only then. */
const STEPS = 64;
/** How much ozone a world has against ours, 0 to 1. `lived`: how far its galaxy's age has come, 0 to 1, by the shared clock in small steps (so nothing jumps, and everybody has the same); none: grown up, as STARFIELDPLUS's are. */
function ozoneOf(w, lived) {
    const age = Math.min(1, Math.max(0, lived ?? GROWN_UP) / GROWN_UP);
    return Math.round(Math.min(1, livingOf(w) / OURS) * age * STEPS) / STEPS;
}
