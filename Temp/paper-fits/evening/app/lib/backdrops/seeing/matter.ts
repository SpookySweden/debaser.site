/**
 * FOUR WAYS OF SEEING, THE ONE DESCRIPTION (Luke, 2026-12-22: "consider truly how the images are gotten, and design multiple
 * switchable layers to view everything through"): what a thing in OMEGA says about itself, once, so that every layer can work out
 * for itself what it would see of it. The layer changes how you look, never what is there: so nothing here is a colour, and no
 * file that makes a cloud, a galaxy or a sun asks which layer is on. It fills these in; `layers.ts` does the looking.
 *
 * PURE: plain numbers, no clock, no palette, no browser. Everything not known is 0, and 0 always means "none of it".
 */

/** What is at one place along a line of sight: a cell's worth of a cloud, a galaxy, a sun, a thread. */
export type Stuff = {
  /** Its own starlight (1: a whole cell of a sun's face), and how hot the suns giving it are, in kelvin (`variety.ts` `kelvinOf`). A galaxy moving off: its kelvin divided by how far its light is stretched, and nothing else. */
  shine: number;
  kelvin: number;
  /** Starlight FALLING on it from suns that are there, dust in between already taken off (1: what falls on a place in a galaxy's disc; a cloud beside a hot sun: 100 to 100,000), and how hot those suns are. */
  lit: number;
  by: number;
  /** How much dust it is thick with, as magnitudes of green light lost through it (0.1 a veil, 1 a haze, 5 a black lane, 30 the heart of a dark cloud). */
  dust: number;
  /** Gas stripped by hard light (or by a shock) and joining up again: how much it glows (1: a bright nebula's middle). None without something that strips it. */
  glow: number;
  /** How hard that light is: 0 it barely strips (sulphur, at a cloud's skin), about 0.4 plain hydrogen, 0.75 a star-birth cloud's heart (Orion: oxygen a little over hydrogen), 1 a dying sun's ember or a fast shock (oxygen several times over). */
  hard: number;
  /** How rich that gas is in what a dying sun made and breathed out (nitrogen and helium: 0 a birth cloud's, 1 an old sun's own wind). It glows gold where the light is middling hard. */
  rich: number;
  /** Everything that weighs, seen or not, against an even spread (0: as thick as if spread flat; 1: twice that; -1: nothing at all). */
  weight: number;
  /** Gas so hot it gives X-rays, in millions of kelvin (0: none). No layer reads it yet: fill it in where you know it (a feeding hole, a fast shell, a cluster's middle). */
  hot: number;
};

export const nothing = (): Stuff => ({ shine: 0, kelvin: 0, lit: 0, by: 0, dust: 0, glow: 0, hard: 0, rich: 0, weight: 0, hot: 0 });

/**
 * The empty sky's own light, alike everywhere and from nothing in particular (NIGHT SKY fills it by the universe's hour): how much, and
 * how warm. One for the whole sky, laid down behind everything. How warm it is decides which layers see it at all (`warmEnough`).
 */
export type SkyLight = { shine: number; kelvin: number };

/**
 * How well a sun of this heat (kelvin) strips gas: none below about 9,000, whole at OMEGA's hottest (14,080). Real suns need about
 * 25,000 to light a great nebula; OMEGA's range is squeezed (3,200 to 14,080), so its hottest tenth or so stand for those.
 */
export const strips = (kelvin: number): number => {
  const t = Math.min(1, Math.max(0, (kelvin - 9000) / 4500));
  return t * t * (3 - 2 * t);
};

/** How warm dust in this much starlight is (kelvin): 18 in a galaxy's disc, about 60 beside a hot sun's cloud edge, 120 up close. It rises very slowly: the light must be about 60 times as strong for dust twice as warm. */
export const dustKelvin = (lit: number): number => (lit <= 0 ? 6 : 18 * lit ** (1 / 6));

/** e to the minus x, from a table (a cloud asks it for each of thousands of samples a picture): within half a percent, and nothing past 16. */
const FADES = Float32Array.from({ length: 16 * 256 + 1 }, (_, n) => (n === 16 * 256 ? 0 : Math.exp(-n / 256)));
export const fades = (x: number): number => (x <= 0 ? 1 : x >= 16 ? 0 : FADES[(x * 256 + 0.5) | 0]);
/** How much of green light comes through so much dust; and of any light that loses `share` of what green does. */
export const through = (dust: number, share = 1): number => fades(0.921 * dust * share);
