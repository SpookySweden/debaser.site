'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = OmegaSaved;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const knobs_1 = require("../../lib/backdrops/knobs");
const saved_settings_1 = require("../../lib/backdrops/cyclical/saved-settings");
const settings_sheet_1 = require("../../lib/backdrops/cyclical/settings-sheet");
const store_1 = require("../../lib/backdrops/store");
const theme_switch_1 = require("../../lib/backdrops/theme-switch");
const theme_1 = require("../../lib/backdrops/theme");
const controls_1 = require("../../lib/ui/controls");
const explain_1 = require("../../lib/ui/explain");
const ConfirmKey_1 = __importDefault(require("../ConfirmKey"));
const omega_keys_1 = require("./omega-keys");
const LIST = 'absolute left-0 top-full z-20 mt-1 flex w-72 flex-col gap-1 frame bg-hardware p-1.5 text-label leading-4 text-ink-bar';
/** A saved setting's key: its dye for the words, Black words on its dye while filled. */
const entryKey = (on) => (on ? 'key key-fill key-on min-w-0 px-0.5 py-0 text-label leading-4 text-ink-plate' : `${controls_1.PLATE_ON_BLACK} min-w-0 py-0.5! leading-4`);
const ink = (dye) => ({ '--key-ink': (0, saved_settings_1.dyeVar)(dye), '--key-fill': (0, saved_settings_1.dyeVar)(dye) });
function OmegaSaved({ panel, watch }) {
    const { def, saved, locks, values } = panel;
    const id = def.id;
    const themeOn = values[theme_1.THEME_KEY] === true;
    const [open, setOpen] = (0, react_1.useState)(false);
    const [editing, setEditing] = (0, react_1.useState)(null);
    const root = (0, react_1.useRef)(null);
    const full = saved.length >= saved_settings_1.SAVED_MAX;
    const bar = (label, help) => watch({ label, help, knobs: [] });
    // The list shuts on a press anywhere else, and on ESC (which then does nothing more: SANDBOX's ESC brings the windows back).
    (0, react_1.useEffect)(() => {
        if (!open)
            return;
        const away = (event) => {
            if (root.current !== null && !root.current.contains(event.target)) {
                setOpen(false);
                setEditing(null);
            }
        };
        const escape = (event) => {
            if (event.key !== 'Escape' || document.documentElement.hasAttribute('data-omega-show'))
                return; // (SHOW VIEW is up: all this is out of sight, and ESC is SHOW's.)
            event.stopPropagation();
            setOpen(false);
            setEditing(null);
        };
        document.addEventListener('pointerdown', away);
        document.addEventListener('keydown', escape, true);
        return () => {
            document.removeEventListener('pointerdown', away);
            document.removeEventListener('keydown', escape, true);
        };
    }, [open]);
    const change = (place, entry) => (0, store_1.setBackdropSaved)(id, saved.map((each, i) => (i === place ? { ...each, ...entry } : each)));
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("span", { onMouseEnter: () => bar('DEFAULT', settings_sheet_1.BAR_HELP.reset), onFocus: () => bar('DEFAULT', settings_sheet_1.BAR_HELP.reset), children: (0, jsx_runtime_1.jsx)("button", { type: "button", title: themeOn ? "BACK TO CYCLICAL OMEGA AS IT COMES, IN THE THEME'S LOOK" : "BACK TO CYCLICAL OMEGA'S OWN SETTINGS, AS IT COMES WITHOUT A THEME", onClick: () => (0, store_1.setBackdropValues)(id, (0, theme_switch_1.resetValues)(def, values, locks)), className: omega_keys_1.KEY, "data-backdrop-look": "reset", ...(0, explain_1.explain)(themeOn ? "Puts every unlocked setting back to CYCLICAL OMEGA as it comes, in the theme's look." : "Puts every unlocked setting back to CYCLICAL OMEGA's own settings, as it comes.", 'For starting again after trying things. THEME and locked settings stay as they are.'), children: "[ DEFAULT ]" }) }), (0, jsx_runtime_1.jsxs)("span", { ref: root, className: "relative flex items-center gap-1.5", "data-omega-saved-keys": "", children: [(0, jsx_runtime_1.jsx)("span", { onMouseEnter: () => bar('SAVE', settings_sheet_1.BAR_HELP.save), onFocus: () => bar('SAVE', settings_sheet_1.BAR_HELP.save), children: (0, jsx_runtime_1.jsx)("button", { type: "button", disabled: full, title: full ? `THE LIST IS FULL (${saved_settings_1.SAVED_MAX}): DELETE ONE TO SAVE ANOTHER` : 'KEEP EVERY SETTING AS IT IS NOW, TO COME BACK TO', onClick: () => {
                                const next = (0, saved_settings_1.addSaved)(saved, values, Math.random);
                                if (next === null)
                                    return;
                                (0, store_1.setBackdropSaved)(id, next);
                                setOpen(true);
                            }, className: omega_keys_1.KEY, "data-backdrop-save": "", ...(0, explain_1.explain)(full ? `The list holds ${saved_settings_1.SAVED_MAX}: delete one to save another.` : 'Keeps every setting as it is now as a new entry in your list, named SETTING and its number, in a colour picked for it.', 'Pencil it afterwards to name it and choose its colour. THEME is kept as it is, too.'), children: "[ SAVE ]" }) }), (0, jsx_runtime_1.jsx)("span", { onMouseEnter: () => bar('SAVED SETTINGS', settings_sheet_1.BAR_HELP.saved), onFocus: () => bar('SAVED SETTINGS', settings_sheet_1.BAR_HELP.saved), children: (0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-expanded": open, "aria-label": "THE LIST OF SAVED SETTINGS", title: saved.length === 0 ? 'NOTHING SAVED YET: SAVE KEEPS THE SETTINGS AS THEY ARE' : 'YOUR SAVED SETTINGS: PRESS ONE TO PUT IT ON', onClick: () => {
                                setOpen(!open);
                                setEditing(null);
                            }, className: omega_keys_1.KEY, "data-backdrop-saved-list": "", ...(0, explain_1.explain)(open ? 'Shuts the list of saved settings.' : 'Drops down the list of your saved settings: press one to put it on, or its pencil to name it, recolour it or delete it.', `Up to ${saved_settings_1.SAVED_MAX}, kept with your other settings (on your account when you are signed in).`), children: ["[ ", open ? '^' : 'v', " ]"] }) }), open ? ((0, jsx_runtime_1.jsxs)("div", { className: LIST, "data-omega-saved-list": "", role: "group", "aria-label": "SAVED SETTINGS", children: [saved.length === 0 ? (0, jsx_runtime_1.jsx)("span", { className: "px-0.5", children: "NOTHING SAVED YET. [ SAVE ] KEEPS THE SETTINGS AS THEY ARE." }) : null, saved.map((entry, place) => {
                                const on = (0, saved_settings_1.matchesSaved)(def, entry, values, locks);
                                const here = editing === place;
                                return ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-1", "data-omega-saved": place, children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex items-center justify-between gap-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": on, style: ink(entry.colour), title: `PUT ${entry.name} ON`, onClick: () => (0, store_1.setBackdropValues)(id, (0, knobs_1.keepingLocks)(def, (0, knobs_1.parseValues)(def, entry.values), values, locks)), className: entryKey(on), "data-backdrop-saved": place, ...(0, explain_1.explain)(`Puts every unlocked setting as it was when you saved ${entry.name}.`, 'Filled while the settings still match it. Locked settings stay as they are.'), children: (0, jsx_runtime_1.jsxs)("span", { className: "block max-w-56 truncate", children: ["[ ", entry.name, " ]"] }) }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-expanded": here, "aria-label": `NAME AND COLOUR OF ${entry.name}`, title: "NAME IT, CHOOSE ITS COLOUR, OR DELETE IT", onClick: () => setEditing(here ? null : place), className: omega_keys_1.KEY, style: { '--key-ink': 'var(--color-ink-bar)' }, "data-backdrop-saved-edit": place, ...(0, explain_1.explain)(here ? `Shuts the name and colour of ${entry.name}.` : `Opens the name and colour of ${entry.name}, and the key that deletes it.`, 'The pencil: its name, the colour of its words, and DELETE.'), children: (0, jsx_runtime_1.jsx)("span", { "aria-hidden": "true", children: "\u270E" }) })] }), here ? ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-1 border-t border-ink-bar pb-1 pt-1", "data-omega-saved-editor": place, children: [(0, jsx_runtime_1.jsx)("input", { type: "text", value: entry.name, maxLength: saved_settings_1.SAVED_NAME_MAX, "aria-label": `NAME OF SAVED SETTING ${place + 1}`, spellCheck: false, onChange: (event) => change(place, { name: event.target.value.toUpperCase() }), onBlur: (event) => change(place, { name: (0, saved_settings_1.cleanName)(event.target.value, place + 1) }), onKeyDown: (event) => {
                                                        if (event.key === 'Enter')
                                                            event.currentTarget.blur();
                                                    }, className: `${controls_1.FIELD_TIGHT} font-mono`, ...(0, explain_1.explain)('Type the name this saved setting goes by in the list.', 'Left empty it goes back to SETTING and its number.') }), (0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap gap-1", role: "group", "aria-label": "COLOUR OF ITS WORDS", children: saved_settings_1.SAVED_DYES.map((dye) => ((0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": entry.colour === dye.id, "aria-label": dye.label, title: dye.label, style: ink(dye.id), onClick: () => change(place, { colour: dye.id }), className: entryKey(entry.colour === dye.id), "data-backdrop-saved-dye": dye.id, ...(0, explain_1.explain)(`Makes the words of ${entry.name} ${dye.label}.`, 'One of the site’s own dyes: the one filled is the colour now.'), children: "Aa" }, dye.id))) }), (0, jsx_runtime_1.jsxs)("div", { className: "flex items-center gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setEditing(null), className: omega_keys_1.KEY, style: { '--key-ink': 'var(--color-ink-bar)' }, ...(0, explain_1.explain)('Shuts the name and colour.', 'What you typed and chose is already kept.'), children: "[ DONE ]" }), (0, jsx_runtime_1.jsx)(ConfirmKey_1.default, { label: "[ DELETE ]", question: "[ DELETE? ]", what: `Asks before deleting ${entry.name} from the list.`, askingWhat: `Deletes ${entry.name} from your list for good.`, why: "Only the saved entry goes; the settings now on screen stay as they are.", onConfirm: () => {
                                                                (0, store_1.setBackdropSaved)(id, saved.filter((_, i) => i !== place));
                                                                setEditing(null);
                                                            }, className: omega_keys_1.KEY, style: { '--key-ink': 'var(--color-ink-bar)' }, "data-backdrop-saved-delete": place })] })] })) : null] }, place));
                            })] })) : null] })] }));
}
