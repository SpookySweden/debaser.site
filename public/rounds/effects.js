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
const [DARK, PIECE] = [linear(0.151, 0.151, 0.151), linear(0.178, 0.226, 0.292)];
/** A_Explosion: its two colours between which each drop of fire lies, and its streaks; times WhitePartGlow's 1.844 (4.1 as light). */
const GLOWS = linear(1.844)[0];
const CLOSE = [[0.628, 0.278, 0.103], [0.595, 0.344, 0.16]].map((colour) => linear(...colour).map((n) => n * GLOWS));
const STREAK = linear(1, 0.325, 0).map((n) => n * GLOWS);
/** WhitePartBullet (16.9, 0.498, 0), which the game cuts at 1. */
const SPARK = [1, 0.212, 0];
const WOOD = linear(0.2627451, 0.215686277, 0.168627456);
const WHITE = linear(0.8, 0.8, 0.8);
/** The blasts of cards, by the number of the card's effect (`Does::number`): a colour each; the fire ones have none. */
const BLASTS = { 8: linear(0.45, 0.8, 1), 9: linear(0.6, 0.45, 1), 10: linear(0.5, 0.35, 1), 11: linear(1, 0.25, 0.25), 12: linear(0.35, 0.8, 1), 13: linear(1, 0.45, 0.9), 33: linear(0.5, 0.35, 1), 34: linear(1, 0.3, 0.3) };

/** AddShake on them, as far as it is not that of an explosion (0.25 of its size). */
const JOLTS = { 8: 3, 11: 3, 13: 5, 42: 2 };

const between = (a, b) => a + (b - a) * Math.random();
const along = (curve, t) => {
  for (let i = 1; i < curve.length; i += 1) if (t <= curve[i][0]) { const [[t0, v0], [t1, v1]] = [curve[i - 1], curve[i]]; return v0 + (v1 - v0) * (t - t0) / (t1 - t0); }
  return curve.at(-1)[1];
};
const SHRINKS = [[0, 1], [1, 0]];
const PUFF = [[0, 0.45], [0.15, 0.7], [0.3, 0.35], [1, 0]];
const FIRE = [[0, 8.57], [0.05, 10.01], [0.1, 10.15], [0.15, 9.24], [0.22, 6.7], [0.28, 6.8], [0.33, 8.6], [0.38, 8.53], [0.43, 6.32], [0.48, 3.48], [0.54, 1.4], [0.6, 1.56], [0.66, 2], [0.77, 0.89], [0.89, 0.86], [1, 0]];
const FLASH = [[0, 1.43], [0.02, 2.13], [0.04, 2.08], [0.06, 1.75], [0.09, 1.2], [0.13, 0.89], [0.18, 0.88], [0.24, 0.49], [0.3, 0.35], [0.5, 0.35], [1, 0]];
const LINGERS = [[0, 9.93], [0.05, 15.38], [0.1, 12.44], [0.33, 11.72], [0.48, 11.36], [0.6, 10.16], [0.77, 6.91], [0.89, 3.63], [1, 0]];

