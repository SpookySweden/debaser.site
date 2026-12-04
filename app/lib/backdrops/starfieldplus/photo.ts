/**
 * STARFIELDPLUS-2 step 6, PHOTO (Luke, 2026-11-30: "Yes, a later session adds it (Recommended)"): a still of the sky saved as
 * a PNG, the size of the screen, dots kept square, without the windows. It copies the sky's own canvas as it is shown (the
 * theme's ground included) onto the sky's black, and hands the file to the browser's downloads. Nothing is sent anywhere.
 *
 * Swappable (`photographer`) so the checks can prove the key without a browser.
 */

import { saveInApp } from '../../shell/bridge';

/** Two quick presses, or the page's copy and a fullscreen copy hearing the same key, make one file. */
let lastShot = 0;

const stamp = (now: Date) => {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}${two(now.getSeconds())}`;
};

function save(): void {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-backdrop-scene="starfieldplus"] canvas');
  if (canvas === null) return;
  const cell = Number(canvas.dataset.cell) || 1;
  const picture = document.createElement('canvas');
  picture.width = Math.min(canvas.width * cell, window.innerWidth);
  picture.height = Math.min(canvas.height * cell, window.innerHeight);
  const context = picture.getContext('2d');
  if (context === null) return;
  // Where the sky's canvas is bare, the page shows the black behind it: the picture has it too.
  const black = getComputedStyle(document.documentElement).getPropertyValue('--dye-black').trim();
  if (black !== '') {
    context.fillStyle = black;
    context.fillRect(0, 0, picture.width, picture.height);
  }
  context.imageSmoothingEnabled = false;
  context.drawImage(canvas, 0, 0, canvas.width * cell, canvas.height * cell);
  picture.toBlob((blob) => {
    if (blob === null) return;
    if (saveInApp(blob, `debaser-sky-${stamp(new Date())}.png`)) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `debaser-sky-${stamp(new Date())}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }, 'image/png');
}

function take(): void {
  const now = Date.now();
  if (now - lastShot < 800) return;
  lastShot = now;
  // A moment later, so the frame on the canvas is this one (a still sky paints right after the key).
  setTimeout(save, 50);
}

export const photographer: { current: (() => void) | null } = { current: typeof document === 'undefined' ? null : take };
