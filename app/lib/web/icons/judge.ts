import { runInNewContext } from 'node:vm';
import decodeIco from 'decode-ico';
import sharp from 'sharp';
import { looksLikeMarkup } from '../../seeing/server/assets';

/**
 * Whether what a site sent as its icon is one worth keeping, and the small copy kept (SPEC-search-everything.md: "sites' own
 * logos + icons"). A stranger's file: everything kept is drawn again as a small WebP, so nothing of theirs is served from here.
 * SVG and pages are refused; an .ico is bounded before it is opened. SERVER ONLY.
 */

/** A bigger "icon" is not one. */
export const ICON_BYTES = 256 * 1024;
/** What an icon may be served as. Some servers call an .ico a plain file; the bytes decide. */
export const ICON_TYPES = /^(?:image\/(?:png|jpeg|jpg|webp|gif|avif|x-icon|vnd\.microsoft\.icon|ico|x-ico)|application\/octet-stream)$/;
const SIDE = 64;
const LEAST = 16;
const DOTS_MOST = 1024 * 1024;
const ENTRIES_MOST = 32;
const ICO_SIDE_MOST = 512;
/** Decoding a bounded .ico takes milliseconds; anything near this is a trick. */
export const DECODE_MS = 1_000;

const isIco = (body: Uint8Array): boolean => body.length >= 6 && body[0] === 0 && body[1] === 0 && body[2] === 1 && body[3] === 0;

/** Runs `work` and stops it if it takes longer than `ms`: a real limit on code that never hands the thread back. */
export function within<T>(work: () => T, ms: number): T {
  return runInNewContext('work()', { work }, { timeout: ms }) as T;
}

/** Refuses an .ico whose list or bitmap headers promise more than an icon needs, before anything is decoded. */
export function icoBounded(body: Uint8Array): boolean {
  if (!isIco(body) || body.length > ICON_BYTES) return false;
  const view = new DataView(body.buffer, body.byteOffset, body.byteLength);
  const count = view.getUint16(4, true);
  if (count < 1 || count > ENTRIES_MOST || 6 + count * 16 > body.length) return false;
  for (let entry = 0; entry < count; entry += 1) {
    const size = view.getUint32(6 + entry * 16 + 8, true);
    const offset = view.getUint32(6 + entry * 16 + 12, true);
    if (size < 40 || offset + size > body.length) return false;
    // A PNG inside says its own size, which the picture library holds to `DOTS_MOST`.
    if (view.getUint32(offset) === 0x89504e47) continue;
    // A bitmap's own header is what the decoder believes; its height counts the mask too.
    const width = view.getUint32(offset + 4, true);
    const height = view.getUint32(offset + 8, true);
    if (width < 1 || width > ICO_SIDE_MOST || height < 2 || height > ICO_SIDE_MOST * 2) return false;
  }
  return true;
}

/** The largest picture inside an .ico, as something `sharp` opens; null when it can't be read. */
function fromIco(body: Uint8Array): sharp.Sharp | null {
  if (!icoBounded(body)) return null;
  const found = within(() => decodeIco(body), DECODE_MS);
  const best = [...found].sort((a, b) => b.width * b.height - a.width * a.height || b.bpp - a.bpp)[0];
  if (best === undefined || best.width * best.height > DOTS_MOST) return null;
  if (best.type === 'png') return sharp(Buffer.from(best.data), { limitInputPixels: DOTS_MOST, failOn: 'error' });
  if (best.data.length !== best.width * best.height * 4) return null;
  return sharp(Buffer.from(best.data), { raw: { width: best.width, height: best.height, channels: 4 } });
}

/** The copy to keep, or null. Never throws: whatever a site sends, the answer is a small WebP or nothing. */
export async function keepableIcon(body: Uint8Array): Promise<Buffer | null> {
  if (body.length === 0 || body.length > ICON_BYTES || looksLikeMarkup(body) || /<svg[\s>]/i.test(Buffer.from(body.subarray(0, 1024)).toString('latin1'))) return null;
  try {
    const opened = isIco(body) ? fromIco(body) : sharp(body, { limitInputPixels: DOTS_MOST, failOn: 'error' });
    if (opened === null) return null;
    const { width = 0, height = 0, format } = await opened.clone().metadata();
    if (format === 'svg' || width < LEAST || height < LEAST) return null;
    return await opened.resize({ width: SIDE, height: SIDE, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  } catch {
    return null;
  }
}
