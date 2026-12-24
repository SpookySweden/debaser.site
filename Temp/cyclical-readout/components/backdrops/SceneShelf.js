'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = SceneShelf;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const galaxies_1 = require("../../lib/backdrops/cyclical/galaxies");
const home_switch_1 = require("../../lib/backdrops/cyclical/home-switch");
const sandbox_1 = require("../../lib/backdrops/cyclical/sandbox");
const scene_words_1 = require("../../lib/backdrops/cyclical/scene-words");
const scenes_1 = require("../../lib/backdrops/cyclical/scenes");
const runtime_1 = require("../../lib/backdrops/runtime");
const scene_road_1 = require("../../lib/backdrops/scene-road");
const store_1 = require("../../lib/backdrops/store");
const controls_1 = require("../../lib/ui/controls");
/**
 * SANDBOX's saved scenes (SPEC-starfield-3 push 7, "Saving"): a row of SANDBOX's strip, opened by its `[ SCENES ]` key. A name
 * and `[ SAVE ]` keeps the moment, the knobs, the galaxy you are in and everything you added to it; each kept scene has its
 * `[ LOAD ]` and `[ DELETE ]` (asked twice). Kept in this browser only (`scenes.ts`), so it is never in the account's row.
 */
const isPart = (raw) => typeof raw === 'object' && raw !== null && 'galaxy' in raw && 'bodies' in raw && 'sky' in raw;
/** The scene as it stands: what the sky answered, with this moment and the knobs. */
function sceneOf(name, part) {
    const { clock } = (0, sandbox_1.sandboxNow)();
    const real = Date.now();
    // (Without the way of seeing: that is how the reader looks, no part of the moment.)
    const knobs = { ...(0, store_1.backdropValues)('cyclical') };
    delete knobs.layer;
    // (A pace clock keeps its pace too: its speed against LIVE alone would come back as x1.)
    const pace = clock.own && clock.pace > 0 ? { pace: clock.pace } : {};
    return { v: 1, name, savedAt: real, knobs, clock: { t: (0, sandbox_1.simNow)(clock, real), rate: (0, sandbox_1.speedNow)(clock, real), ...pace }, bodies: part.bodies, galaxy: part.galaxy, sky: part.sky };
}
/** SANDBOX's clock put on a scene's moment. */
function toMoment(clock) {
    const now = (0, sandbox_1.sandboxNow)();
    const { minutes } = (0, store_1.backdropValues)('cyclical');
    if (now.on)
        (0, sandbox_1.setSandbox)({ ...now, clock: (0, sandbox_1.loadedClock)(Date.now(), clock.t, clock.rate, clock.pace, typeof minutes === 'number' ? minutes : undefined) });
}
function SceneShelf() {
    const store = (0, react_1.useRef)((0, scenes_1.newSceneStore)((0, scenes_1.idbBackend)()));
    const [kept, setKept] = (0, react_1.useState)([]);
    const [name, setName] = (0, react_1.useState)('');
    const [word, setWord] = (0, react_1.useState)('');
    const [busy, setBusy] = (0, react_1.useState)(false);
    /** The scene whose `[ DELETE ]` was pressed once. */
    const [sure, setSure] = (0, react_1.useState)(null);
    const look = (0, react_1.useCallback)(() => {
        void store.current.list().then(setKept);
    }, []);
    (0, react_1.useEffect)(look, [look]);
    const clean = (0, scenes_1.cleanName)(name);
    const replaces = clean !== null && kept.some((scene) => scene.name === clean);
    const save = async () => {
        if (clean === null || busy)
            return;
        setBusy(true);
        setSure(null);
        try {
            const answer = (0, scene_road_1.nextBackdropScene)();
            (0, runtime_1.fireBackdropAction)('cyclical', scene_words_1.SCENE_SAVE);
            const part = await answer;
            const held = isPart(part);
            const ok = held && (await store.current.save(sceneOf(clean, part)));
            setWord(ok ? `SAVED ${clean}` : held ? 'COULD NOT SAVE: THIS BROWSER REFUSED IT' : 'COULD NOT SAVE: THE SKY DID NOT ANSWER');
            if (ok)
                setName('');
            look();
        }
        finally {
            setBusy(false);
        }
    };
    const load = async (which) => {
        setSure(null);
        const scene = await store.current.load(which);
        if (scene === null) {
            setWord(`COULD NOT READ ${which}`);
            look();
            return;
        }
        // The knobs first (read against what they may be, as any knob is), then the moment, then what is in the sky.
        (0, store_1.setBackdropValues)('cyclical', { ...(0, store_1.backdropValues)('cyclical'), ...scene.knobs });
        toMoment(scene.clock);
        (0, runtime_1.fireBackdropAction)('cyclical', (0, scene_words_1.sceneAction)({ galaxy: scene.galaxy, bodies: scene.bodies, sky: scene.sky }));
        // (One saved inside HOME, while HOME is switched off, opens on the whole web: `dive.ts`'s `sceneIn`.)
        setWord(scene.galaxy === galaxies_1.HOME_SEED && !home_switch_1.HOME.on ? `LOADED ${which}: ITS GALAXY IS AWAY FOR NOW, SO HERE IS THE WHOLE WEB` : `LOADED ${which}`);
    };
    const remove = async (which) => {
        if (sure !== which) {
            setSure(which);
            return;
        }
        setSure(null);
        const ok = await store.current.remove(which);
        setWord(ok ? `DELETED ${which}` : `COULD NOT DELETE ${which}`);
        look();
    };
    return ((0, jsx_runtime_1.jsxs)("div", { className: "sandbox-scenes", "data-sandbox-scenes": "", children: [(0, jsx_runtime_1.jsxs)("form", { className: "sandbox-row", onSubmit: (event) => {
                    event.preventDefault();
                    void save();
                }, children: [(0, jsx_runtime_1.jsx)("span", { className: "text-ink-bar", children: "SCENES" }), (0, jsx_runtime_1.jsx)("input", { type: "text", value: name, onChange: (event) => setName(event.target.value), maxLength: scenes_1.NAME_MAX, placeholder: "NAME THIS SCENE", "aria-label": "Scene's name", className: controls_1.FIELD_TIGHT, "data-scene-name": "" }), (0, jsx_runtime_1.jsx)("button", { type: "submit", className: controls_1.PLATE_ON_BLACK, disabled: busy || clean === null, "data-sandbox-key": "scene-save", "data-explain": "KEEPS THIS MOMENT, YOUR KNOBS, THE GALAXY YOU ARE IN AND EVERYTHING YOU ADDED TO IT, IN THIS BROWSER ONLY", children: replaces ? '[ SAVE OVER ]' : '[ SAVE ]' }), (0, jsx_runtime_1.jsx)("span", { className: "text-ink-bar", role: "status", "data-scene-word": "", children: word !== '' ? word : kept.length === 0 ? 'NOTHING SAVED YET' : 'KEPT IN THIS BROWSER' })] }), kept.map((scene) => ((0, jsx_runtime_1.jsxs)("div", { className: "sandbox-row", "data-scene": scene.name, children: [(0, jsx_runtime_1.jsx)("span", { className: "text-ink-bar", children: scene.name }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_ON_BLACK, onClick: () => void load(scene.name), "data-sandbox-key": "scene-load", "data-explain": "PUTS THE UNIVERSE BACK TO THIS SAVED MOMENT, WITH ITS KNOBS AND EVERYTHING IN IT", children: "[ LOAD ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_ON_BLACK, onClick: () => void remove(scene.name), "data-sandbox-key": "scene-delete", "data-explain": "TAKES THIS SCENE OUT OF THIS BROWSER FOR GOOD; IT ASKS ONCE MORE FIRST", children: sure === scene.name ? '[ SURE? ]' : '[ DELETE ]' })] }, scene.name)))] }));
}
