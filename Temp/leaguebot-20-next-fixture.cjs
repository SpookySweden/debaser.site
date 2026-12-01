/*
 * Made-up opened games for the checks of LEAGUEBOT 20, features 17 and 19 (check-leaguebot-20-next.cjs and
 * check-leaguebot-20-next-render.cjs). No real person's name, Riot ID or game: three made-up players, and every number
 * is set here so the checks can say by hand what the habits must be. Not a check itself.
 */
const DAY = 24 * 3600 * 1000;
const T0 = Date.UTC(2026, 10, 20, 12);

// Three places on the map (zones.ts), from the point of view of team 100.
const J = { x: 11000, y: 7000, words: 'their bottom-side jungle' };
const M = { x: 6000, y: 6000, words: 'mid lane, your side' };
const RV = { x: 6000, y: 8800, words: 'the river, top side' };

// One made-up item at 1,000 gold: each trip back buys one.
const ITEM = 9001;
const book = new Map([[ITEM, { from: [], completed: false, boots: false, consumable: false, gold: 1000 }]]);

const person = (name, tag, team, championId) => ({
  name, tag, championId, team, lane: 'MID', kills: 0, deaths: 0, assists: 0, cs: 0, gold: 0, damage: 0, damageTaken: 0, vision: 0, wards: 0, level: 1, items: [], spells: [], keystone: null,
});
const ME = person('Tin Whistle', 'OAK', 100, 103);
const MATE = person('Quiet Harbour', 'SEA', 100, 89);
const FOE = person('Moss Kettle', 'TEA1', 200, 238);

/**
 * One opened game. `deaths`: [second, 'R' (over 1,000 gold in the pocket) or 'P' (200), place]. `wards`: the seconds
 * he placed one. `backs`: the seconds he bought the 1,000 gold item. `cs10`: his CS at 10:00. `whole: false` leaves the
 * all-ten data out (an older, thinner answer).
 */
function review(id, { deaths = [], wards = [], backs = [300], cs10 = 60, whole = true, win = true } = {}) {
  const spentBy = (sec) => 1000 * backs.filter((b) => b <= sec).length;
  const minutes = Array.from({ length: 36 }, (_, m) => {
    const death = deaths.find(([sec]) => Math.floor(sec / 60) === m);
    const gold = death ? spentBy(death[0]) + (death[1] === 'R' ? 1500 : 200) : spentBy(m * 60) + 200;
    const row = (g) => ({ gold: g, xp: 0, cs: 0, level: 1, damage: 0, taken: 0, x: null, y: null });
    return [row(gold), row(0), row(0)];
  });
  const out = {
    id, win, durationSec: 2100, me: ME, opponent: FOE,
    frames: Array.from({ length: 36 }, (_, minute) => ({ minute, gold: [0, 0], cs: [minute === 10 ? cs10 : minute * 6, 0], xp: [0, 0] })),
    buys: [{ itemId: 9000, atSec: 10 }, ...backs.map((atSec) => ({ itemId: ITEM, atSec }))],
    skills: [], runes: [], primaryStyle: null, subStyle: null, players: [ME, MATE, FOE], teams: [], events: [], wardsPlaced: wards.length,
  };
  if (whole) {
    out.whole = {
      minutes,
      kills: deaths.map(([atSec, , place]) => ({ atSec, killer: 2, victim: 0, helpers: [], x: place.x, y: place.y })),
      // One of the other team's wards, and one of the other team's own: neither is his.
      wards: [...wards.map((atSec) => ({ atSec, player: 0, kind: 'trinket', cleared: false })), { atSec: 30, player: 0, kind: 'trinket', cleared: true }, { atSec: 20, player: 2, kind: 'sight', cleared: false }],
    };
  }
  return out;
}

/** Six opened games, newest first (G1 was played a day before T0). The habits they must give are worked out in the check. */
const six = [
  { at: T0 - 1 * DAY, review: review('G1', { deaths: [[420, 'R', J], [780, 'R', J], [1500, 'P', M]], wards: [95, 400], backs: [330, 900], cs10: 70 }) },
  { at: T0 - 2 * DAY, review: review('G2', { deaths: [[450, 'R', J], [800, 'P', M], [1000, 'P', M]], wards: [150], backs: [300], cs10: 62 }) },
  { at: T0 - 3 * DAY, review: review('G3', { deaths: [[700, 'R', M], [820, 'R', J], [2000, 'P', RV]], wards: [120], backs: [270], cs10: 60 }) },
  { at: T0 - 4 * DAY, review: review('G4', { deaths: [[750, 'R', J], [900, 'P', M], [1300, 'P', RV]], wards: [], backs: [300], cs10: 64 }) },
  { at: T0 - 5 * DAY, review: review('G5', { deaths: [[650, 'P', J], [860, 'R', M]], wards: [200], backs: [360], cs10: 58 }) },
  { at: T0 - 6 * DAY, review: review('G6', { deaths: [[300, 'P', M], [950, 'R', J], [1900, 'P', RV]], wards: [130], backs: [240], cs10: 64 }) },
];

/** Six games with one death each, pockets light: `over` changes every game alike. */
const plainSix = (over = {}) =>
  Array.from({ length: 6 }, (_, i) => ({
    at: T0 - (i + 1) * DAY,
    review: review(`P${i + 1}`, { deaths: [[i * 300 + 100, 'P', [J, M, RV][i % 3]]], wards: [100], backs: [300], cs10: 60, ...(typeof over === 'function' ? over(i) : over) }),
  }));

/** A game as STATS holds it (`MatchSummary`). */
const match = (id, at, over = {}) => ({
  id, version: '16_23', at, durationSec: 1800, win: true, championId: 103, lane: 'MID', kills: 8, deaths: 3, assists: 10, cs: 210, gold: 12000, damage: 24000, vision: 30, killParticipation: 60,
  items: [], spells: [], runes: [], primaryStyle: null, subStyle: null, team: 100, players: [], ...over,
});

const memory = () => {
  const kept = new Map();
  return { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => void kept.set(k, String(v)), removeItem: (k) => void kept.delete(k), kept };
};

module.exports = { DAY, T0, J, M, RV, book, review, six, plainSix, match, memory, ME };
