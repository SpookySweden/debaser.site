'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = Aquarium;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const settings_slot_1 = require("../lib/aquarium/settings-slot");
const sim_1 = require("../lib/aquarium/sim");
const runtime_1 = require("../lib/backdrops/runtime");
const theme_1 = require("../lib/backdrops/theme");
const backdrop_slot_1 = require("../lib/ui/backdrop-slot");
/**
 * The AQUARIUM background (Luke, 2026-11-15): the Windows 98 Underwater screensaver's sea behind the site window. Coral banks in
 * the two bottom corners, fish crossing at their own speeds and depths, bubbles rising off the coral - and everything about it
 * a knob in the AQUARIUM window (SPEC-aquarium-settings.md, `./AquariumSettingsWindow.tsx`).
 *
 * The pictures are Microsoft's own, cut out of a recording of the screensaver (`assets/aquarium/README.txt`); Luke made them an
 * exception to the hand-drawn rule (.claude/rules/core.md, Asset Rules). Code draws nothing here: it moves, flips, sizes and
 * tints those pictures, which is motion and colour, not artwork.
 *
 * Drawn once in `layout.tsx`, fixed under everything (`.aquarium`, globals.css), and only while AQUARIUM is the chosen background.
 * It is drawn in the browser only - the server cannot know a reader chose TILE - and the sea's black is laid down by the
 * stylesheet before then, from the boot script's `data-backdrop`, so nothing flashes.
 *
 * Where everything is comes from one small simulation (`../lib/aquarium/sim.ts`), stepped fifteen times a second - whole frames,
 * never eased (docs/design.md, Feel) - from a single `requestAnimationFrame` loop that writes each picture's place straight to
 * its element. Nothing about a fish's place is React state, so a swimming sea re-renders nothing. The loop stops while the tab
 * is hidden; under `prefers-reduced-motion` it never starts, and the fish, bubbles and food are not drawn at all (the coral, the
 * tint and the light stay).
 */
