'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.openSandbox = openSandbox;
exports.default = SandboxStrip;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const cosmology_1 = require("../../lib/backdrops/cyclical/cosmology");
const cycle_1 = require("../../lib/backdrops/cyclical/cycle");
const sandbox_1 = require("../../lib/backdrops/cyclical/sandbox");
const crash_log_1 = require("../../lib/backdrops/cyclical/crash-log");
const marks_1 = require("../../lib/backdrops/marks");
const fate_1 = require("../../lib/backdrops/cyclical/fate");
const runtime_1 = require("../../lib/backdrops/runtime");
const time_scale_1 = require("../../lib/backdrops/shared/time-scale");
const controls_1 = require("../../lib/ui/controls");
const explain_1 = require("../../lib/ui/explain");
const site_hidden_1 = require("../../lib/ui/site-hidden");
const SceneShelf_1 = __importDefault(require("./SceneShelf"));
const MapKey_1 = __importDefault(require("./MapKey"));
/**
 * CYCLICAL OMEGA's SANDBOX (SPEC-starfield-3.md, push 1; Luke, 2026-12-06: "scale it up to be like universe sandbox 2"). The
 * settings window's [ SANDBOX ] key tucks every window away (HIDE WINDOW's mark, and `html[data-sandbox]` for the rest) and
 * puts this strip along the bottom, over the dock's row: the time is yours (`[ || ]`, the speed ladder, the acts to drag
 * along, `[ NOW ]`, WATCH THE CYCLE), so is what a press does (the tools), and `[ SCENES ]` opens what you saved
 * (`SceneShelf.tsx`). ESC shuts the scenes, then puts the tool back to LOOK, then leaves; the
 * dock's OS button (which brings the windows back) leaves too. Leaving glides the universe back to the shared moment
 * (`backToNow`). Type and bracket keys only: nothing drawn.
 *
 * The page holds SANDBOX (`sandboxNow`); the sky's thread is sent it as an action whenever it changes, and again each second
 * while it matters (a sky started again, at a new size, starts calm).
 */
/** The action that opens SANDBOX and never closes it (`openSandbox`); the settings window's `sandbox` key opens and closes. */
const OPEN = 'sandbox-open';
/**
 * Card 1's one way in (the coordinator, 2026-12-12): opens SANDBOX on your own clock at 1 HOUR/S, anchored at the live moment
 * (`openSlow`), the windows put away. Already open, it leaves it open. Card 1b's HOME ARRIVAL `START` opens through this.
 */
