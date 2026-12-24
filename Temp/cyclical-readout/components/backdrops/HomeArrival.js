'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = HomeArrival;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const cycle_1 = require("../../lib/backdrops/cyclical/cycle");
const home_arrival_1 = require("../../lib/backdrops/cyclical/home-arrival");
const cosmology_1 = require("../../lib/backdrops/cyclical/cosmology");
const home_store_1 = require("../../lib/backdrops/cyclical/home-store");
const home_show_1 = require("../../lib/backdrops/cyclical/home-show");
const layout_1 = require("../../lib/backdrops/cyclical/layout");
const sandbox_1 = require("../../lib/backdrops/cyclical/sandbox");
const runtime_1 = require("../../lib/backdrops/runtime");
const controls_1 = require("../../lib/ui/controls");
const explain_1 = require("../../lib/ui/explain");
const site_hidden_1 = require("../../lib/ui/site-hidden");
const RoomCornerKeys_1 = __importDefault(require("../RoomCornerKeys"));
const SandboxStrip_1 = require("./SandboxStrip");
/**
 * The corner keys (LIFE-LAYER.md §15.1): TIMELINE first, the one he lands on. Each on its own black plate: OMEGA's sky can be
 * bright behind them (a sun, a nebula), where the rooms' bare keys sit over a darker picture.
 */
const KEYS = ['timeline', 'entropy', 'life', 'lines', 'home'];
/** What a key says until its part is built (§15.2: "COMING" rather than inventing a figure). */
const LINES_COMING = 'LINES: COMING. THE LINEAGES THAT CAME THROUGH AS THE VAULTS OPENED WILL SHOW HERE';
/** ENTROPY's other half: what has been written waits for peoples to write it. */
const WRITTEN_COMING = 'WHAT IS WRITTEN: COMING, WITH THE FIRST MINDS';
/** The two scales to drag: the whole cycle, and LIFE's, its beginning opened out. `at`: a place along one as the cycle's share. */
const SCALES = {
    cycle: { marks: (0, home_arrival_1.timelineMarks)(), at: home_arrival_1.fOfScale, of: (f) => f },
    life: { marks: (0, home_show_1.lifeMarks)(), at: home_show_1.fOfLifeScale, of: home_show_1.lifeScaleOf },
};
/** What each corner key does, on hover (EXPLAIN). */
const KEY_EXPLAIN = {
    timeline: 'SHOWS THE TIMELINE: A SCALE THROUGH HOME\'S WHOLE CYCLE, TO DRAG AND SEE HOW IT WILL LOOK, AND ITS SEED',
    entropy: 'LIGHTS THE SUNS WHERE MORE COULD BE WRITTEN: THE BRIGHTER, THE MORE ROOM FOR LIFE ON THEIR WORLDS AND THE MORE TIME LEFT. DRAG THE SCALE TO SEE IT RISE AND RUN OUT',
    life: 'LIGHTS THE SUNS WHERE THERE IS LIFE: BLUE WHERE IT STIRS, GREEN WHERE IT HAS TAKEN HOLD. DRAG THE SCALE TO SEE IT IGNITE, THIN OUT AND GREEN',
    lines: 'WILL SHOW THE LINEAGES THAT CAME THROUGH AS THE VAULTS OPENED INTO HOME; FOR NOW IT SAYS WHAT IS COMING',
    home: 'YOUR HOME WORLD: ITS NAME, OR WITH NONE PICKED, HOW TO PICK ONE (ANY WORLD WILL DO)',
};
/**
 * HOME ARRIVAL (LIFE-LAYER.md §15, card 1b; Luke, 2026-12-12): inside HOME, before you start, a description of it from its own
 * facts, a TIMELINE scale to slide through how it will look (the seed shown, not slid), corner keys in the rooms' kind, and
 * the pick: the world flown to, `MAKE THIS HOME?`, a name and a colour. The name is drawn by the sky above the planet
 * (`drawHomeLabel`, told by `homeAction`). Kept in this browser only (`home-store.ts`). Not under 640 wide (the phone's
 * layout comes in its own pass). Type and plates only: nothing drawn.
 */
