"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.skyHand = skyHand;
const field_1 = require("../cyclical/field");
const band_make_1 = require("./band-make");
// (A word that came by message is a copy, and one engine gets `kind === 'spiral'` wrong for a copy in code it has made fast: `nebula/helper.ts` KINDS. So each is looked up here first.)
const WORDS = new Map(['dwarf', 'spiral', 'giant', 'young', 'burning', 'fading', 'spent'].map((word) => [word, word]));
const own = (word) => WORDS.get(word) ?? word;
/** The helper's own hand: `take` what is asked (what was asked before is not wanted any more), `goOn` for a while; what is done is said. */
function skyHand(say, now) {
    let job = null;
    return {
        take({ id, of }) {
            job = { id, work: (0, band_make_1.skySteps)((0, field_1.fieldFor)(own(of.kind), of.seed, of.radius, own(of.stage)), of.radius, of.x, of.y, of.z, of.age) };
        },
        goOn() {
            const until = now() + 12;
            while (job !== null && now() < until) {
                const step = job.work.next();
                if (step.done !== true)
                    continue;
                const { id } = job;
                job = null;
                say({ id, sky: step.value });
            }
            return job !== null;
        },
    };
}
