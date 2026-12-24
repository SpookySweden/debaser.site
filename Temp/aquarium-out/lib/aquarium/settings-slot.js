"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serverAquariumGiant = exports.subscribeToAquariumGiant = exports.aquariumGiant = exports.GIANT_MS = exports.toggleAquariumSeeThrough = exports.toggleAquariumWindow = exports.closeAquariumWindow = exports.openAquariumWindow = exports.subscribeToAquariumWindow = exports.aquariumWindowState = exports.flushAquariumSave = exports.setAquariumAccount = exports.serverAquariumSaveFailed = exports.subscribeToAquariumSaveFailed = exports.aquariumSaveFailed = exports.subscribeToLiveAquariumSettings = exports.liveAquariumSettings = exports.serverAquariumSettings = exports.subscribeToAquariumSettings = exports.aquariumSettings = void 0;
exports.setAquariumSettings = setAquariumSettings;
exports.toggleGiant = toggleGiant;
const window_slot_1 = require("../ui/window-slot");
const runtime_1 = require("../backdrops/runtime");
const theme_1 = require("../backdrops/theme");
const store_1 = require("../backdrops/store");
const settings_1 = require("./settings");
/**
 * The AQUARIUM's settings as the site holds them. The store itself is every background's since SPEC-backgrounds.md
 * (`../backdrops/store.ts`: this browser's copy, the account's row, the debounce); this file is the sea's own view of it, under
 * the names the sea already used, plus GIANT MODE, which only the sea has.
 */
const typed = (values) => values;
/** The sea's stored settings. */
const aquariumSettings = () => typed((0, store_1.backdropValues)('aquarium'));
exports.aquariumSettings = aquariumSettings;
exports.subscribeToAquariumSettings = store_1.subscribeToBackdropScenes;
/** What the sea is drawn with where the browser's copy can't be read (the server, a check). */
const serverAquariumSettings = () => settings_1.DEFAULT_SETTINGS;
exports.serverAquariumSettings = serverAquariumSettings;
/**
 * The sea's settings this instant: the stored ones, with any swaying or bouncing knob where it has got to, and while its
 * `[ THEME ]` is on the site theme's water, light and mood laid over them (`../backdrops/theme.ts`). The sea draws from these.
 */
const liveAquariumSettings = () => typed((0, theme_1.drawnValues)('aquarium'));
exports.liveAquariumSettings = liveAquariumSettings;
exports.subscribeToLiveAquariumSettings = theme_1.subscribeToDrawnValues;
function setAquariumSettings(next) {
    (0, store_1.setBackdropValues)('aquarium', next);
}
exports.aquariumSaveFailed = store_1.backdropSaveFailed;
exports.subscribeToAquariumSaveFailed = store_1.subscribeToBackdropSaveFailed;
exports.serverAquariumSaveFailed = store_1.serverBackdropSaveFailed;
exports.setAquariumAccount = store_1.setBackdropAccount;
exports.flushAquariumSave = store_1.flushBackdropSave;
exports.aquariumWindowState = store_1.backdropWindowState;
exports.subscribeToAquariumWindow = store_1.subscribeToBackdropWindow;
exports.openAquariumWindow = store_1.openBackdropWindow;
exports.closeAquariumWindow = store_1.closeBackdropWindow;
exports.toggleAquariumWindow = store_1.toggleBackdropWindow;
exports.toggleAquariumSeeThrough = store_1.toggleBackdropSeeThrough;
/** How long GIANT MODE lasts. */
exports.GIANT_MS = 20000;
const giantSlot = (0, window_slot_1.createWindowSlot)(false);
let giantTimer = null;
exports.aquariumGiant = giantSlot.state;
exports.subscribeToAquariumGiant = giantSlot.subscribe;
const serverAquariumGiant = () => false;
exports.serverAquariumGiant = serverAquariumGiant;
function setGiant(on) {
    giantSlot.set(on);
    (0, runtime_1.setActionActive)('aquarium', 'giant', on);
}
/** GIANT MODE: on for twenty seconds, or off again at a second press. Never saved. */
function toggleGiant() {
    if (giantTimer !== null)
        clearTimeout(giantTimer);
    giantTimer = null;
    if (giantSlot.state()) {
        setGiant(false);
        return;
    }
    setGiant(true);
    giantTimer = setTimeout(() => {
        giantTimer = null;
        setGiant(false);
    }, exports.GIANT_MS);
}
// The window's GIANT MODE key reaches the sea through the backgrounds' shared actions.
(0, runtime_1.onBackdropAction)('aquarium', (action) => {
    if (action === 'giant')
        toggleGiant();
});
