/** THE WEB IN DEPTH: room for its helper's sums, one piece used again and again by whichever is at work (the gathering, then the grains): else each would leave as much behind it as the web itself. */
let room = new ArrayBuffer(0);
export function roomFor(bytes: number): ArrayBuffer {
  if (room.byteLength < bytes) room = new ArrayBuffer(bytes);
  return room;
}
/**
 * WHAT A THREAD HAS LET GO IS GONE NOW, and not when the browser next comes by: a helper that rests makes nothing new, so nobody clears up after it, and a kernel of 200 MB lay about for ten to thirty seconds after it was given back, beside the next one (read every second in
 * Chrome). So more room is asked for than there can be: before a browser says no it looks through all it has, there and then (some 12 milliseconds in a helper; one that says no at once clears up as it always did). Were it ever granted: nobody writes in it, so it takes none.
 */
export function cleared(): void {
  try {
    void new ArrayBuffer(NONE_HAS).byteLength;
  } catch {
    // (As it should be.)
  }
}
const NONE_HAS = 30e9;
