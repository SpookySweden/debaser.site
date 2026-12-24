"use strict";
/**
 * Letting the sound graph hear this tab (Luke, 2026-11-16: "both and the button to allow it, if not initially allowed, is
 * small and to the right inside the black of the bar at the bottom"). The page cannot hear a YouTube, Vimeo or Twitch
 * player: their sound never reaches the page's own code. The browser can share the tab's sound with the page if the reader
 * says so, through its own "share this tab" prompt (`getDisplayMedia`). That is all this does:
 *
 * - asked only on the reader's press of `[ HEAR ]`, never by itself; once a visit (a reload ends the browser's share);
 * - the key is drawn only while what is playing can be heard no other way (Luke, 2026-11-29; `needsTab`);
 * - the audio goes to the graph's analyser and nowhere else; the picture the browser insists on sharing with it is
 *   stopped at once and never looked at;
 * - nothing is recorded, kept or sent: the sound is measured in the page while the graph draws, and that is all;
 * - the browser's own "sharing this tab" strip stays up while it is allowed (the page can't remove it): its HIDE folds it
 *   away and its STOP ends the share.
 *
 * Chrome and Edge share a tab's sound; Firefox and Safari share no sound at all, so there the key is never shown.
 *
 * HEAR through the extension (0.9.3; Luke, 2026-11-30: "Yes, build it now"; SPEC-seeing-machine decision 85): with the DEBASER extension
 * 0.9.3 or later in, `[ HEAR ]` asks it first. It hears this tab after the reader presses its toolbar key on this tab once (the first
 * time the browser asks to let it), with no "sharing this tab" strip, and sends this page only how loud each band of pitch is
 * (`tabLevels`), never the sound. While it waits for that press the key says so (`press`); pressed again then, the browser's own share
 * is used instead. Without the extension (or an older one, or a copy that can't) the share is the way, as before.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscribeToTabListen = subscribeToTabListen;
exports.tabListenState = tabListenState;
exports.tabListenServerState = tabListenServerState;
exports.tellTabNeeded = tellTabNeeded;
exports.subscribeToTabNeeded = subscribeToTabNeeded;
exports.tabNeeded = tabNeeded;
exports.tabSound = tabSound;
exports.tabLevels = tabLevels;
exports.canHearTab = canHearTab;
exports.askToHearTab = askToHearTab;
/** While the press is awaited, the extension is told so this often (its worker sleeps after half a minute unheard, and forgets the line). */
const WAIT_MS = 20000;
/** How long the extension has to answer before the browser's share is used instead (short: the share prompt needs the press still fresh). */
const ANSWER_MS = 2000;
const NONE = { stream: null, line: null, levels: null };
let state = { status: canHearTab() ? 'unasked' : 'unsupported', ...NONE };
let waiting = null;
const listeners = new Set();
function set(next) {
    if (state.line !== null && state.line !== next.line)
        state.line.stop();
    if (waiting !== null && next.status !== 'press') {
        clearInterval(waiting);
        waiting = null;
    }
    state = next;
    for (const listener of listeners)
        listener();
}
function subscribeToTabListen(listener) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
}
function tabListenState() {
    return state.status;
}
function tabListenServerState() {
    return 'unsupported';
}
// Which graphs say what is playing can be heard only through the tab: the key is drawn while any of them does.
const needing = new Set();
const needListeners = new Set();
/** A graph says whether it needs the tab (`needsTab` in `sound-graph.ts`); `graph` is whatever stands for that one graph. */
function tellTabNeeded(graph, needed) {
    const was = needing.size > 0;
    if (needed)
        needing.add(graph);
    else
        needing.delete(graph);
    if (was !== needing.size > 0)
        for (const listener of needListeners)
            listener();
}
function subscribeToTabNeeded(listener) {
    needListeners.add(listener);
    return () => void needListeners.delete(listener);
}
function tabNeeded() {
    return needing.size > 0;
}
/** The tab's sound while the reader allows it, or null. */
function tabSound() {
    return state.status === 'allowed' ? state.stream : null;
}
const SILENT = new Uint8Array(128);
/** While the extension hears this tab: its latest levels (128 bands of pitch, each 0 to 255; silence until the first come). Null otherwise. */
function tabLevels() {
    return state.status === 'allowed' && state.line !== null ? (state.levels ?? SILENT) : null;
}
/** Whether this browser can share a tab's sound: Chromium's (Chrome, Edge), which alone carry `userAgentData`. */
function canHearTab() {
    if (typeof navigator === 'undefined')
        return false;
    const devices = navigator.mediaDevices;
    return typeof devices?.getDisplayMedia === 'function' && 'userAgentData' in navigator;
}
/**
 * The browser's prompt, on a press. Chrome offers this tab first (`preferCurrentTab`) with "also share tab audio" on;
 * the reader picks it and presses Share. A share with no sound (the box unticked, another window picked) is let go and
 * counted as refused, so the key stays.
 */
