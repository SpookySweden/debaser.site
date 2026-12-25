/**
 * ALIVE: EMPTY PLACES FOR DRAWINGS. Nothing here draws an animal, and no code ever may: the drawings are the owner's alone (`.claude/rules/art.md`). Each place takes the path of a picture under `public/`; as long as it is empty that animal stays its dots with their shadow.
 * From the side: looking left, standing on the picture's lower edge. From above: looking left, its middle in the picture's middle.
 */
export type Figure = { readonly side: string | null; readonly above: string | null };
export const FIGURES: Readonly<Record<'grazer' | 'young' | 'bird', Figure>> = {
  grazer: { side: null, above: null },
  young: { side: null, above: null },
  bird: { side: null, above: null },
};
/** Has it a drawing for that way of looking? (Until it has: dots.) */
export const drawn = (who: keyof typeof FIGURES, how: keyof Figure): boolean => FIGURES[who][how] !== null;
