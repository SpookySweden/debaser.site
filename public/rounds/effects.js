/*
 * What flies about in ROUNDS: sparks, smoke, blood, pieces, and the jolt of the picture. Set off by what the game notes
 * (`noted` and `marks` in rounds.wasm), with the numbers of its particle systems (BulletHit_Medium, A_Explosion,
 * PlayerDeath, LandSmoke and the like). Only for the eye: the game knows nothing of it.
 */
import { toLinear } from './grade.js';

/** `What` in rounds-core/src/marks.rs. */
export const WHAT = { shot: 0, hit: 1, ends: 2, blast: 3, jump: 4, land: 5, block: 6, shielded: 7, dies: 8, breaks: 9, bounces: 10, cut: 11, thud: 12, smash: 13, teleport: 14 };
export const PER_MARK = 6;

const linear = (...colour) => colour.map(toLinear);
/** Unity's gravity in the game, and how much of its speed something loses: in parts of a thirtieth of a second. */
const GRAVITY = -50;
const LOSES = 30;
const MOST = 900;
const [CLOSE, STREAK, DARK, PIECE] = [linear(0.84, 0.6, 0.3), linear(1, 0.325, 0), linear(0.151, 0.151, 0.151), linear(0.178, 0.226, 0.292)];
/** WhitePartBullet: brighter than a screen, so that it glows. */
const SPARK = [1.9, 0.62, 0.05];
const WOOD = linear(0.2627451, 0.215686277, 0.168627456);
const WHITE = linear(0.8, 0.8, 0.8);
/** The blasts of cards, by the number of the card's effect (`Does::number`): a colour each; the fire ones have none. */
const BLASTS = { 8: linear(0.45, 0.8, 1), 9: linear(0.6, 0.45, 1), 10: linear(0.5, 0.35, 1), 11: linear(1, 0.25, 0.25), 12: linear(0.35, 0.8, 1), 13: linear(1, 0.45, 0.9), 33: linear(0.5, 0.35, 1), 34: linear(1, 0.3, 0.3) };

const between = (a, b) => a + (b - a) * Math.random();
const along = (curve, t) => {
  for (let i = 1; i < curve.length; i += 1) if (t <= curve[i][0]) { const [[t0, v0], [t1, v1]] = [curve[i - 1], curve[i]]; return v0 + (v1 - v0) * (t - t0) / (t1 - t0); }
  return curve.at(-1)[1];
};
const SHRINKS = [[0, 1], [1, 0]];
const PUFF = [[0, 0.45], [0.15, 0.7], [0.3, 0.35], [1, 0]];
const FIRE = [[0, 8.6], [0.22, 6.7], [0.33, 8.7], [0.54, 1.4], [0.66, 2], [1, 0]];
const LINGERS = [[0, 9.9], [0.1, 12.3], [0.4, 11.6], [1, 0]];

