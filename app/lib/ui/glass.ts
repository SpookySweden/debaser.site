import { contrastRatio } from './colour';
import { mixHex } from './modules';
import { DYES, THEMES } from './themes';

/**
 * LIQUID GLASS's numbers for code that has to work a colour out against the glass (the top bar's module words, R1201-34).
 * The glass itself is drawn by `app/theme/constitution.css`; these are the same numbers, and `Temp/check-constitution.cjs`
 * fails if the two ever differ.
 *
 * Each theme's fill is the share of the theme's window colour in the glass (Luke, 2026-12-01: "Clear per theme"); a theme
 * missing here takes the base one. The sheen is white laid over the top of a window, the top bar included.
 */
export const GLASS_FILL_BASE = 96;
export const GLASS_FILL: Readonly<Record<string, number>> = {
  dark: 70,
  default: 75,
  'sherbet-pink': 96,
  'sherbet-night': 81,
  'sherbet-mint': 77,
  'marmalade-peach': 90,
  'marmalade-pistachio': 90,
  'marmalade-nectarine': 95,
  'marmalade-kiwi': 91,
  'marmalade-magma': 81,
  'marmalade-moss': 79,
  'overdrive-ember': 87,
  'overdrive-volt': 84,
  'overdrive-blaze': 82,
  'overdrive-glitch': 91,
  'tigerbread-crumb': 88,
  'tigerbread-toasted': 84,
  'tigerbread-charred': 87,
  clementine: 81,
};
export const GLASS_SHEEN = 8;

/**
 * The top bar as a word on it sees it at its worst under LIQUID GLASS. The glass lets the moving background through, so a
 * light glass is at its darkest with black behind it (and no sheen), a dark glass at its lightest with white behind it and
 * the sheen over it. A word made to read on that reads on every other background too, as long as it stays on the far
 * side of the glass from it, which `moduleMarkFrom` makes sure of (it steps the word away from the bar).
 */
export function glassBar(themeId: string): string {
  const theme = THEMES.find((each) => each.id === themeId) ?? THEMES[0];
  const tint = theme.tokens['sun-pale'];
  const fill = (GLASS_FILL[theme.id] ?? GLASS_FILL_BASE) / 100;
  const light = contrastRatio(DYES.black, tint) >= contrastRatio(DYES.white, tint);
  // `mixHex(a, b, share)` is `share` of b over a: the glass is `fill` of the tint over what is behind.
  return light ? mixHex(DYES.black, tint, fill) : mixHex(mixHex(DYES.white, tint, fill), DYES.white, GLASS_SHEEN / 100);
}
