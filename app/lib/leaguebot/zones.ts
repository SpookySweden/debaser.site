/**
 * A place on Summoner's Rift in words (SPEC-leaguebot-20.md, push 1), from the map coordinates U.GG gives for a kill or
 * a tower. No map picture: a short table of zones. The map is about 14,800 units square, the blue team's base (team 100)
 * in the bottom-left corner at 0,0 and the red team's (team 200) in the top-right; the river runs from the top-left to
 * the bottom-right, the mid lane from base to base. The edges of a zone are rough on purpose: the words are a guide to
 * where on the map, not a measurement. Pure.
 */

export const MAP_SIZE = 14800;

const BASE_REACH = 4800;
const PIT_REACH = 1300;
const LANE_EDGE = 2300;
const MID_HALF_WIDTH = 1200;
const RIVER_HALF_WIDTH = 1400;

const DRAGON_PIT = { x: 9866, y: 4414 };
const BARON_PIT = { x: 5007, y: 10471 };

export type Zone =
  | { kind: 'base'; side: 100 | 200 }
  | { kind: 'pit'; pit: 'dragon' | 'baron' }
  | { kind: 'lane'; lane: 'top' | 'mid' | 'bottom'; side: 100 | 200 }
  | { kind: 'river'; half: 'top' | 'bottom' }
  | { kind: 'jungle'; side: 100 | 200; half: 'top' | 'bottom' };

/** Which zone a map coordinate is in. */
export function zoneOf(x: number, y: number): Zone {
  const side: 100 | 200 = x + y < MAP_SIZE ? 100 : 200;
  const half: 'top' | 'bottom' = y > x ? 'top' : 'bottom';
  if (Math.hypot(x, y) < BASE_REACH) return { kind: 'base', side: 100 };
  if (Math.hypot(MAP_SIZE - x, MAP_SIZE - y) < BASE_REACH) return { kind: 'base', side: 200 };
  if (Math.hypot(x - DRAGON_PIT.x, y - DRAGON_PIT.y) < PIT_REACH) return { kind: 'pit', pit: 'dragon' };
  if (Math.hypot(x - BARON_PIT.x, y - BARON_PIT.y) < PIT_REACH) return { kind: 'pit', pit: 'baron' };
  if (x < LANE_EDGE || y > MAP_SIZE - LANE_EDGE) return { kind: 'lane', lane: 'top', side };
  if (y < LANE_EDGE || x > MAP_SIZE - LANE_EDGE) return { kind: 'lane', lane: 'bottom', side };
  if (Math.abs(x - y) < MID_HALF_WIDTH) return { kind: 'lane', lane: 'mid', side };
  if (Math.abs(x + y - MAP_SIZE) < RIVER_HALF_WIDTH) return { kind: 'river', half };
  return { kind: 'jungle', side, half };
}

/** The zone in words, from the point of view of a player on `myTeam`: `their bottom-side jungle`, `mid lane, your side`. */
export function placeWords(x: number, y: number, myTeam: 100 | 200): string {
  const zone = zoneOf(x, y);
  const whose = (side: 100 | 200) => (side === myTeam ? 'your' : 'their');
  switch (zone.kind) {
    case 'base':
      return `${whose(zone.side)} base`;
    case 'pit':
      return `the ${zone.pit} pit`;
    case 'lane':
      return `${zone.lane} lane, ${whose(zone.side)} side`;
    case 'river':
      return `the river, ${zone.half} side`;
    case 'jungle':
      return `${whose(zone.side)} ${zone.half}-side jungle`;
  }
}

/** How far apart two map places are, in map units. */
export const mapDistance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