function openSandbox() {
    (0, runtime_1.fireBackdropAction)('cyclical', OPEN);
}
function SandboxStrip({ minutes }) {
    const sandbox = (0, react_1.useSyncExternalStore)(sandbox_1.subscribeToSandbox, sandbox_1.sandboxNow, () => sandbox_1.CALM);
    const [real, setReal] = (0, react_1.useState)(0);
    /** Whether the saved scenes' row is open (kept in a ref too, for the ESC key's listener). */
    const [shelf, setShelf] = (0, react_1.useState)(false);
    const shelfRef = (0, react_1.useRef)(false);
    const showShelf = (0, react_1.useCallback)((open) => {
        shelfRef.current = open;
        setShelf(open);
    }, []);
    /** Whether the windows were already put away (HIDE WINDOW) when SANDBOX opened: leaving leaves them as they were. */
    const hiddenBefore = (0, react_1.useRef)(false);
    const minutesRef = (0, react_1.useRef)(minutes);
    (0, react_1.useEffect)(() => {
        minutesRef.current = minutes;
    }, [minutes]);
    const leave = (0, react_1.useCallback)((windowsBack) => {
        const now = (0, sandbox_1.sandboxNow)();
        if (!now.on)
            return;
        showShelf(false);
        (0, sandbox_1.setSandbox)({ on: false, clock: (0, sandbox_1.backToNow)(now.clock, Date.now(), minutesRef.current), tool: 'look' });
        document.documentElement.removeAttribute('data-sandbox');
        if (windowsBack && !hiddenBefore.current)
            (0, site_hidden_1.setSiteHidden)(false);
    }, [showShelf]);
    const enter = (0, react_1.useCallback)((toggle) => {
        const now = (0, sandbox_1.sandboxNow)();
        if (now.on) {
            if (toggle)
                leave(true);
            return;
        }
        // Not under 640 wide (the strip is not shown there: the phone's layout comes in its own pass), nor with motion off (the sky
        // is one still frame, so the time would change nothing on the screen).
        if (window.matchMedia('(max-width: 639px), (prefers-reduced-motion: reduce)').matches)
            return;
        // The block has the foot of the screen, and the windows put away (`OmegaBlock.tsx`): not both at once.
        if (document.documentElement.hasAttribute('data-block'))
            return;
        hiddenBefore.current = (0, site_hidden_1.siteHidden)();
        document.documentElement.setAttribute('data-sandbox', 'on');
        (0, site_hidden_1.setSiteHidden)(true);
        // Card 1: from the moment shown now (the shared one, or partway through a glide back to it), on your own clock at 1 HOUR/S.
        (0, sandbox_1.setSandbox)({ on: true, clock: (0, sandbox_1.openSlow)(now.clock, Date.now(), minutesRef.current), tool: 'look' });
    }, [leave]);
    // The settings window's key. The sky's own copies of SANDBOX (`sandbox {...}`) come by the same road and are not this.
    (0, react_1.useEffect)(() => (0, runtime_1.onBackdropAction)('cyclical', (action) => {
        if (action === 'sandbox' || action === OPEN)
            enter(action === 'sandbox');
    }), [enter]);
    // To the sky: at once on every change, and each second while it is on or gliding back.
    (0, react_1.useEffect)(() => {
        const send = () => (0, runtime_1.fireBackdropAction)('cyclical', (0, sandbox_1.sandboxAction)((0, sandbox_1.sandboxNow)()));
        const stop = (0, sandbox_1.subscribeToSandbox)(send);
        const again = window.setInterval(() => {
            const now = (0, sandbox_1.sandboxNow)();
            if (now.on || (0, sandbox_1.gliding)(now.clock, Date.now()))
                send();
            // The glide back is over: the clock is the calm one again (the readout goes back to its once-a-second clock).
            else if (now.clock.glide !== null)
                (0, sandbox_1.setSandbox)(sandbox_1.CALM);
        }, 1000);
        return () => {
            stop();
            window.clearInterval(again);
        };
    }, []);
    // Gone with the background (another chosen): SANDBOX closes and the windows come back.
    (0, react_1.useEffect)(() => () => {
        if ((0, sandbox_1.sandboxNow)().on)
            leave(true);
        (0, sandbox_1.setSandbox)(sandbox_1.CALM);
    }, [leave]);
    const on = sandbox.on;
    (0, react_1.useEffect)(() => {
        if (!on)
            return;
        const tick = () => setReal(Date.now());
        tick();
        const timer = window.setInterval(tick, 200);
        // ESC: the scenes shut, the tool back to LOOK, then leave (one ESC does one thing). Heard first, and kept from the sky's ESC and the
        // windows' (they are put away).
        const key = (event) => {
            const now = (0, sandbox_1.sandboxNow)();
            if ((0, sandbox_1.watching)(now.clock, Date.now()))
                (0, sandbox_1.setSandbox)({ ...now, clock: (0, sandbox_1.stopWatch)(now.clock, Date.now()) });
            if (event.key !== 'Escape' || document.documentElement.hasAttribute('data-omega-show'))
                return; // (SHOW VIEW is up: all this is out of sight, and ESC is SHOW's.)
            event.preventDefault();
            event.stopImmediatePropagation();
            const after = (0, sandbox_1.sandboxNow)();
            if (shelfRef.current)
                showShelf(false);
            else if (after.tool !== 'look')
                (0, sandbox_1.setSandbox)({ ...after, tool: 'look' });
            else
                leave(true);
        };
        // Any touch stops WATCH THE CYCLE where it is.
        const touch = () => {
            const now = (0, sandbox_1.sandboxNow)();
            if ((0, sandbox_1.watching)(now.clock, Date.now()))
                (0, sandbox_1.setSandbox)({ ...now, clock: (0, sandbox_1.stopWatch)(now.clock, Date.now()) });
        };
        // The dock's OS button brings the windows back: that leaves SANDBOX.
        const stopHidden = (0, site_hidden_1.subscribeToSiteHidden)(() => {
            if (!(0, site_hidden_1.siteHidden)())
                leave(false);
        });
        window.addEventListener('keydown', key, { capture: true });
        window.addEventListener('pointerdown', touch, { capture: true, passive: true });
        window.addEventListener('wheel', touch, { capture: true, passive: true });
        return () => {
            window.clearInterval(timer);
            window.removeEventListener('keydown', key, { capture: true });
            window.removeEventListener('pointerdown', touch, { capture: true });
            window.removeEventListener('wheel', touch, { capture: true });
            stopHidden();
        };
    }, [on, leave, showShelf]);
    if (!on || real === 0)
        return null;
    return (0, jsx_runtime_1.jsx)(Strip, { sandbox: sandbox, real: real, minutes: minutes, shelf: shelf, onShelf: showShelf, onLeave: () => leave(true) });
}
/** Changed: the store and nothing else (the sky hears it from the store). */
const change = (next) => (0, sandbox_1.setSandbox)({ ...(0, sandbox_1.sandboxNow)(), ...next });
/** The slider's `pace` taken, where LIVE goes at `live`: a pace of its own, or LIVE's nearest multiple. */
function take(pace, live, minutes) {
    const now = (0, sandbox_1.sandboxNow)();
    if ((0, sandbox_1.ownPace)(pace, live))
        change({ clock: (0, sandbox_1.setPace)(now.clock, Date.now(), pace, minutes) });
    else {
        const off = (times) => Math.abs(Math.log10(times) - Math.log10(pace / live));
        change({ clock: (0, sandbox_1.setSpeed)(now.clock, Date.now(), sandbox_1.SPEEDS.reduce((best, each) => (off(each) < off(best) ? each : best), sandbox_1.SPEEDS[0])) });
    }
}
function Strip({ sandbox, real, minutes, shelf, onShelf, onLeave }) {
    const [key, setKey] = (0, react_1.useState)(false);
    const clock = sandbox.clock;
    const sim = (0, sandbox_1.simNow)(clock, real);
    const length = (0, sandbox_1.cycleMs)(minutes);
    const f = (((sim - cycle_1.CYCLE_EPOCH) % length) + length) % length / length;
    const round = (0, sandbox_1.watching)(clock, real);
    const paused = clock.own && clock.paused;
    const crashes = (0, react_1.useSyncExternalStore)(marks_1.subscribeToMarks, marks_1.marksNow, () => null)?.mode ?? 'smart';
    const cells = (0, react_1.useRef)(null);
    const strip = (0, react_1.useRef)(null);
    // How much of the window's foot the strip takes, for the EDIT card to stop above (`.omega-inspect`, globals.css): it grows
    // with the saved scenes.
    (0, react_1.useEffect)(() => {
        const el = strip.current;
        if (el === null)
            return;
        const root = document.documentElement.style;
        const watch = new ResizeObserver(() => root.setProperty('--sandbox-room', `${Math.ceil(window.innerHeight - el.getBoundingClientRect().top)}px`));
        watch.observe(el);
        return () => {
            watch.disconnect();
            root.removeProperty('--sandbox-room');
        };
    }, []);
    /** The cycle strip dragged: the moment under the pointer. */
    const scrub = (event) => {
        const box = cells.current?.getBoundingClientRect();
        if (box === undefined || box.width <= 0)
            return;
        const across = Math.max(0, Math.min(cosmology_1.ACT_SPANS.length - 1e-6, ((event.clientX - box.left) / box.width) * cosmology_1.ACT_SPANS.length));
        const act = cosmology_1.ACT_SPANS[Math.floor(across)];
        const at = act.from + (act.to - act.from) * (across - Math.floor(across));
        const now = (0, sandbox_1.sandboxNow)();
        change({ clock: (0, sandbox_1.scrubTo)(now.clock, Date.now(), (0, sandbox_1.momentAt)(now.clock, Date.now(), minutes, at)) });
    };
    return ((0, jsx_runtime_1.jsxs)("div", { ref: strip, className: "sandbox-strip z-sky-label frame bg-hardware text-label max-sm:hidden", "data-sandbox-keep": "", "data-sandbox-strip": "", role: "toolbar", "aria-label": "SANDBOX", children: [(0, jsx_runtime_1.jsxs)("div", { className: "sandbox-row", children: [(0, jsx_runtime_1.jsx)("span", { className: "text-ink-bar", children: "TIME" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_ON_BLACK, onClick: () => change({ clock: (0, sandbox_1.togglePause)((0, sandbox_1.sandboxNow)().clock, Date.now()) }), "data-sandbox-key": "pause", "aria-pressed": paused, "data-explain": paused ? 'RUNS THE UNIVERSE ON AGAIN ON YOUR OWN CLOCK, FROM THE MOMENT IT STOPPED AT' : 'STOPS THE UNIVERSE WHERE IT IS SO YOU CAN LOOK, ZOOM AND DROP THINGS INTO A STILL MOMENT', children: paused ? '[ > ]' : '[ || ]' }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_ON_BLACK, onClick: () => (0, runtime_1.fireBackdropAction)('cyclical', sandbox_1.REWIND_ACTION), "data-sandbox-key": "rewind", "data-explain": `INSIDE A GALAXY, TAKES WHAT YOU ADDED BACK ${sandbox_1.REWIND_S} SECONDS, UP TO TWO MINUTES: CRASHES AND MERGES UNDONE`, children: "[ < ]" }), (0, jsx_runtime_1.jsxs)("button", { type: "button", className: crashes === 'off' ? controls_1.PLATE_ON_BLACK : controls_1.PLATE_ON_BLACK_PRESSED, onClick: () => (0, runtime_1.fireBackdropAction)('cyclical', crash_log_1.CRASHES_ACTION), "data-sandbox-key": "crashes", "data-explain": "INSIDE A GALAXY, MARKS WHERE BODIES WILL CRASH (RED) AND DID (PURPLE): SMART SHOWS MORE WHERE IT IS EMPTY AND LESS IN THE CROWDED CORE, ALL SHOWS EVERY ONE, OFF NONE", children: ["[ X ] ", crashes.toUpperCase()] }), (0, jsx_runtime_1.jsx)(SpeedBar, { sandbox: sandbox, real: real, minutes: minutes, round: round }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_ON_BLACK, onClick: () => change({ clock: (0, sandbox_1.backToNow)((0, sandbox_1.sandboxNow)().clock, Date.now(), minutes) }), "data-sandbox-key": "now", "data-explain": "GLIDES BACK OVER TWO SECONDS TO THE MOMENT EVERYONE ELSE ON THE SITE IS SEEING, THEN FOLLOWS IT AGAIN", children: "[ NOW ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: round ? controls_1.PLATE_ON_BLACK_PRESSED : controls_1.PLATE_ON_BLACK, onClick: () => change({ clock: (0, sandbox_1.watchCycle)((0, sandbox_1.sandboxNow)().clock, Date.now(), minutes) }), "data-sandbox-key": "watch", "data-explain": "PLAYS THE WHOLE CYCLE IN ABOUT A MINUTE FROM THE VAULTS OPENING TO THE TURN; ANY PRESS, WHEEL OR KEY STOPS IT WHERE IT IS", children: "[ WATCH THE CYCLE ]" }), (0, jsx_runtime_1.jsx)("span", { className: "sandbox-gap" }), (0, jsx_runtime_1.jsx)("span", { className: "text-ink-bar", children: "TOOLS" }), sandbox_1.TOOLS.map((tool) => ((0, jsx_runtime_1.jsx)("button", { type: "button", title: tool.tip, className: sandbox.tool === tool.id ? controls_1.PLATE_ON_BLACK_PRESSED : controls_1.PLATE_ON_BLACK, onClick: () => change({ tool: tool.id }), "data-sandbox-tool": tool.id, "aria-pressed": sandbox.tool === tool.id, ...(0, explain_1.explainFrom)({ what: tool.tip }), children: tool.word }, tool.id))), (0, jsx_runtime_1.jsx)("button", { type: "button", className: shelf ? controls_1.PLATE_ON_BLACK_PRESSED : controls_1.PLATE_ON_BLACK, onClick: () => onShelf(!shelf), "aria-expanded": shelf, "data-sandbox-key": "scenes", "data-explain": "SAVES THE UNIVERSE AS IT IS NOW UNDER A NAME, AND BRINGS BACK THE ONES YOU SAVED BEFORE", children: "[ SCENES ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: key ? controls_1.PLATE_ON_BLACK_PRESSED : controls_1.PLATE_ON_BLACK, onClick: () => setKey(!key), "aria-expanded": key, "data-sandbox-key": "key", "data-explain": "A KEY TO THE MAP'S MARKS: THE THREE KINDS, THE COLOURS FROM FRESH TO SPENT, AND THE MARKS ROUND A GALAXY", children: "[ KEY ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_ON_BLACK, onClick: () => (0, runtime_1.fireBackdropAction)('cyclical', 'survey'), "data-sandbox-key": "survey", "data-explain": "SHOWS THE WHOLE UNIVERSE AT ONCE; AGAIN, AND YOU ARE BACK EXACTLY WHERE YOU WERE. THE W KEY DOES IT TOO", children: "[ WHOLE ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_ON_BLACK, onClick: onLeave, "data-sandbox-key": "leave", "data-explain": "CLOSES SANDBOX: THE UNIVERSE GLIDES BACK TO THE SHARED MOMENT AND YOUR WINDOWS COME BACK", children: "[ LEAVE ]" })] }), shelf && (0, jsx_runtime_1.jsx)(SceneShelf_1.default, {}), key && (0, jsx_runtime_1.jsx)(MapKey_1.default, {}), (0, jsx_runtime_1.jsx)("div", { ref: cells, className: "sandbox-cycle", "data-sandbox-cycle": "", onPointerDown: (event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    scrub(event);
                }, onPointerMove: (event) => {
                    if (event.currentTarget.hasPointerCapture(event.pointerId))
                        scrub(event);
                }, children: cosmology_1.ACT_SPANS.map((act) => {
                    const here = f >= act.from && f < act.to;
                    return ((0, jsx_runtime_1.jsxs)("span", { className: here ? 'sandbox-phase sandbox-phase-here' : 'sandbox-phase', "data-sandbox-phase": act.id, children: [act.name, here && (0, jsx_runtime_1.jsx)("span", { className: "sandbox-mark", style: { width: `${((f - act.from) / (act.to - act.from)) * 100}%` } })] }, act.id));
                }) })] }));
}
/** Card 1: the slider runs in powers of ten of world time a real second; a drag this close to a rung lands on it. */
const SNAP = 0.15;
/** RUNNING short of ASKED by more than this share: amber. */
const SHORT = 0.95;
/** The frame budget AUTO's governor holds to (`governor.ts`, sim.ts's `AUTO.over`), in ms. */
const BUDGET_MS = 8;
/**
 * Card 1, THE SPEED SELECTOR (LIFE-LAYER.md §14.1, Luke's Q12: "the time you want to go at vs the simulation time the computer
 * is being able to do"), one slim run of the strip: ASKED, a slider in powers of ten of world time a real second from REAL TIME
 * through the rungs to LIVE (its tick, where the shared pace is now, moving as the acts change) and on to x1M of it; RUNNING,
 * the world time actually advanced a second (measured in the sky, amber when short of ASKED); FRAME, a frame's ms against the
 * budget; and how far from LIVE you are, before [ NOW ]. Words and plain lines only.
 */
