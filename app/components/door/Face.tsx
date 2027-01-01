import type { CSSProperties } from 'react';
import type { Picture } from '../../lib/door/try-store';

/** A person's colour, for everything that is theirs. */
export const dyeOf = (dye: string) => ({ '--who': `var(--dye-${dye})` }) as CSSProperties;

/**
 * A person's face: their picture, or the first letter of their name on their colour. It fills the box it is given. A moving picture
 * moves only where the face is the thing one looks at (`large`), and not for who asks for less motion; elsewhere it stands still.
 */
export default function Face({ of, large = false }: { of: { name: string; dye: string; picture: Picture | null }; large?: boolean }) {
  const { picture } = of;
  const still = picture?.still ?? null;
  const quiet = picture !== null && picture.moves && !large;
  return (
    <span className="door-face" style={dyeOf(of.dye)} data-picture={(picture !== null && !(quiet && still === null)) || undefined}>
      {picture !== null && !(quiet && still === null) ? (
        <picture>
          {picture.moves && still !== null ? <source media="(prefers-reduced-motion: reduce)" srcSet={still} /> : null}
          {/* Somebody's own picture, or one they looked up, shown from where it lies. */}
          { }
          <img src={quiet && still !== null ? still : large ? picture.src : picture.small} alt={`${of.name}'s picture`} draggable={false} referrerPolicy="no-referrer" />
        </picture>
      ) : (
        <span aria-hidden="true">{[...of.name][0]?.toUpperCase() ?? ''}</span>
      )}
    </span>
  );
}
