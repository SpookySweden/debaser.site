'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useTitleRows = useTitleRows;
const react_1 = require("react");
/**
 * A title line with keys right after the name (`titleAfter`, the room window's VIS, CANVAS, REMOTE, DEVICES and CHAT; R1206-04) in
 * a window too narrow to hold it all on one row: the line is marked `data-title-rows="2"` and those keys take a row of their own
 * under the name (globals.css, `.title-after`). Without it they pushed the window's own keys (fit, hide, fill, close) out of it.
 *
 * Measured, not a width written down, because which keys there are changes (REMOTE, DEVICES) and so does the lettering, with the
 * theme. The line is set to one row and looked at: if its last part then ends outside it, it takes two. Before the screen is
 * painted, so neither is ever seen; on the element itself, so nothing is drawn again for it.
 *
 * `width` is the window's own, which is measured again each time it changes.
 */
function useTitleRows(line, on, width) {
    (0, react_1.useLayoutEffect)(() => {
        const title = line.current;
        const last = title?.lastElementChild ?? null;
        if (!on || title === null || last === null)
            return;
        const measure = () => {
            title.removeAttribute('data-title-rows');
            const room = title.getBoundingClientRect().right - Number.parseFloat(getComputedStyle(title).paddingRight);
            if (last.getBoundingClientRect().right > room + 0.5)
                title.setAttribute('data-title-rows', '2');
        };
        measure();
        // A key that comes or goes, or whose words change; the lettering changing with the theme (the last part's own size, which the
        // rows never change); the page itself, for a window as wide as it is.
        const words = new MutationObserver(measure);
        words.observe(title, { childList: true, characterData: true, subtree: true });
        const letters = new ResizeObserver(measure);
        letters.observe(last);
        window.addEventListener('resize', measure);
        return () => {
            words.disconnect();
            letters.disconnect();
            window.removeEventListener('resize', measure);
        };
    }, [line, on, width]);
}