async function askToHearTab(viaExtension) {
    if (!canHearTab() || state.status === 'asking' || state.status === 'allowed')
        return;
    // The extension's press awaited, and [ HEAR ] pressed again: the browser's own share instead.
    if (state.status !== 'press' && viaExtension !== undefined) {
        set({ status: 'asking', ...NONE });
        if (await hearByExtension(viaExtension))
            return;
    }
    await shareTab();
}
/** The extension asked; true when it answered (heard, waiting for the press, or the reader said no), false for the browser's share instead. */
function hearByExtension(make) {
    return new Promise((done) => {
        let answered = false;
        let line = null;
        const finish = (took) => {
            if (answered)
                return;
            answered = true;
            clearTimeout(timer);
            if (!took) {
                line?.stop();
                if (state.status === 'asking')
                    set({ status: 'unasked', ...NONE });
            }
            done(took);
        };
        const timer = setTimeout(() => finish(false), ANSWER_MS);
        const onSaid = (said) => {
            const ours = line !== null && (state.line === line || (state.status === 'asking' && !answered));
            if (!ours)
                return;
            if (said.see === 'levels') {
                // Read by the graph each frame: not told to the key, which only cares whether it hears.
                if (state.status === 'allowed')
                    state = { ...state, levels: said.levels };
                return;
            }
            if (said.on) {
                set({ status: 'allowed', stream: null, line, levels: null });
                return finish(true);
            }
            if (said.why === 'press') {
                set({ status: 'press', stream: null, line, levels: null });
                if (waiting === null)
                    waiting = setInterval(() => state.line?.wait(), WAIT_MS);
                return finish(true);
            }
            if (said.why === 'refused') {
                set({ status: 'refused', ...NONE });
                return finish(true);
            }
            // Ended (the tab went elsewhere), the line gone, or a copy that can't: the key comes back; before any answer, the share instead.
            if (answered)
                set({ status: 'unasked', ...NONE });
            finish(false);
        };
        make(onSaid).then((made) => {
            if (made === null || answered) {
                made?.stop();
                return finish(false);
            }
            line = made;
            made.ask();
        }, () => finish(false));
    });
}
/** The browser's own share prompt. */
async function shareTab() {
    set({ status: 'asking', ...NONE });
    let stream;
    try {
        stream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: { suppressLocalAudioPlayback: false },
            preferCurrentTab: true,
            selfBrowserSurface: 'include',
            systemAudio: 'exclude',
            surfaceSwitching: 'exclude',
        });
    }
    catch {
        set({ status: 'refused', ...NONE });
        return;
    }
    // The picture is never wanted: stopped at once.
    for (const track of stream.getVideoTracks())
        track.stop();
    const audio = stream.getAudioTracks();
    if (audio.length === 0) {
        set({ status: 'refused', ...NONE });
        return;
    }
    const sound = new MediaStream(audio);
    // The browser's STOP, or the tab's share ending any other way: the key comes back.
    audio[0].addEventListener('ended', () => {
        if (state.stream === sound)
            set({ status: 'unasked', ...NONE });
    });
    set({ status: 'allowed', stream: sound, line: null, levels: null });
}