function SpeedBar({ sandbox, real, minutes, round }) {
    const meters = (0, react_1.useSyncExternalStore)(runtime_1.subscribeToMeters, runtime_1.backdropMeters, runtime_1.serverMeters);
    const clock = sandbox.clock;
    const sim = (0, sandbox_1.simNow)(clock, real);
    // LIVE's pace here; where there are no years (POINT B's stillness), the long aeon's (so the multiples above it still mean something).
    const live = (0, sandbox_1.livePace)(sim, minutes) || (fate_1.YEARS_PER_CYCLE * time_scale_1.YEAR_S) / ((0, sandbox_1.cycleMs)(minutes) / 1000);
    const rungs = (0, sandbox_1.rungsAt)(live);
    const lo = Math.log10(sandbox_1.PACES[0].pace);
    const hi = Math.log10(live * sandbox_1.SPEEDS[sandbox_1.SPEEDS.length - 1]);
    const paused = clock.own && clock.paused;
    const set = clock.own ? (clock.pace > 0 ? clock.pace : live * clock.speed) : live;
    const at = Math.max(lo, Math.min(hi, Math.log10(set)));
    const share = (v) => `${(((v - lo) / (hi - lo)) * 100).toFixed(2)}%`;
    const asked = (0, sandbox_1.askedPace)(clock, real, minutes);
    const speed = (0, sandbox_1.speedNow)(clock, real);
    const word = !clock.own ? 'THE SHARED MOMENT' : round ? `WATCHING ${(0, sandbox_1.speedWord)(speed)}` : clock.pace > 0 ? (0, sandbox_1.paceWords)(clock.pace) : clock.speed === 1 ? 'LIVE' : (0, sandbox_1.speedWord)(clock.speed);
    const of = (id) => meters.find((meter) => meter.id === id)?.value;
    const measured = of('pace-running');
    const running = paused ? 0 : clock.own && clock.pace > 0 && measured !== undefined ? measured : asked;
    const short = !paused && running < asked * SHORT;
    const frame = of('frame-ms');
    /** The slider moved to `v` (a power of ten): the nearest rung if close, then that pace, or above LIVE its nearest multiple. */
    const choose = (v) => {
        const near = rungs.reduce((best, each) => (Math.abs(Math.log10(each) - v) < Math.abs(Math.log10(best) - v) ? each : best), rungs[0]);
        take(Math.abs(Math.log10(near) - v) < SNAP ? near : 10 ** v, live, minutes);
    };
    /** The arrow keys go rung to rung. */
    const step = (by) => {
        const here = rungs.findIndex((each) => Math.log10(each) >= at - 1e-6);
        const next = rungs[Math.max(0, Math.min(rungs.length - 1, (here < 0 ? rungs.length - 1 : here) + by))];
        choose(Math.log10(next));
    };
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("span", { className: "text-ink-bar", children: "ASKED" }), (0, jsx_runtime_1.jsxs)("span", { className: "sandbox-speed", "data-sandbox-speedbar": "", children: [(0, jsx_runtime_1.jsx)("input", { type: "range", className: "sandbox-pace", min: lo, max: hi, step: "any", value: at, onChange: (event) => choose(Number(event.currentTarget.value)), onKeyDown: (event) => {
                            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'ArrowUp' && event.key !== 'ArrowDown')
                                return;
                            event.preventDefault();
                            step(event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 1);
                        }, "aria-label": "ASKED: WORLD TIME A SECOND", "aria-valuetext": word, "data-sandbox-pace": "", "data-live-at": Math.log10(live), "data-explain": "HOW FAST YOUR OWN COPY OF TIME RUNS: FROM REAL TIME, THROUGH MINUTES, HOURS, DAYS AND YEARS, TO LIVE (THE TICK, WHERE EVERYONE ELSE IS) AND UP TO A MILLION TIMES LIVE. THE ARROW KEYS GO RUNG TO RUNG" }), (0, jsx_runtime_1.jsx)("span", { className: "sandbox-live-tick", style: { left: share(Math.max(lo, Math.log10(live))) }, "data-sandbox-live-tick": "" })] }), (0, jsx_runtime_1.jsx)("span", { className: "sandbox-word sandbox-asked text-ink-bar", "data-sandbox-speed": "", children: word }), (0, jsx_runtime_1.jsxs)("span", { className: `sandbox-word sandbox-running ${short ? 'sandbox-short' : 'text-ink-bar'}`, "data-sandbox-running": "", "data-short": short ? 'true' : 'false', "data-explain": "THE WORLD TIME THE MACHINE ACTUALLY MANAGES EACH SECOND. AMBER WHEN IT FALLS SHORT OF WHAT YOU ASKED", children: ["RUNNING ", paused ? 'PAUSED' : (0, cosmology_1.measuresAt)((0, cycle_1.cycleAt)(sim, minutes).f).rate ? (0, sandbox_1.paceWords)(running) : cosmology_1.NO_MEASURE] }), (0, jsx_runtime_1.jsxs)("span", { className: "text-ink-bar", "data-sandbox-frame": "", "data-explain": `WHAT EACH PICTURE TAKES TO MAKE, AGAINST THE ${BUDGET_MS} MS THE SKY AIMS TO STAY UNDER`, children: ["FRAME ", frame === undefined ? '-' : frame.toFixed(1), " / ", BUDGET_MS, " MS", (0, jsx_runtime_1.jsx)("span", { className: "sandbox-frame-bar", "data-over": frame !== undefined && frame > BUDGET_MS ? 'true' : 'false', children: (0, jsx_runtime_1.jsx)("span", { style: { width: `${Math.min(100, ((frame ?? 0) / (2 * BUDGET_MS)) * 100).toFixed(0)}%` } }) })] }), (0, jsx_runtime_1.jsx)("span", { className: "sandbox-word sandbox-behind text-ink-bar", "data-sandbox-behind": "", children: (0, sandbox_1.behindWords)(clock, real, minutes).replace(/ BEHIND$/, ' BEHIND LIVE').replace(/ AHEAD$/, ' AHEAD OF LIVE') })] }));
}
