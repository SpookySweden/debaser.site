/** THE WEB IN DEPTH: room for its helper's sums, one piece used again and again by whichever is at work (the gathering, then the grains): else each would leave as much behind it as the web itself. */
let room = new ArrayBuffer(0);
export function roomFor(bytes: number): ArrayBuffer {
  if (room.byteLength < bytes) room = new ArrayBuffer(bytes);
  return room;
}
