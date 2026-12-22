import sharp from 'sharp';
import { looksLikeMarkup } from '../../seeing/server/assets';

/**
 * Whether what came back is a picture worth showing, and the small copy kept of it. Everything kept is drawn again as WebP, so no
 * stranger's file is ever served from here. SERVER ONLY.
 */

const WIDE = 480;
/** Narrower than this it is an icon. */
const NARROWEST = 200;
/** More dots than this is a poster, or a trick to fill the memory. */
const DOTS_MOST = 40_000_000;
/** Almost no difference between its dots: a picture of nothing. Two black frames measured 0.4 and 1.3, the faintest real picture 5.8 (2026-12-17). */
const BLANK_UNDER = 3;

export const PICTURE_TYPES = /^image\/(?:png|jpeg|jpg|webp|gif|avif)$/;

/** The copy to keep, or null. A sound's wave is drawn whole on its own black, in the cards' shape, and is never called blank: a quiet sound's is nearly a line. */
export async function keepable(body: Uint8Array, wave = false): Promise<Buffer | null> {
  if (looksLikeMarkup(body)) return null;
  try {
    const opened = () => sharp(body, { limitInputPixels: DOTS_MOST, failOn: 'error' });
    const { width = 0, height = 0, format } = await opened().metadata();
    if (format === 'svg' || width < NARROWEST || height < 60) return null;
    if (!wave) {
      const { channels } = await opened().flatten().greyscale().stats();
      if (channels[0].stdev < BLANK_UNDER) return null;
    }
    const sized = wave
      ? opened().resize({ width: WIDE, height: (WIDE * 9) / 16, fit: 'contain', background: { r: 0, g: 0, b: 0 } })
      : opened().rotate().resize({ width: WIDE, withoutEnlargement: true });
    return await sized.webp({ quality: 74 }).toBuffer();
  } catch {
    return null;
  }
}
