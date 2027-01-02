/**
 * A CLOUD MET IN THREE WAYS (`starfieldplus/nebula/live.ts`), its switches by themselves, so that a page can read them without carrying the clouds. `near`: once it fills the picture it is a landscape, its walls and threads ever finer,
 * kept in three depths that slide past each other (`kept.ts` `paintDeep`); `inside`: once it is round you, black space and walls that light goes through; `dark`: a dark cloud the same two ways: before you black, with a thin brown rim
 * against the galaxy's light; round you the faintest haze, the stars going out in it one by one and coming back; `road`: the wheel may be meant for a cloud (`road.ts` `CLOUD_ROAD`).
 * As shipped: `SHIPPED`. An address with `?nebulae=1` turns them all on for that tab, `?nebulae=0` off, for OMEGA alone.
 */
export const MET = { near: false as boolean, inside: false as boolean, dark: false as boolean, road: false as boolean };
const SHIPPED = false as boolean;
export const nebulaeAsked = (search: string): boolean => {
  const said = new URLSearchParams(search).get('nebulae');
  return said === '1' || (said !== '0' && SHIPPED);
};
export const meetClouds = (on: boolean): void => void Object.assign(MET, { near: on, inside: on, dark: on, road: on });