export function makeEffects() {
  let all = [];
  let rings = [];
  /** The jolt: how far the picture is off, and how fast. */
  const jolt = { x: 0, y: 0, vx: 0, vy: 0 };

  /** `way` and `cone` in radians; `own`: numbers of one particle system. */
  function burst(x, y, many, way, cone, { life, speed, size, curve = SHRINKS, colour, damp = 0.1, falls = 0, streaks = 0, box = false, spins = 0, edge = 0 }) {
    for (let i = 0; i < many && all.length < MOST; i += 1) {
      const angle = way + between(-cone, cone), fast = between(...speed);
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      all.push({ x: x + c * edge, y: y + s * edge, vx: c * fast, vy: s * fast, age: 0, life: between(...life), size: between(...size), curve, colour, damp, falls, streaks, box, turn: between(0, 6.28), spins: between(-spins, spins) });
    }
  }
  const shake = (way, hard) => { jolt.vx += Math.cos(way) * hard; jolt.vy += Math.sin(way) * hard; };
  const sparks = (x, y, way, damage, colour = SPARK) => burst(x, y, 3 + Math.min(Math.round(damage / 12), 12), way, 0.61, { life: [0.25, 1], speed: [15, 50], size: [0.1, 0.4], colour, damp: 0.15, streaks: 0.05, edge: 0.3 });
  const smoke = (x, y, many, way, cone, size, colour, speed = [0, 35]) => burst(x, y, many, way, cone, { life: [0.2, 1.1], speed, size: [size, 3 * size], curve: PUFF, colour: colour.map((n) => n * 0.26), damp: 0.1 });
  function fire(x, y, size) {
    burst(x, y, 15, 0, Math.PI, { life: [0.2, 0.5], speed: [0, 62 * size], size: [0.06 * size, 0.24 * size], curve: FIRE, colour: CLOSE.map((n) => n * 2.8), damp: 0.45 });
    burst(x, y, 18, 0, Math.PI, { life: [0.5, 1.6], speed: [30, 170 * size], size: [0.3, 0.55], colour: STREAK.map((n) => n * 1.6), damp: 0.3, falls: 0.6, streaks: 0.03 });
    burst(x, y, 10, 0, Math.PI, { life: [0.5, 1.5], speed: [0, 18 * size], size: [0.09 * size, 0.2 * size], curve: LINGERS, colour: DARK, damp: 0.35 });
    burst(x, y, 10, Math.PI / 2, 1.6, { life: [0.7, 1.6], speed: [20, 90], size: [0.15, 0.3], colour: PIECE, damp: 0.08, falls: 1, box: true, spins: 9 });
  }

  /** Takes what has happened in one frame of the game. `skins`: the players' colours, linear. */
  function note(marks, many, skins) {
    for (let i = 0; i < many; i += 1) {
      const [what, who, x, y, a, b] = marks.subarray(i * PER_MARK, (i + 1) * PER_MARK);
      const skin = skins[who] ?? WHITE;
      if (what === WHAT.shot) { sparks(x + Math.cos(a) * 0.8, y + Math.sin(a) * 0.8, a, b / 4); shake(a + Math.PI, Math.min(b / 55, 3) * 2.5); }
      else if (what === WHAT.hit) {
        burst(x, y, 6 + Math.min(Math.round(b / 6), 22), a, 0.55, { life: [0.4, 1.5], speed: [4, 62], size: [0.15, 0.85], colour: skin, damp: 0.12, falls: 0.25 });
        sparks(x, y, a + Math.PI, b / 2);
        shake(a, Math.min(b / 55, 4) * 9);
      } else if (what === WHAT.ends) { sparks(x, y, a, b); smoke(x, y, 4, a, 1, 0.35, WHITE, [0, 14]); shake(a + Math.PI, Math.min(b / 55, 3) * 2.5); }
      else if (what === WHAT.bounces) sparks(x, y, a, 10);
      else if (what === WHAT.blast) {
        const colour = BLASTS[who];
        if (colour) { rings.push({ x, y, size: a, age: 0, life: 0.45, colour }); burst(x, y, 26, 0, Math.PI, { life: [0.3, 0.9], speed: [a, 9 * a], size: [0.15, 0.5], colour: colour.map((n) => n * 2.5), damp: 0.16, streaks: 0.03 }); } else fire(x, y, a / 4);
        shake(between(0, 6.28), 5 + 2.2 * a);
      } else if (what === WHAT.jump) { smoke(x, y - 0.9, 12, -Math.PI / 2, 0.6, 0.18, skin, [0, 22]); burst(x, y - 0.8, 5, -Math.PI / 2, 1, { life: [0.3, 0.9], speed: [0, 15], size: [0.1, 0.25], colour: skin, damp: 0.15 }); }
      else if (what === WHAT.land) { const hard = Math.min(a, 1.2); smoke(x, y - 1, Math.round(6 + 16 * hard), Math.PI / 2, 1.5, 0.12 + 0.3 * hard, skin, [2, 12 + 26 * hard]); if (a > 0.5) shake(-Math.PI / 2, (a - 0.5) * 9); }
      else if (what === WHAT.block) { rings.push({ x, y, size: 2, age: 0, life: 0.35, colour: WHITE.map((n) => n * 2.5) }); }
      else if (what === WHAT.shielded) { sparks(x, y, a + Math.PI, b, WHITE.map((n) => n * 2.6)); shake(a, 4); }
      else if (what === WHAT.dies) {
        burst(x, y, 34, 0, Math.PI, { life: [0.5, 2], speed: [15, 76], size: [0.35, 1.1], colour: skin, damp: 0.05, falls: 0.9 });
        burst(x, y, 15, 0, Math.PI, { life: [0.4, 1.4], speed: [20, 150], size: [0.25, 0.5], colour: WHITE.map((n) => n * 1.7), damp: 0.2, streaks: 0.03 });
        burst(x, y, 15, 0, Math.PI, { life: [0.2, 0.5], speed: [0, 50], size: [0.06, 0.24], curve: FIRE, colour: WHITE.map((n) => n * 1.5), damp: 0.2 });
        shake(between(0, 6.28), 26);
      } else if (what === WHAT.breaks) { burst(x, y, 9, Math.PI / 2, Math.PI, { life: [0.4, 1.2], speed: [3, 26], size: [a * 0.2, a * 0.42], colour: WOOD, damp: 0.03, falls: 1, box: true, spins: 12, edge: a * 0.25 }); smoke(x, y, 6, 0, Math.PI, 0.3, WOOD, [0, 15]); }
      else if (what === WHAT.cut) { sparks(x, y, between(0, 6.28), 60); if (who >= 0) burst(x, y, 24, 0, Math.PI, { life: [0.4, 1.4], speed: [10, 70], size: [0.2, 0.8], colour: skin, damp: 0.1, falls: 0.4 }); shake(between(0, 6.28), 14); }
      else if (what === WHAT.thud) { smoke(x, y, 3, Math.PI / 2, 1.6, 0.2, WOOD, [0, 9]); shake(-Math.PI / 2, Math.min(a / 400_000, 8)); }
      else if (what === WHAT.smash) { smoke(x, y, 20, Math.PI / 2, 1.5, 0.4, WHITE, [5, 40]); shake(-Math.PI / 2, 22); }
      else if (what === WHAT.teleport) for (const [px, py] of [[x, y], [a, b]]) burst(px, py, 16, 0, Math.PI, { life: [0.2, 0.7], speed: [2, 30], size: [0.15, 0.5], colour: skin.map((n) => n * 2.5), damp: 0.15 });
    }
  }

  function step(time) {
    const calm = Math.min(time, 0.05);
    for (const one of all) {
      one.age += time;
      one.vy += GRAVITY * one.falls * time;
      const left = (1 - one.damp) ** (time * LOSES);
      one.vx *= left; one.vy *= left;
      one.x += one.vx * time; one.y += one.vy * time;
      one.turn += one.spins * time;
    }
    all = all.filter((one) => one.age < one.life);
    for (const ring of rings) ring.age += time;
    rings = rings.filter((ring) => ring.age < ring.life);
    jolt.vx += (-jolt.x * 900 - jolt.vx * 22) * calm; jolt.vy += (-jolt.y * 900 - jolt.vy * 22) * calm;
    jolt.x += jolt.vx * calm; jolt.y += jolt.vy * calm;
  }

  /** Puts all of it into the picture (`look.js` calls it). */
  function draw({ put, kinds: { RECT, DISC, LINE, RING } }) {
    for (const ring of rings) { const part = ring.age / ring.life, wide = 2 * ring.size * (1 - (1 - part) ** 3); put(RING, ring.x, ring.y, wide, 0.1 + 0.5 * (1 - part), 0, ring.colour, 1 - part); }
    for (const { x, y, vx, vy, age, life, size, curve, colour, streaks, box, turn } of all) {
      const wide = size * along(curve, age / life);
      if (wide < 0.02) continue;
      if (streaks) { const long = wide + Math.hypot(vx, vy) * streaks; put(LINE, x, y, long, wide, Math.atan2(vy, vx), colour); }
      else put(box ? RECT : DISC, x, y, wide, wide, box ? turn : 0, colour);
    }
  }
  return { note, step, draw, jolt, clear: () => { all = []; rings = []; } };
}
