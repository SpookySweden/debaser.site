import type { CSSProperties } from 'react';

/** A person's colour, for everything that is theirs. */
export const dyeOf = (dye: string) => ({ '--who': `var(--dye-${dye})` }) as CSSProperties;

/** A person's face: their picture, or the first letter of their name on their colour. It fills the box it is given. */
export default function Face({ of }: { of: { name: string; dye: string; picture: string | null } }) {
  return (
    <span className="door-face" style={dyeOf(of.dye)} data-picture={of.picture !== null || undefined}>
      {of.picture !== null ? (
        // A picture of somebody's own, or a made-up person's: never one of the site's.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={of.picture} alt={`${of.name}'s picture`} draggable={false} />
      ) : (
        <span aria-hidden="true">{[...of.name][0]?.toUpperCase() ?? ''}</span>
      )}
    </span>
  );
}
