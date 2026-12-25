/** FLY THE LAND: which state of each of its files belongs to this build (the first 8 of its sha-256): it is asked for by that, never by its name alone. Written by `Temp/fly-the-land/names.cjs`; held by `Temp/check-land-names.cjs`. */
export const LAND_FILES: Readonly<Record<string, string>> = {
  'ball.bin': 'ab01e501',
  'far.bin': '3730a47e',
  'low.bin': 'b0546c1e',
  'map.bin': '195ad776',
  'middle.bin': 'cebe798c',
  'near.bin': '40a0f7ea',
  'paper.bin': '1e8b998c',
  'shares.bin': 'eee92d47',
  'small.bin': '386e9bb4',
  'things.bin': '4d0d33f0',
};
