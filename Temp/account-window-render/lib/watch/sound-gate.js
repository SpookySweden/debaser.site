"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.soundWaiting = soundWaiting;
exports.soundAllowed = soundAllowed;
exports.subscribeSoundGate = subscribeSoundGate;
exports.everPressed = everPressed;
exports.soundJustCame = soundJustCame;
exports.soundRefused = soundRefused;
exports.noticePress = noticePress;
exports.askForSound = askForSound;
/** A press that opened the gate counts as only that for this long: the same press's click must not also turn a mute. */
const UNLOCK_PRESS_MS = 600;
/** Events the browser counts as a press once they are through (a mouse's has counted since its button went down). */
const PRESS_EVENTS = ['pointerup', 'touchend', 'keydown'];
let state = 'unknown';
let openedAt = Number.NEGATIVE_INFINITY;
let asked = false;
let unhook = null;
const listeners = new Set();
function set(next) {
    if (state === next)
        return;
    state = next;
    for (const listener of listeners)
        listener();
}
function soundWaiting() {
    return state === 'waiting';
}
/** The browser has already said this page may start sound. */
function soundAllowed() {
    return state === 'open';
}
function subscribeSoundGate(listener) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
/** The page has been pressed since it loaded. A browser that cannot say is taken as pressed (today's behaviour there). */
function everPressed() {
    if (typeof navigator === 'undefined')
        return true;
    return navigator.userActivation?.hasBeenActive ?? true;
}
/** The press just now was the one that brought the sound: it is not also a press on whatever it landed on. */
function soundJustCame() {
    return performance.now() - openedAt < UNLOCK_PRESS_MS;
}
function open() {
    unhook?.();
    unhook = null;
    if (state === 'waiting')
        openedAt = performance.now();
    set('open');
}
/** A start was turned down on an unpressed page: hold the sound until the next press of anything. */
function soundRefused() {
    if (typeof window === 'undefined' || state === 'waiting' || everPressed())
        return;
    const pressed = (event) => {
        if (event instanceof KeyboardEvent && event.key === 'Escape')
            return;
        if (navigator.userActivation && !navigator.userActivation.isActive)
            return;
        open();
    };
    for (const type of PRESS_EVENTS)
        window.addEventListener(type, pressed, true);
    unhook = () => {
        for (const type of PRESS_EVENTS)
            window.removeEventListener(type, pressed, true);
    };
    set('waiting');
}
/** A press inside an outside player's own frame never reaches this page's listeners, but the browser counts it: ask it. */
function noticePress() {
    if (state === 'waiting' && typeof navigator !== 'undefined' && navigator.userActivation?.hasBeenActive)
        open();
}
/** A hundredth of a second of silence (8 kHz, 8-bit mono WAV). */
function silence() {
    const samples = 80;
    const bytes = new Uint8Array(44 + samples);
    const view = new DataView(bytes.buffer);
    const word = (at, text) => {
        for (let i = 0; i < text.length; i += 1)
            bytes[at + i] = text.charCodeAt(i);
    };
    word(0, 'RIFF');
    view.setUint32(4, 36 + samples, true);
    word(8, 'WAVE');
    word(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, 8000, true);
    view.setUint32(28, 8000, true);
    view.setUint16(32, 1, true);
    view.setUint16(34, 8, true);
    word(36, 'data');
    view.setUint32(40, samples, true);
    bytes.fill(128, 44);
    return `data:audio/wav;base64,${btoa(String.fromCharCode(...bytes))}`;
}
/**
 * Asks the browser, once, whether this page may start sound: a moment of silence on an element of its own. No room player is
 * touched and no press is made up. A page already pressed is not asked.
 */
function askForSound() {
    if (typeof window === 'undefined' || asked || state !== 'unknown')
        return;
    asked = true;
    if (everPressed()) {
        set('open');
        return;
    }
    const probe = new Audio(silence());
    void probe.play().then(() => {
        probe.pause();
        if (state === 'unknown')
            set('open');
    }, (error) => {
        if (error instanceof Error && error.name === 'NotAllowedError')
            soundRefused();
    });
}