/** How often the sea moves on: the screensaver's own stepped look. */
const TICK = 1 / 15;
const art = (file) => `/assets/aquarium/${file}`;
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
function subscribeToReducedMotion(listener) {
    const query = window.matchMedia(REDUCED_MOTION);
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
}
const reducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;
/** How strongly the tint shows at a setting: never so thick the fish can't be seen. */
const tintOpacity = (tint) => (tint / 100) * 0.6;
/** A fish's picture: its strip stepped through by CSS, mirrored by the loop when it faces the other way. */
function fishStyles(plan, settings, n) {
    const w = plan.species.w * plan.scale;
    const h = plan.species.h * plan.scale;
    return {
        box: {
            width: w,
            height: h,
            // Each fish a different way round the colours.
            ...(settings.rainbow ? { animationDuration: `${6 / settings.time}s`, animationDelay: `${-((n * 0.7) % 6)}s` } : {}),
        },
        sprite: {
            backgroundImage: `url(${art(plan.species.file)})`,
            backgroundSize: `${plan.species.frames * w}px ${h}px`,
            '--aquarium-strip': `${-plan.species.frames * w}px`,
            animationDuration: `${plan.species.frames / (settings.flap * settings.time)}s`,
            animationTimingFunction: `steps(${plan.species.frames})`,
        },
    };
}
function Sea({ settings, giant, hidden, still, stage }) {
    const [screen, setScreen] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => {
        const measure = () => setScreen({ w: window.innerWidth, h: window.innerHeight });
        measure();
        window.addEventListener('resize', measure);
        return () => window.removeEventListener('resize', measure);
    }, []);
    const plan = (0, react_1.useMemo)(() => (0, sim_1.fishPlan)(settings, giant), [settings, giant]);
    const world = settings.tiny ? sim_1.TINY_TANK : screen;
    // Bubbles and food are shown at the size the screensaver showed them; in the tiny tank, at half that, like everything else.
    const small = settings.tiny ? 1 : 2;
    const coral = settings.tiny ? 1 : settings.coralSize;
    // The theme's water while THEME is on. A new theme gives `settings` anew, so this is read again then.
    const sea = (0, theme_1.aquariumSeaVariable)((0, theme_1.currentThemeId)(), settings[theme_1.THEME_KEY] === true);
    const tank = (0, react_1.useRef)(null);
    const fishEls = (0, react_1.useRef)([]);
    const spriteEls = (0, react_1.useRef)([]);
    const streamEls = (0, react_1.useRef)([]);
    const bubbleEls = (0, react_1.useRef)([]);
    const pelletEls = (0, react_1.useRef)([]);
    const tintEl = (0, react_1.useRef)(null);
    const darkEl = (0, react_1.useRef)(null);
    const sim = (0, react_1.useRef)(null);
    /** What the loop reads: the newest settings, plan and sea size, without the loop restarting for every knob. */
    const now = (0, react_1.useRef)({ settings, plan, world, small, coral });
    (0, react_1.useEffect)(() => {
        now.current = { settings, plan, world, small, coral };
    });
    // The pointer is only watched while a knob that uses it is on.
    const watchesPointer = !still && (settings.pointer !== 'ignore' || settings.wake);
    // (The shared watcher also plays the GHOST POINTER while the real one rests: `pointerNow`, in the loop.)
    (0, react_1.useEffect)(() => (watchesPointer ? (0, runtime_1.watchPointer)() : undefined), [watchesPointer]);
    /** A place on the screen as a place in the sea, which may be flipped, mirrored or shrunk into its tank. Null when outside it. */
    const toSea = (x, y, inside) => {
        const box = tank.current?.getBoundingClientRect();
        const { settings: s, world: size } = now.current;
        if (box === undefined || size === null)
            return null;
        let seaX = x - box.left;
        let seaY = y - box.top;
        if (inside && (seaX < 0 || seaY < 0 || seaX > size.w || seaY > size.h))
            return null;
        if (s.mirror)
            seaX = size.w - seaX;
        if (s.upsideDown)
            seaY = size.h - seaY;
        return { x: seaX, y: seaY };
    };
    // A click on the bare sea - the desk round the site window, never anything on the page - drops food or lets out bubbles.
    const takesClicks = !still && (settings.feed || settings.clickBubbles);
    (0, react_1.useEffect)(() => {
        if (!takesClicks)
            return;
        const press = (event) => {
            if (event.button !== 0 || !(event.target instanceof Element))
                return;
            // On a stage (round a fullscreen picture) the bare sea is the picture's surround.
            if (stage ? event.target.closest('[data-backdrop-press]') === null || event.target.closest('[data-backdrop-solid]') !== null : !(0, runtime_1.onBareBackground)(event.target))
                return;
            const spot = toSea(event.clientX, event.clientY, true);
            if (spot === null || sim.current === null)
                return;
            if (now.current.settings.feed)
                (0, sim_1.dropPellet)(sim.current, spot.x, spot.y);
            if (now.current.settings.clickBubbles)
                (0, sim_1.burstBubbles)(sim.current, spot.x, spot.y, Math.random);
        };
        document.addEventListener('pointerdown', press);
        return () => document.removeEventListener('pointerdown', press);
        // (`toSea` reads refs only, so it is not something to re-run for.)
    }, [takesClicks, stage]);
    // The one loop.
    (0, react_1.useEffect)(() => {
        if (hidden || still)
            return;
        if (sim.current === null)
            sim.current = (0, sim_1.newSim)();
        const state = sim.current;
        let frame = 0;
        let last = performance.now();
        let owed = 0;
        let ticks = 0;
        let covered = false;
        let stepped = 0;
        let reported = last;
        const place = (el, x, y, opacity) => {
            if (el === null || el === undefined)
                return;
            el.style.opacity = String(opacity);
            if (opacity > 0)
                el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        };
        const draw = () => {
            const { settings: s, plan: fish, world: size, small: bubbleScale, coral: coralScale } = now.current;
            if (size === null)
                return;
            for (let n = 0; n < fish.length; n += 1) {
                const el = fishEls.current[n];
                const body = state.fish[n];
                if (el === null || el === undefined || body === undefined)
                    continue;
                if (body.wait > 0) {
                    el.style.visibility = 'hidden';
                    continue;
                }
                const w = fish[n].species.w * fish[n].scale;
                const h = fish[n].species.h * fish[n].scale;
                el.style.visibility = 'visible';
                el.style.transform = `translate(${Math.round(body.x - w / 2)}px, ${Math.round(body.y - h / 2)}px)`;
                const sprite = spriteEls.current[n];
                if (sprite !== null && sprite !== undefined)
                    sprite.style.transform = body.face === fish[n].species.faces ? '' : 'scaleX(-1)';
            }
            const current = (0, sim_1.currentOf)(s);
            const path = bubbleScale / 2;
            /** How far the current has carried a bubble that is `age` of the way through its loop. */
            const carried = (age) => (current * age * sim_1.BUBBLE_LOOP) / s.bubbleSpeed;
            sim_1.BUBBLE_STREAMS.forEach((stream, side) => {
                const on = stream.side === 'left' ? s.coralLeft : s.coralRight;
                for (let n = 0; n < s.bubbles; n += 1) {
                    const bubble = (0, sim_1.streamBubble)(state.t, n, s.bubbleSpeed);
                    const at = (0, sim_1.bubbleAt)(bubble.age);
                    const width = (bubble.big ? 7 : 5) * bubbleScale;
                    const along = (stream.x + bubble.offset) * coralScale;
                    const x = (stream.side === 'left' ? along : size.w - along - width) + at.dx * path + carried(Math.max(0, bubble.age));
                    // Off the coral while it is there; off the sea floor when it has been switched off.
                    const y = size.h - (on ? stream.y * coralScale : 0) - width + at.dy * path;
                    place(streamEls.current[side * 8 + n], x, y, at.opacity);
                }
            });
            for (let n = 0; n < sim_1.MOST_BUBBLES; n += 1) {
                const bubble = state.bubbles[n];
                if (bubble === undefined) {
                    place(bubbleEls.current[n], 0, 0, 0);
                    continue;
                }
                const age = ((state.t - bubble.born) * s.bubbleSpeed) / sim_1.BUBBLE_LOOP;
                const at = (0, sim_1.bubbleAt)(age);
                const el = bubbleEls.current[n];
                if (el !== null && el !== undefined) {
                    const width = (bubble.big ? 7 : 5) * bubbleScale;
                    el.style.width = `${width}px`;
                    el.style.height = `${width}px`;
                }
                place(el, bubble.x + at.dx * path + carried(age), bubble.y + at.dy * path, at.opacity);
            }
            for (let n = 0; n < sim_1.MOST_PELLETS; n += 1) {
                const pellet = state.pellets[n];
                if (pellet === undefined)
                    place(pelletEls.current[n], 0, 0, 0);
                else
                    place(pelletEls.current[n], pellet.x - (3 * bubbleScale) / 2, pellet.y - (3 * bubbleScale) / 2, 1);
            }
            // The two overlays the loop owns while their knob is on (they are keyed on it, so React takes them back after).
            if (s.disco && tintEl.current !== null) {
                tintEl.current.style.filter = `hue-rotate(${(0, sim_1.discoHue)(state.t)}deg)`;
                tintEl.current.style.opacity = String(tintOpacity(Math.max(35, s.tint)));
            }
            if (s.dayNight && darkEl.current !== null) {
                darkEl.current.style.opacity = (1 - (s.light / 100) * (1 - 0.6 * (0, sim_1.nightAt)(s, state.t))).toFixed(3);
            }
        };
        const tick = (time) => {
            frame = requestAnimationFrame(tick);
            // A stall (a busy page, a tab just back) is not caught up on: the fish carry on from where they were.
            owed += Math.min(0.2, (time - last) / 1000);
            last = time;
            if (owed < TICK)
                return;
            const steps = Math.min(2, Math.floor(owed / TICK));
            owed = Math.min(TICK, owed - steps * TICK);
            const { settings: s, plan: fish, world: size } = now.current;
            if (size === null)
                return;
            // In the TINY TANK the fish only mind a pointer that is over the tank.
            // Nothing of the sea shows while the site window fills the screen: it rests until there is something to see.
            ticks += 1;
            if (ticks % 15 === 1)
                covered = !stage && (0, runtime_1.backgroundCovered)();
            if (covered)
                return;
            const real = s.pointer !== 'ignore' || s.wake ? (0, runtime_1.pointerNow)() : null;
            const at = real === null ? null : toSea(real.x, real.y, s.tiny);
            for (let n = 0; n < steps; n += 1)
                (0, sim_1.stepSim)(state, fish, s, { w: size.w, h: size.h, pointer: at }, TICK * s.time, Math.random);
            draw();
            // What the sea says about itself, for the window's live strips: twice a second.
            stepped += steps;
            if (time - reported >= 500) {
                const inView = state.fish.filter((body, n) => body.wait <= 0 && fish[n] !== undefined && body.x > 0 && body.x < size.w).length;
                (0, runtime_1.setBackdropMeters)([
                    { id: 'fish', label: 'FISH IN VIEW', value: inView, most: Math.max(1, fish.length) },
                    { id: 'steps', label: 'STEPS A SECOND', value: (stepped * 1000) / (time - reported), most: 15 },
                ]);
                stepped = 0;
                reported = time;
            }
        };
        frame = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(frame);
            (0, runtime_1.setBackdropMeters)([]);
        };
        // (The loop reads everything else through `now`.)
    }, [hidden, still, stage]);
    const flipped = settings.mirror || settings.upsideDown;
    return ((0, jsx_runtime_1.jsx)("div", { "aria-hidden": "true", className: stage ? 'aquarium-stage backdrop-stage' : 'aquarium z-backdrop', "data-aquarium": hidden ? 'paused' : still ? 'still' : 'on', "data-aquarium-fish-count": still ? 0 : plan.length, children: (0, jsx_runtime_1.jsxs)("div", { ref: tank, className: settings.tiny ? 'aquarium-tank aquarium-tank-tiny' : 'aquarium-tank', style: flipped ? { transform: `scale(${settings.mirror ? -1 : 1}, ${settings.upsideDown ? -1 : 1})` } : undefined, children: [(0, jsx_runtime_1.jsxs)("div", { className: settings.tide && !still ? 'aquarium-water aquarium-tide' : 'aquarium-water', style: { animationDuration: `${16 / settings.time}s` }, children: [settings.coralLeft ? (
                        // eslint-disable-next-line @next/next/no-img-element -- pixel art at a whole-number zoom; the optimiser would resample it
                        (0, jsx_runtime_1.jsx)("img", { src: art('coral-left.png'), alt: "", className: "aquarium-still left-0", width: 216 * coral, height: 208 * coral })) : null, settings.coralRight ? (
                        // eslint-disable-next-line @next/next/no-img-element -- as above
                        (0, jsx_runtime_1.jsx)("img", { src: art('coral-right.png'), alt: "", className: "aquarium-still right-0", width: 178 * coral, height: 141 * coral })) : null, still
                            ? null
                            : plan.map((fish, n) => {
                                const styles = fishStyles(fish, settings, n);
                                return ((0, jsx_runtime_1.jsx)("div", { ref: (el) => {
                                        fishEls.current[n] = el;
                                    }, className: settings.rainbow ? 'aquarium-fish aquarium-rainbow' : 'aquarium-fish', style: styles.box, "data-aquarium-fish": fish.species.id, children: (0, jsx_runtime_1.jsx)("div", { ref: (el) => {
                                            spriteEls.current[n] = el;
                                        }, className: "aquarium-sprite", style: styles.sprite }) }, n));
                            }), still
                            ? null
                            : sim_1.BUBBLE_STREAMS.map((stream, side) => Array.from({ length: settings.bubbles }, (_, n) => ((0, jsx_runtime_1.jsx)("div", { ref: (el) => {
                                    streamEls.current[side * 8 + n] = el;
                                }, className: "aquarium-bubble", style: { width: (n % 2 === 0 ? 7 : 5) * small, height: (n % 2 === 0 ? 7 : 5) * small, backgroundImage: `url(${art(n % 2 === 0 ? 'bubble-big.png' : 'bubble-small.png')})` } }, `${stream.side}-${n}`)))), still
                            ? null
                            : Array.from({ length: sim_1.MOST_BUBBLES }, (_, n) => ((0, jsx_runtime_1.jsx)("div", { ref: (el) => {
                                    bubbleEls.current[n] = el;
                                }, className: "aquarium-bubble", style: { backgroundImage: `url(${art('bubble-small.png')})` }, "data-aquarium-bubble": "loose" }, `loose-${n}`))), still
                            ? null
                            : Array.from({ length: sim_1.MOST_PELLETS }, (_, n) => ((0, jsx_runtime_1.jsx)("div", { ref: (el) => {
                                    pelletEls.current[n] = el;
                                }, className: "aquarium-bubble", style: { width: 3 * small, height: 3 * small, backgroundImage: `url(${art('pellet.png')})` }, "data-aquarium-pellet": "" }, `pellet-${n}`)))] }), (0, jsx_runtime_1.jsx)("div", { ref: tintEl, className: "aquarium-tint", 
                    // While THEME is on the water is the theme's own dye (its CSS variable), not Royal Blue turned round the wheel.
                    style: { opacity: tintOpacity(settings.tint), filter: `hue-rotate(${settings.tintHue}deg)`, ...(sea === null ? {} : { backgroundColor: `var(${sea})` }) } }, settings.disco ? 'disco' : 'tint'), settings.murk > 0 ? (0, jsx_runtime_1.jsx)("div", { className: "aquarium-murk-blur", style: { backdropFilter: `blur(${((settings.murk / 100) * 3).toFixed(1)}px)` } }) : null, settings.murk > 0 ? (0, jsx_runtime_1.jsx)("div", { className: "aquarium-murk-haze", style: { opacity: (settings.murk / 100) * 0.35 } }) : null, (0, jsx_runtime_1.jsx)("div", { ref: darkEl, className: "aquarium-dark", style: { opacity: 1 - settings.light / 100 } }, settings.dayNight ? 'cycle' : 'light')] }) }));
}
/**
 * `stage`: drawn inside the box it is put in (the surround of a fullscreen picture) instead of fixed behind the page; see
 * `./backdrops/Backdrops.tsx`, `StageBackdrop`.
 */