export function makeEffects() {
  let all = [];
  let rings = [];
  /**
   * The jolts (GamefeelManager): each shot, hit and blast gives one, and three things feel it. Screenshaker moves the camera,
   * and, from 1 on, the light, far and slowly, so that all shadows swing; ChomaticAberrationFeeler splits the colours.
   */
  const camera = { x: 0, y: 0, vx: 0, vy: 0, spring: 3000, damper: 30, force: -10, from: 0 };
  const light = { x: 0, y: 0, vx: 0, vy: 0, spring: 15, damper: 15, force: -30, from: 1 };
  const split = { now: 0, speed: 0 };
  /** TimeHandler: 0.85 of a frame of 60. */
  const BEAT = 1 / 60;
  const PASSES = 0.85 / 60;
  let due = 0;
  function feel(way, hard) {
    for (const one of [camera, light]) if (hard >= one.from) { one.vx += Math.cos(way) * Math.min(hard, 100) * one.force; one.vy += Math.sin(way) * Math.min(hard, 100) * one.force; }
    const told = hard < 1 ? 0.3 : Math.min(hard, 50);
    split.speed += told * told;
  }
  function swing(one) {
    const fast = Math.hypot(one.vx, one.vy), brake = fast > 0 ? fast ** 0.8 * one.damper * PASSES / fast : 0;
    one.vx -= one.vx * brake + one.x * PASSES * one.spring; one.vy -= one.vy * brake + one.y * PASSES * one.spring;
    one.x += one.vx * PASSES; one.y += one.vy * PASSES;
  }
  function beat() {
    swing(camera); swing(light);
    split.speed *= 0.9;
    // (0.9 a picture, and 0.9 again fifty times a second.)
    split.now = split.now * 0.9 * 0.9 ** (50 / 60) + split.speed * PASSES;
  }

  /** `way` and `cone` in radians; `own`: numbers of one particle system. */
  function burst(x, y, many, way, cone, { life, speed, size, curve = SHRINKS, colour, damp = 0.1, falls = 0, streaks = 0, box = false, spins = 0, edge = 0, square = 0, under = false }) {
    for (let i = 0; i < many && all.length < MOST; i += 1) {
      const angle = way + between(-cone, cone), fast = between(...speed);
      const [c, s] = [Math.cos(angle), Math.sin(angle)], part = Math.random();
      // `square`: as fast to the side as up, each by itself (Unity's velocity over lifetime).
      const [vx, vy] = square ? [between(-square, square), between(-square, square)] : [c * fast, s * fast];
      all.push({ x: x + c * edge, y: y + s * edge, vx, vy, age: 0, life: between(...life), size: between(...size), curve, under, colour: Array.isArray(colour[0]) ? colour[0].map((n, k) => n + (colour[1][k] - n) * part) : colour, damp, falls, streaks, box, turn: between(0, 6.28), spins: between(-spins, spins) });
    }
  }
  const sparks = (x, y, way, damage, colour = SPARK) => burst(x, y, 2 + Math.min(Math.round(damage / 18), 12), way, 0.61, { life: [0.167, 0.667], speed: [45, 150], size: [0.05, 0.4], colour, damp: 0.386, streaks: 0.017, edge: 0.3 });
  const smoke = (x, y, many, way, cone, size, colour, speed = [0, 35]) => burst(x, y, many, way, cone, { life: [0.2, 1.1], speed, size: [size, 3 * size], curve: PUFF, colour: colour.map((n) => n * 0.26), damp: 0.1 });
  function fire(x, y, size) {
    burst(x, y, 15, 0, Math.PI, { life: [0.2, 0.5], speed: [0, 0], square: 55 * size, size: [0.05 * size, 0.2 * size], curve: FIRE, colour: CLOSE, damp: 0.6 });
    burst(x, y, 15, 0, Math.PI, { life: [0.5, 2], speed: [0, 0], square: 225 * size, size: [0.075 * size, 0.15 * size], curve: FLASH, colour: STREAK, damp: 0.55, falls: 0.6, streaks: 0.02 });
    burst(x, y, 10, 0, Math.PI, { life: [0.5, 1.5], speed: [0, 18 * size], size: [0.1 * size, 0.2 * size], curve: LINGERS, colour: DARK, damp: 0.35, under: true });
    burst(x, y, 10, Math.PI / 2, 1.6, { life: [0.7, 1.6], speed: [20, 90], size: [0.06, 0.12], colour: PIECE, damp: 0.08, falls: 1, box: true, spins: 9 });
  }

  /** Takes what has happened in one frame of the game. `skins`: the players' colours, linear. */
  function note(marks, many, skins) {
    for (let i = 0; i < many; i += 1) {
      const [what, who, x, y, a, b] = marks.subarray(i * PER_MARK, (i + 1) * PER_MARK);
      const skin = skins[who] ?? WHITE;
      if (what === WHAT.shot) { sparks(x + Math.cos(a) * 0.8, y + Math.sin(a) * 0.8, a, b / 4); feel(a, Math.min(0.2 + b * 0.00975, 3)); }
      else if (what === WHAT.hit) {
        burst(x, y, 6 + Math.min(Math.round(b / 6), 22), a, 0.55, { life: [0.4, 1.5], speed: [4, 62], size: [0.15, 0.85], colour: skin, damp: 0.12, falls: 0.25 });
        sparks(x, y, a + Math.PI, b / 2);
        feel(a, b * 0.039);
      } else if (what === WHAT.ends) { sparks(x, y, a, b); smoke(x, y, 4, a, 1, 0.35, WHITE, [0, 14]); feel(a + Math.PI, b * 0.013); }
      else if (what === WHAT.bounces) sparks(x, y, a, 10);
      else if (what === WHAT.blast) {
        const colour = BLASTS[who];
        if (colour) { rings.push({ x, y, size: a, age: 0, life: 0.45, colour }); burst(x, y, 26, 0, Math.PI, { life: [0.3, 0.9], speed: [a, 9 * a], size: [0.15, 0.5], colour: colour.map((n) => n * 2.5), damp: 0.16, streaks: 0.03 }); } else fire(x, y, a / 4);
        feel(Math.PI / 2, JOLTS[who] ?? (colour ? 0 : 0.25 * Math.min(a / 4, 1)));
      } else if (what === WHAT.jump) { smoke(x, y - 0.9, 12, -Math.PI / 2, 0.6, 0.18, skin, [0, 22]); burst(x, y - 0.8, 5, -Math.PI / 2, 1, { life: [0.3, 0.9], speed: [0, 15], size: [0.1, 0.25], colour: skin, damp: 0.15 }); }
      else if (what === WHAT.land) { const hard = Math.min(a, 1.2); smoke(x, y - 1, Math.round(6 + 16 * hard), Math.PI / 2, 1.5, 0.12 + 0.3 * hard, skin, [2, 12 + 26 * hard]); if (a > 0.5) feel(-Math.PI / 2, Math.min(a - 0.5, 4)); }
      else if (what === WHAT.block) { feel(between(0, 6.28), 1); rings.push({ x, y, size: 2, age: 0, life: 0.35, colour: WHITE.map((n) => n * 2.5) }); }
      else if (what === WHAT.shielded) { sparks(x, y, a + Math.PI, b, WHITE.map((n) => n * 2.6)); feel(a, 1); }
      else if (what === WHAT.dies) {
        burst(x, y, 34, 0, Math.PI, { life: [0.5, 2], speed: [15, 76], size: [0.35, 1.1], colour: skin, damp: 0.05, falls: 0.9 });
        burst(x, y, 15, 0, Math.PI, { life: [0.4, 1.4], speed: [20, 150], size: [0.25, 0.5], colour: WHITE.map((n) => n * 1.7), damp: 0.2, streaks: 0.03 });
        burst(x, y, 15, 0, Math.PI, { life: [0.2, 0.5], speed: [0, 50], size: [0.06, 0.24], curve: FIRE, colour: WHITE.map((n) => n * 1.5), damp: 0.2 });
        feel(between(0, 6.28), 3);
      } else if (what === WHAT.breaks) { burst(x, y, 9, Math.PI / 2, Math.PI, { life: [0.4, 1.2], speed: [3, 26], size: [a * 0.2, a * 0.42], colour: WOOD, damp: 0.03, falls: 1, box: true, spins: 12, edge: a * 0.25 }); smoke(x, y, 6, 0, Math.PI, 0.3, WOOD, [0, 15]); }
      else if (what === WHAT.cut) { sparks(x, y, between(0, 6.28), 60); if (who >= 0) burst(x, y, 24, 0, Math.PI, { life: [0.4, 1.4], speed: [10, 70], size: [0.2, 0.8], colour: skin, damp: 0.1, falls: 0.4 }); feel(between(0, 6.28), 2); }
      else if (what === WHAT.thud) { smoke(x, y, 3, Math.PI / 2, 1.6, 0.2, WOOD, [0, 9]); feel(-Math.PI / 2, Math.min(a / 1_000_000, 3)); }
      else if (what === WHAT.smash) { smoke(x, y, 20, Math.PI / 2, 1.5, 0.4, WHITE, [5, 40]); feel(Math.PI / 2, 1); }
      else if (what === WHAT.teleport) for (const [px, py] of [[x, y], [a, b]]) burst(px, py, 16, 0, Math.PI, { life: [0.2, 0.7], speed: [2, 30], size: [0.15, 0.5], colour: skin.map((n) => n * 2.5), damp: 0.15 });
    }
  }

  function step(time) {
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
    for (due = Math.min(due + time, 0.1); due >= BEAT; due -= BEAT) beat();
  }

  /** Puts all of it into the picture (`look.js` calls it). */
  function draw({ put, kinds: { RECT, DISC, OVAL, RING } }, smoke) {
    if (!smoke) for (const ring of rings) { const part = ring.age / ring.life, wide = 2 * ring.size * (1 - (1 - part) ** 3); put(RING, ring.x, ring.y, wide, 0.1 + 0.5 * (1 - part), 0, ring.colour, 1 - part); }
    // (`smoke`: that of a blast alone, which lies behind arms and guns; the rest lies before them.)
    for (const { x, y, vx, vy, age, life, size, curve, colour, streaks, box, turn, under } of all) {
      if (under !== smoke) continue;
      const wide = size * along(curve, age / life);
      if (wide < 0.02) continue;
      if (streaks) { const long = wide + Math.hypot(vx, vy) * streaks; put(OVAL, x, y, long, wide, Math.atan2(vy, vx), colour); }
      else put(box ? RECT : DISC, x, y, wide, wide, box ? turn : 0, colour);
    }
  }
  /** How far the picture is off, where the light has swung to, and how far the colours lie apart. */
  const jolts = () => ({ jolt: [-camera.x, -camera.y], swung: [light.x, light.y], split: split.now });
  return { note, step, draw, jolts, feel, clear: () => { all = []; rings = []; } };
}
