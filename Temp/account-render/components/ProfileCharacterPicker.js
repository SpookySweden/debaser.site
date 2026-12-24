"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ProfileCharacterPicker;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const library_1 = require("../lib/character/library");
const rig_1 = require("../lib/character/rig");
const sheet_1 = require("../lib/character/sheet");
const show_on_profile_1 = require("../lib/character/show-on-profile");
const use_shown_character_1 = require("../lib/character/use-shown-character");
const controls_1 = require("../lib/ui/controls");
const AuthProvider_1 = require("./AuthProvider");
const explain_1 = require("../lib/ui/explain");
/**
 * ON YOUR PROFILE, in the [ CHAR ] tab (SPEC-profile-characters.md): which saved character lives on your profile, and its
 * mood. Picking one bakes it there and then: every motion drawn once, in this browser, as pixel art, and saved as one small
 * picture strip. Visitors only ever get the pictures.
 */
/** The select's value while the character on show has been removed from the shelf. */
const REMOVED = '__removed__';
function ProfileCharacterPicker() {
    const { user, status } = (0, AuthProvider_1.useAuth)();
    const person = status === 'signed-in' && user !== null ? user.id : null;
    const shown = (0, use_shown_character_1.useShownCharacter)(person);
    const [shelf, setShelf] = (0, react_1.useState)(library_1.readLibrary);
    const [work, setWork] = (0, react_1.useState)({ kind: 'idle' });
    const [moodChoice, setMoodChoice] = (0, react_1.useState)('calm');
    (0, react_1.useEffect)(() => (0, library_1.subscribeToLibrary)(() => setShelf((0, library_1.readLibrary)())), []);
    if (person === null) {
        return (0, jsx_runtime_1.jsx)("p", { className: "px-2 py-1 text-label font-bold text-ink", children: "SIGN IN TO PUT A CHARACTER ON YOUR PROFILE." });
    }
    const mood = shown?.mood ?? moodChoice;
    const busy = work.kind === 'baking' || work.kind === 'saving';
    const shownStillSaved = shown !== null && shown !== undefined && shelf.some((character) => character.id === shown.characterId);
    async function pick(id) {
        if (person === null)
            return;
        try {
            if (id === '') {
                setWork({ kind: 'saving' });
                await (0, show_on_profile_1.hideFromProfile)(person);
            }
            else {
                const character = shelf.find((entry) => entry.id === id);
                if (character === undefined)
                    return;
                setWork({ kind: 'baking' });
                await (0, show_on_profile_1.showOnProfile)(person, character, mood);
            }
            setWork({ kind: 'done' });
        }
        catch (error) {
            setWork({ kind: 'failed', message: error instanceof Error && /^[A-Z ,.']+$/.test(error.message) ? error.message : 'COULD NOT BAKE IT. TRY AGAIN.' });
        }
    }
    async function chooseMood(next) {
        setMoodChoice(next);
        if (person === null || shown === null || shown === undefined)
            return;
        try {
            setWork({ kind: 'saving' });
            await (0, show_on_profile_1.setProfileMood)(person, next);
            setWork({ kind: 'done' });
        }
        catch {
            setWork({ kind: 'failed', message: 'COULD NOT SAVE THE MOOD.' });
        }
    }
    return ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-ink px-2 py-1 text-label font-bold text-ink", children: [(0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-1", htmlFor: "profile-character-pick", children: ["ON YOUR PROFILE", (0, jsx_runtime_1.jsxs)("select", { id: "profile-character-pick", value: shownStillSaved ? shown.characterId : shown !== null && shown !== undefined ? REMOVED : '', disabled: busy || shown === undefined, onChange: (event) => void pick(event.target.value), className: "frame bg-paper px-1 py-0.5 text-label text-ink max-sm:min-h-tap", children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: "NONE" }), shown !== null && shown !== undefined && !shownStillSaved ? ((0, jsx_runtime_1.jsx)("option", { value: REMOVED, disabled: true, children: "A REMOVED CHARACTER" })) : null, shelf.map((character) => ((0, jsx_runtime_1.jsxs)("option", { value: character.id, children: [character.name, " (", rig_1.RIG_PRESETS[character.presetId]?.label ?? 'FIGURE', ")"] }, character.id)))] })] }), (0, jsx_runtime_1.jsxs)("span", { className: "flex items-center gap-1", role: "group", "aria-label": "Mood", children: ["MOOD", sheet_1.MOODS.map((entry) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", disabled: busy, "aria-pressed": mood === entry, onClick: () => void chooseMood(entry), className: mood === entry ? controls_1.PLATE_PRESSED : controls_1.PLATE, ...(0, explain_1.explain)(entry === 'calm' ? 'Sets the mood to CALM: your character mostly stands about.' : entry === 'busy' ? 'Sets the mood to BUSY: your character walks a lot.' : 'Sets the mood to PARTY: your character dances often.', 'How your character behaves on your profile. Saved at once.', explain_1.NOTE.others), children: ["[ ", entry.toUpperCase(), " ]"] }, entry)))] }), (0, jsx_runtime_1.jsx)("span", { role: "status", className: work.kind === 'failed' ? 'bg-bubble-pale px-1 text-ink-bar' : '', children: work.kind === 'baking'
                    ? 'BAKING...'
                    : work.kind === 'saving'
                        ? 'SAVING...'
                        : work.kind === 'failed'
                            ? work.message
                            : shown !== null && shown !== undefined
                                ? 'ON YOUR PROFILE.'
                                : shelf.length === 0
                                    ? 'SAVE A CHARACTER FIRST.'
                                    : '' })] }));
}
