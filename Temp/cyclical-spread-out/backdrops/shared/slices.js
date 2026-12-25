"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.allOf = allOf;
/** All that is left of it, now. */
function allOf(steps) {
    for (;;) {
        const step = steps.next();
        if (step.done === true)
            return step.value;
    }
}
