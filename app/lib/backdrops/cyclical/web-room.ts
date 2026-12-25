/** THE WEB IN DEPTH: room for its helper's sums, one piece used again and again by whichever is at work (the gathering, then the grains): else each would leave as much behind it as the web itself. */
let room = new ArrayBuffer(0);
export function roomFor(bytes: number): ArrayBuffer {
  if (room.byteLength < bytes) room = new ArrayBuffer(bytes);
  return room;
}
/**
 * WHAT A THREAD HAS LET GO IS GONE NOW, and not when the browser next comes by: a helper that rests makes nothing new, so nobody clears up after it, and a kernel of 200 MB lay about for ten seconds and more after it was given back (measured in Chrome). Asking for a large room,
 * which nobody ever writes in and which so takes none, makes it look through what there is. That takes a helper some milliseconds.
 */
export function cleared(): void {
  try {
    void new ArrayBuffer(NUDGE).byteLength;
  } catch {
    // (None to be had: then it clears up by itself.)
  }
}
const NUDGE = 128e6;