function Aquarium({ stage = false }) {
    // Nothing on the server or while hydrating: the server cannot know what this browser chose.
    const chosen = (0, react_1.useSyncExternalStore)(backdrop_slot_1.subscribeToBackdrop, backdrop_slot_1.backdropState, () => null);
    // The settings this instant: a swaying or bouncing knob moves them several times a second.
    const settings = (0, react_1.useSyncExternalStore)(settings_slot_1.subscribeToLiveAquariumSettings, settings_slot_1.liveAquariumSettings, settings_slot_1.serverAquariumSettings);
    const giant = (0, react_1.useSyncExternalStore)(settings_slot_1.subscribeToAquariumGiant, settings_slot_1.aquariumGiant, settings_slot_1.serverAquariumGiant);
    const still = (0, react_1.useSyncExternalStore)(subscribeToReducedMotion, reducedMotion, () => false);
    const [hidden, setHidden] = (0, react_1.useState)(false);
    (0, react_1.useEffect)(() => {
        const follow = () => setHidden(document.hidden);
        follow();
        document.addEventListener('visibilitychange', follow);
        return () => document.removeEventListener('visibilitychange', follow);
    }, []);
    const on = chosen?.id === 'aquarium';
    (0, react_1.useEffect)(() => (on ? (0, runtime_1.watchLiveValues)('aquarium') : undefined), [on]);
    if (!on)
        return null;
    return (0, jsx_runtime_1.jsx)(Sea, { settings: settings, giant: giant, hidden: hidden, still: still, stage: stage });
}