function HomeArrival({ minutes }) {
    const meters = (0, react_1.useSyncExternalStore)(runtime_1.subscribeToMeters, runtime_1.backdropMeters, runtime_1.serverMeters);
    const sandbox = (0, react_1.useSyncExternalStore)(sandbox_1.subscribeToSandbox, sandbox_1.sandboxNow, () => sandbox_1.CALM);
    // With the windows out (not put away by HIDE WINDOW or SANDBOX) it steps aside: it would sit over the top bar.
    const windowsAway = (0, react_1.useSyncExternalStore)(site_hidden_1.subscribeToSiteHidden, site_hidden_1.siteHidden, site_hidden_1.siteHiddenOnServer);
    const here = (0, home_arrival_1.inHome)(meters);
    const [saved, setSaved] = (0, react_1.useState)(undefined);
    const [key, setKey] = (0, react_1.useState)('timeline');
    const [naming, setNaming] = (0, react_1.useState)(null);
    const [name, setName] = (0, react_1.useState)('');
    const [colour, setColour] = (0, react_1.useState)(home_arrival_1.SWATCH_START);
    const [real, setReal] = (0, react_1.useState)(0);
    const [preview, setPreview] = (0, react_1.useState)(null);
    const box = (0, react_1.useRef)(null);
    const scale = (0, react_1.useRef)(null);
    (0, react_1.useEffect)(() => {
        box.current = document.body;
        let live = true;
        home_store_1.HOME_STORE.of()
            .load()
            .then((home) => live && setSaved(home));
        return () => {
            live = false;
        };
    }, []);
    const now = saved === undefined ? null : (0, home_arrival_1.homeNow)(saved, layout_1.LAYOUT_VERSION);
    const home = now?.home ?? null;
    // The sky is told the home whenever it changes, and again every two seconds (a sky started again forgets it): out in the
    // cosmos too, for N1's word (`HOME · <NAME>`, card 1b-2).
    (0, react_1.useEffect)(() => {
        if (now === null)
            return;
        const send = () => (0, runtime_1.fireBackdropAction)('cyclical', (0, home_arrival_1.homeAction)(home === null ? null : { system: home.system, planet: home.planet, name: home.name, colour: home.colour }));
        send();
        const timer = window.setInterval(send, 2000);
        return () => window.clearInterval(timer);
    }, [now === null, home?.system, home?.planet, home?.name, home?.colour]); // eslint-disable-line react-hooks/exhaustive-deps
    // What the sky shows over HOME's suns, told again every two seconds for the same reason; off when the panel is not out.
    const show = here && windowsAway && (key === 'life' || key === 'entropy') ? key : 'off';
    (0, react_1.useEffect)(() => {
        if (show === 'off')
            return;
        const send = () => (0, runtime_1.fireBackdropAction)('cyclical', (0, home_show_1.showAction)(show));
        send();
        const timer = window.setInterval(send, 2000);
        return () => {
            window.clearInterval(timer);
            (0, runtime_1.fireBackdropAction)('cyclical', (0, home_show_1.showAction)('off'));
        };
    }, [show]);
    // The moment shown, five times a second while inside HOME.
    (0, react_1.useEffect)(() => {
        if (!here)
            return;
        const tick = () => setReal((0, runtime_1.pictureAt)() ?? Date.now());
        tick();
        const timer = window.setInterval(tick, 200);
        return () => window.clearInterval(timer);
    }, [here]);
    if (!here || !windowsAway || now === null || real === 0)
        return null;
    const f = (0, cycle_1.cycleAt)((0, sandbox_1.simNow)(sandbox.clock, real), minutes).f;
    const liveF = (0, cycle_1.cycleAt)((0, sandbox_1.simNow)(sandbox_1.CALM.clock, real), minutes).f;
    const shownF = preview ?? f;
    const visited = (0, home_arrival_1.visitedWorld)(meters);
    const along = key === 'life' ? SCALES.life : SCALES.cycle;
    const count = (0, home_show_1.shownCount)(meters);
    const keep = async (next) => {
        await home_store_1.HOME_STORE.of().save(next);
        setSaved(next);
        setNaming(null);
    };
    /** The scale dragged: the sandbox's clock to that moment of this cycle, shown as a preview until it is let go. */
    const scrub = (event) => {
        const rect = scale.current?.getBoundingClientRect();
        if (rect === undefined || rect.width <= 0)
            return;
        const at = along.at((event.clientX - rect.left) / rect.width);
        setPreview(at);
        const clock = (0, sandbox_1.sandboxNow)().clock;
        (0, sandbox_1.setSandbox)({ ...(0, sandbox_1.sandboxNow)(), clock: (0, sandbox_1.scrubTo)(clock, Date.now(), (0, sandbox_1.momentAt)(clock, Date.now(), minutes, at)) });
    };
    const letGo = () => {
        setPreview(null);
        (0, sandbox_1.setSandbox)({ ...(0, sandbox_1.sandboxNow)(), clock: (0, sandbox_1.backToNow)((0, sandbox_1.sandboxNow)().clock, Date.now(), minutes) });
    };
    const lines = (0, home_arrival_1.homeLines)(meters, shownF);
    // PREVIEW against the live moment (the shared clock), so a dragged scale reads PREVIEW, and so does the glide back to NOW.
    const words = (0, home_arrival_1.previewLine)(shownF, liveF);
    const keyWord = (k) => (k === 'home' && home === null ? 'PICK ONE' : k.toUpperCase());
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("div", { className: "home-arrival-keys z-sky-label max-sm:hidden", "data-home-keys": "", children: (0, jsx_runtime_1.jsx)(RoomCornerKeys_1.default, { box: box, children: KEYS.map((k) => ((0, jsx_runtime_1.jsx)("button", { type: "button", className: `whitespace-nowrap ${key === k ? controls_1.PLATE_ON_BLACK_PRESSED : `${controls_1.PLATE_ON_BLACK} bg-hardware`}`, "aria-pressed": key === k, onClick: () => setKey(k), "data-home-key": k, ...(0, explain_1.explain)(KEY_EXPLAIN[k]), children: keyWord(k) }, k))) }) }), (0, jsx_runtime_1.jsxs)("div", { className: "home-arrival z-sky-label frame bg-hardware text-label max-sm:hidden", "data-home-arrival": "", "data-sandbox-keep": "", children: [home === null && lines.map((line) => ((0, jsx_runtime_1.jsx)("div", { "data-home-line": line.from, children: line.text }, line.text))), now.state === 'redealt' && (0, jsx_runtime_1.jsx)("div", { "data-home-redealt": "", children: home_arrival_1.REDEALT }), key === 'life' && count !== null && ((0, jsx_runtime_1.jsx)("div", { "data-home-life": "", children: (0, jsx_runtime_1.jsx)(LifeWords, { count: count }) })), key === 'entropy' && count !== null && (0, home_show_1.entropyLines)(count, shownF).map((line) => ((0, jsx_runtime_1.jsx)("div", { "data-home-entropy": "", children: line }, line))), (key === 'timeline' || key === 'life' || key === 'entropy') && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [sandbox.on ? ((0, jsx_runtime_1.jsxs)("div", { ref: scale, className: "home-scale", "data-home-scale": "", onPointerDown: (event) => {
                                    event.currentTarget.setPointerCapture(event.pointerId);
                                    scrub(event);
                                }, onPointerMove: (event) => {
                                    if (event.currentTarget.hasPointerCapture(event.pointerId))
                                        scrub(event);
                                }, onPointerUp: letGo, onPointerCancel: letGo, children: [along.marks.map((mark) => ((0, jsx_runtime_1.jsx)("span", { className: "home-mark", style: { left: `${mark.f * 100}%` }, title: mark.word }, mark.word))), !(key === 'life' && (0, cosmology_1.yearsAt)(shownF) > home_show_1.LIFE_SCALE.to) && (0, jsx_runtime_1.jsx)("span", { className: "home-here", style: { left: `${along.of(shownF) * 100}%` } })] })) : ((0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_ON_BLACK, onClick: SandboxStrip_1.openSandbox, "data-home-start": "", "data-explain": "OPENS SANDBOX ON YOUR OWN CLOCK, AN HOUR A SECOND, SO THE SCALE BELOW CAN TAKE YOUR HOME THROUGH ITS WHOLE CYCLE", children: "[ START ]" })), (0, jsx_runtime_1.jsx)("div", { className: "text-ink-bar", "data-home-preview": "", children: key === 'life' ? (0, home_show_1.lifeMoment)(shownF, words !== null || preview !== null) : `${words ?? 'NOW'} · ${(0, home_arrival_1.actWord)(shownF)}` }), key === 'timeline' && ((0, jsx_runtime_1.jsx)("div", { className: "time-scale", "data-home-seed": "", children: home_arrival_1.SEED_LINE })), key === 'entropy' && ((0, jsx_runtime_1.jsx)("div", { className: "time-scale", "data-home-written": "", children: WRITTEN_COMING }))] })), key === 'lines' && (0, jsx_runtime_1.jsx)("div", { "data-home-coming": key, children: LINES_COMING }), key === 'home' && home !== null && naming === null && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { "data-home-name": "", children: ["HOME \u00B7 ", (0, jsx_runtime_1.jsx)("span", { style: { color: `var(--dye-${home_arrival_1.SWATCHES[home.colour]?.dye ?? 'moon-ink'})` }, children: home.name })] }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_ON_BLACK, onClick: () => {
                                    setName(home.name);
                                    setColour(home.colour);
                                    setNaming({ system: home.system, planet: home.planet });
                                }, "data-home-rename": "", "data-explain": "CHANGES YOUR HOME'S NAME AND ITS COLOUR; THE WORLD STAYS THE SAME", children: "[ RENAME ]" })] })), key === 'home' && home === null && naming === null && (visited === null ? ((0, jsx_runtime_1.jsx)("div", { "data-home-pick": "", children: "CLICK A WORLD TO FLY TO IT, THEN MAKE IT HOME. ANY WORLD WILL DO" })) : ((0, jsx_runtime_1.jsxs)("div", { "data-home-plate": "", children: ["MAKE THIS HOME?", ' ', (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_ON_BLACK, onClick: () => {
                                    setName(now.name);
                                    setColour(now.colour);
                                    setNaming(visited);
                                }, "data-home-yes": "", "data-explain": "MAKES THE WORLD YOU FLEW TO YOUR HOME, THEN ASKS ITS NAME AND COLOUR. KEPT IN THIS BROWSER ONLY", children: "[ YES ]" }), ' ', (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_ON_BLACK, onClick: () => setKey('timeline'), "data-home-not-yet": "", "data-explain": "LEAVES THIS WORLD UNPICKED AND GOES BACK TO THE TIMELINE; ANY WORLD CAN BE PICKED LATER", children: "[ NOT YET ]" })] }))), key === 'home' && naming !== null && ((0, jsx_runtime_1.jsxs)("form", { "data-home-naming": "", onSubmit: (event) => {
                            event.preventDefault();
                            const clean = (0, home_arrival_1.cleanName)(name);
                            if (clean !== '')
                                void keep({ system: naming.system, planet: naming.planet, layout: layout_1.LAYOUT_VERSION, name: clean, colour });
                        }, children: [(0, jsx_runtime_1.jsx)("input", { className: "home-name-input text-label", value: name, maxLength: home_arrival_1.NAME_MOST, onChange: (event) => setName((0, home_arrival_1.cleanName)(event.target.value) + (event.target.value.endsWith(' ') ? ' ' : '')), "aria-label": "THE NAME OF YOUR HOME", placeholder: "NAME IT", autoFocus: true, "data-home-input": "" }), (0, jsx_runtime_1.jsx)("div", { className: "home-swatches", role: "radiogroup", "aria-label": "ITS COLOUR", children: home_arrival_1.SWATCHES.map((swatch, k) => ((0, jsx_runtime_1.jsx)("button", { type: "button", role: "radio", "aria-checked": colour === k, "aria-label": swatch.id.toUpperCase(), className: colour === k ? 'home-swatch home-swatch-on' : 'home-swatch', style: { background: `var(--dye-${swatch.dye})` }, onClick: () => setColour(k), "data-home-swatch": swatch.id, "data-explain": `WRITES YOUR HOME'S NAME IN ${swatch.id.toUpperCase()}'S COLOUR, OVER THE PLANET AND IN THIS PANEL` }, swatch.id))) }), (0, jsx_runtime_1.jsx)("button", { type: "submit", className: controls_1.PLATE_ON_BLACK, "data-home-keep": "", "data-explain": "KEEPS THE NAME AND COLOUR IN THIS BROWSER; THE NAME THEN SHOWS OVER YOUR PLANET", children: "[ KEEP ]" })] }))] })] }));
}
/** LIFE's line, each count in its own light's colour, so the words are the lights' key. */
function LifeWords({ count }) {
    const { green, stirring, rest } = (0, home_show_1.lifeParts)(count);
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [green !== null && (0, jsx_runtime_1.jsxs)("span", { className: "home-green", children: [green, " "] }), stirring !== null && (0, jsx_runtime_1.jsxs)("span", { className: "home-stirring", children: [stirring, " "] }), rest] }));
}
