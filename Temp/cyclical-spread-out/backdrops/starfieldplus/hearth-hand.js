"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gasHand = gasHand;
/**
 * What HEARTH's helper thread does (`hearth.worker.ts`), and what is said to it and back. By itself: a file the worker loads must never lead to the one that starts the worker
 * (`hearth-helper.ts` does, by `hearth-boot.ts`), or the bundler goes round for ever.
 */
const hearth_gas_1 = require("../cyclical/hearth-gas");
/** The helper's own hand: `take` a seed, `goOn` a piece; what is done is said. */
function gasHand(say) {
    const line = [];
    return {
        take({ seed }) {
            const begun = line.findIndex((job) => job.seed === seed);
            line.push(begun >= 0 ? line.splice(begun, 1)[0] : { seed, work: (0, hearth_gas_1.gasSteps)(seed) });
        },
        goOn() {
            const job = line[line.length - 1];
            if (job === undefined)
                return false;
            const step = job.work.next();
            if (step.done === true) {
                line.splice(line.indexOf(job), 1);
                say({ seed: job.seed, map: step.value });
            }
            return line.length > 0;
        },
    };
}
