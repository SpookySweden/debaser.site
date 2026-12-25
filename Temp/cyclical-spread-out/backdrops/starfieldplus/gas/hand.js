"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gasHand = gasHand;
/**
 * What the gas worlds' helper thread does (`gas.worker.ts`), and what is said to it and back. By itself: a file the worker loads must never lead to the one that starts the worker
 * (`helper.ts` does, by `boot.ts`), or the bundler goes round for ever.
 */
const curls_1 = require("./curls");
const grow_1 = require("./grow");
const skin_1 = require("./skin");
const streets_1 = require("./streets");
/** The helper's own hand: `take` a world, `goOn` a piece; what is done is said. The one asked last is worked at first. */
function gasHand(say) {
    const line = [];
    let curls = null, curling = null, told = false;
    let streets = null, laying = null;
    return {
        take(asked) {
            const begun = line.findIndex((job) => job.asked.key === asked.key);
            line.push(begun >= 0 ? line.splice(begun, 1)[0] : { asked, work: (0, grow_1.growSteps)(asked) });
        },
        goOn() {
            if (curls === null) {
                curling ?? (curling = (0, curls_1.curlSteps)());
                const step = curling.next();
                if (step.done === true)
                    curls = step.value;
                return true;
            }
            if (streets === null) {
                laying ?? (laying = (0, streets_1.streetSteps)());
                const step = laying.next();
                if (step.done === true)
                    streets = step.value;
                return true;
            }
            const job = line[line.length - 1];
            if (job === undefined)
                return false;
            const step = job.work.next();
            if (step.done === true) {
                line.splice(line.indexOf(job), 1);
                say({ key: job.asked.key, air: step.value, whole: (0, skin_1.wholeOf)(step.value, curls), ...(told ? {} : { curls, streets }) });
                told = true;
            }
            return line.length > 0;
        },
    };
}
