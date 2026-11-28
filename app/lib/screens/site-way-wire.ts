/**
 * The way THROUGH THE SITE, its small rules with nothing of the browser in them, so the check can ask them on their
 * own (Temp/check-screens.cjs). The connection that uses them is site-way-client.ts; the gateway's header
 * (scripts/host/screens-site-gateway.cjs) writes down the same messages.
 */

export const SITE_KIND = { frame: 1, fullPicture: 2, sound: 3, says: 4, keys: 16, pointer: 17, fullPicturePlease: 18 } as const;
/** 1 byte what it is, 4 bytes its number, 8 bytes when it left the gateway (ms). */
export const SITE_HEADER_BYTES = 13;
/** Frames the decoder may hold before the next is dropped instead (a slow device must not build a queue). */
export const SITE_MOST_DECODING = 3;
/** Sound plays this far behind its arrival, so that 10 ms packets arriving a little unevenly still join up. */
export const SOUND_LEAD_S = 0.04;
/** And sound further ahead than this of what is playing is dropped: never a queue. */
export const SOUND_MOST_AHEAD_S = 0.15;

export type SiteMessage = { kind: number; number: number; leftAt: number; contents: Uint8Array };

/** One binary message from the gateway, or null when it is too short to be one. */
export function readSiteMessage(data: ArrayBuffer): SiteMessage | null {
  if (data.byteLength < SITE_HEADER_BYTES) return null;
  const view = new DataView(data);
  return { kind: view.getUint8(0), number: view.getUint32(1), leftAt: view.getFloat64(5), contents: new Uint8Array(data, SITE_HEADER_BYTES) };
}

/** A picture's or a sound packet's place in time (the first 8 bytes of its contents, big-endian), or null. */
export function placeInTime(contents: Uint8Array): number | null {
  if (contents.length < 8) return null;
  const view = new DataView(contents.buffer, contents.byteOffset, 8);
  return view.getUint32(0) * 2 ** 32 + view.getUint32(4);
}

/** What this browser sends for "keys" (16), "pointer" (17) or "send a full picture" (18). */
export function siteControlMessage(kind: number, bytes: Uint8Array = new Uint8Array(0)): Uint8Array<ArrayBuffer> {
  const message = new Uint8Array(1 + bytes.length);
  message[0] = kind;
  message.set(bytes, 1);
  return message;
}

/**
 * The decoder's name for an H.264 stream ("avc1.PPCCLL": profile, constraints, level), read from the sequence
 * settings (NAL type 7) a full picture carries in Annex B form. Null when the bytes hold none.
 */
export function avcCodecOf(annexB: Uint8Array): string | null {
  for (let i = 0; i + 3 < annexB.length; i += 1) {
    if (annexB[i] !== 0 || annexB[i + 1] !== 0) continue;
    const start = annexB[i + 2] === 1 ? i + 3 : annexB[i + 2] === 0 && annexB[i + 3] === 1 ? i + 4 : -1;
    if (start < 0 || start + 3 >= annexB.length) continue;
    if ((annexB[start] & 0x1f) === 7) {
      const hex = (n: number) => n.toString(16).padStart(2, '0');
      return `avc1.${hex(annexB[start + 1])}${hex(annexB[start + 2])}${hex(annexB[start + 3])}`;
    }
    i = start - 1;
  }
  return null;
}

/** The websocket's full address from what the site said (the site's own path, or a whole ws:// address). */
export function siteSocketUrl(socket: string, pageHref: string): string {
  const url = new URL(socket, pageHref);
  if (url.protocol === 'https:') url.protocol = 'wss:';
  if (url.protocol === 'http:') url.protocol = 'ws:';
  return url.toString();
}

/**
 * What the frame rule decides for one arriving picture. `last`: the number of the picture before; `waiting`: whether
 * a full picture is being waited for; `decoding`: how many the decoder still holds.
 */
export function pictureRule(full: boolean, number: number, last: number, waiting: boolean, decoding: number): 'decode' | 'drop' {
  if (full) return 'decode';
  if (waiting || number !== last + 1) return 'drop';
  return decoding >= SITE_MOST_DECODING ? 'drop' : 'decode';
}

/** Where the next sound packet plays, or null to drop it: never more than a little ahead of what is playing. */
export function soundStart(next: number, now: number): number | null {
  if (next < now + 0.005) return now + SOUND_LEAD_S;
  if (next > now + SOUND_MOST_AHEAD_S) return null;
  return next;
}
