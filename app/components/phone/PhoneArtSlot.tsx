import SpriteSlot from '../SpriteSlot';
import { artOnDisk } from '../../lib/ui/art/on-disk';
import { SPRITE_SLOT } from '../../lib/ui/controls';

/**
 * A hole for one of Luke's drawings on the phone screens (no artwork drawn by code; `.claude/rules/art.md`). Until the
 * build has seen the file on disk it is the empty dithered field, and nothing is asked of the server, so a missing
 * drawing costs no failed request. The list of what to draw is in `docs/phone.md`.
 */
export default function PhoneArtSlot({ src, size, className }: { src: string; size: number; className?: string }) {
  if (artOnDisk(src)) return <SpriteSlot src={src} alt="" width={size} height={size} className={className} />;
  return (
    <span
      aria-hidden="true"
      title={`${src} is not drawn yet`}
      className={`${SPRITE_SLOT} inline-block shrink-0${className ? ` ${className}` : ''}`}
      style={{ width: size, height: size }}
    />
  );
}

/** Where each destination's tile picture goes: `/assets/phone/tile-media.png`. */
export const tileArt = (key: string): string => `/assets/phone/tile-${key}.png`;
