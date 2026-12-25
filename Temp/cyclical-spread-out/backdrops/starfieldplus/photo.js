"use strict";
/**
 * STARFIELDPLUS-2 step 6, PHOTO (Luke, 2026-11-30: "Yes, a later session adds it (Recommended)"): a still of the sky saved as
 * a PNG, the size of the screen, dots kept square, without the windows. It copies the sky's own canvas as it is shown (the
 * theme's ground included) onto the sky's black, and hands the file to the browser's downloads. Nothing is sent anywhere.
 *
 * Since STARFIELD DESCENT push 2 the sky may be drawn on a thread of its own (`../backdrop.worker.ts`), where there is no page:
 * the page sends what only it knows with the key (`shotHere`), the thread makes the same picture from its own canvas
 * (`pictureOf`) and posts the file back, and the page saves it (`savePicture`) exactly as it saves its own.
 *
 * Swappable (`photographer`) so the checks can prove the key without a browser.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.photographer = void 0;
exports.shutter = shutter;
exports.savePicture = savePicture;
exports.shotHere = shotHere;
exports.pictureOf = pictureOf;
const bridge_1 = require("../../shell/bridge");
/** Two quick presses, or the page's copy and a fullscreen copy hearing the same key, make one file. */
let lastShot = 0;
/** True when a picture may be taken now (and counts it as taken). */
function shutter() {
    const now = Date.now();
    if (now - lastShot < 800)
        return false;
    lastShot = now;
    return true;
}
const stamp = (now) => {
    const two = (n) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}${two(now.getSeconds())}`;
};
/** The page's half (main thread only): the file into the app's own save (the phone's Downloads), else the browser's downloads. */
function savePicture(blob) {
    if ((0, bridge_1.saveInApp)(blob, `debaser-sky-${stamp(new Date())}.png`))
        return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `debaser-sky-${stamp(new Date())}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
/** For a sky drawn on a thread: what the page sends with the key, for a grid of w by h cells. */
function shotHere(cell, w, h) {
    return {
        cell,
        width: Math.min(w * cell, window.innerWidth),
        height: Math.min(h * cell, window.innerHeight),
        black: getComputedStyle(document.documentElement).getPropertyValue('--dye-black').trim(),
    };
}
/** The thread's half: the same picture as `save` makes, from the thread's own canvas, as a PNG file. */
function pictureOf(canvas, shot) {
    const picture = new OffscreenCanvas(shot.width, shot.height);
    const context = picture.getContext('2d');
    if (context === null)
        return null;
    if (shot.black !== '') {
        context.fillStyle = shot.black;
        context.fillRect(0, 0, picture.width, picture.height);
    }
    context.imageSmoothingEnabled = false;
    context.drawImage(canvas, 0, 0, canvas.width * shot.cell, canvas.height * shot.cell);
    return picture.convertToBlob({ type: 'image/png' });
}
function save() {
    const canvas = document.querySelector('[data-backdrop-scene="starfieldplus"] canvas');
    if (canvas === null)
        return;
    const cell = Number(canvas.dataset.cell) || 1;
    const picture = document.createElement('canvas');
    picture.width = Math.min(canvas.width * cell, window.innerWidth);
    picture.height = Math.min(canvas.height * cell, window.innerHeight);
    const context = picture.getContext('2d');
    if (context === null)
        return;
    // Where the sky's canvas is bare, the page shows the black behind it: the picture has it too.
    const black = getComputedStyle(document.documentElement).getPropertyValue('--dye-black').trim();
    if (black !== '') {
        context.fillStyle = black;
        context.fillRect(0, 0, picture.width, picture.height);
    }
    context.imageSmoothingEnabled = false;
    context.drawImage(canvas, 0, 0, canvas.width * cell, canvas.height * cell);
    picture.toBlob((blob) => {
        if (blob !== null)
            savePicture(blob);
    }, 'image/png');
}
function take() {
    if (!shutter())
        return;
    // A moment later, so the frame on the canvas is this one (a still sky paints right after the key).
    setTimeout(save, 50);
}
exports.photographer = { current: typeof document === 'undefined' ? null : take };
