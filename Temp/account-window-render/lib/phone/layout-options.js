"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LAYOUT_KEPT = exports.LAYOUT_OPTIONS = void 0;
exports.useLayoutChoice = useLayoutChoice;
const react_1 = require("react");
const layout_choice_1 = require("./layout-choice");
exports.LAYOUT_OPTIONS = [
    {
        choice: 'auto',
        label: 'AUTOMATIC',
        short: 'AUTO',
        words: 'Follows what your browser reports: the phone view on a phone, the desktop on a computer or a tablet, or once the browser\'s "Desktop site" is ticked.',
    },
    {
        choice: 'phone',
        label: 'PHONE VIEW',
        short: 'PHONE',
        words: 'Always the phone view in this browser, even on a tablet or with "Desktop site" ticked.',
    },
    {
        choice: 'desktop',
        label: 'DESKTOP VIEW',
        short: 'DESKTOP',
        words: 'Always the desktop site in this browser, zoomed out on a phone. PHONE VIEW in a desktop window\'s title bar, or LAYOUT in PREFERENCES, comes back.',
    },
];
exports.LAYOUT_KEPT = 'Kept in this browser only: your other phones and computers keep their own.';
const noChange = () => () => undefined;
const fromCookies = () => (0, layout_choice_1.layoutChoiceFromCookies)(document.cookie);
const notKnownYet = () => null;
/**
 * The choice saved in this browser, or null while the page is being made on the server (it cannot see this browser's
 * cookie there, so nothing is marked until the page is in the browser). The cookie only changes through `/m/switch`,
 * which loads a new page, so there is nothing to listen to.
 */
function useLayoutChoice() {
    return (0, react_1.useSyncExternalStore)(noChange, fromCookies, notKnownYet);
}
