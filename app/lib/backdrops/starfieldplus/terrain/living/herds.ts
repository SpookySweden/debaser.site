/**
 * LIVING: THE HERDS, a day of them, on the shared grass. Who goes where: the nearest grass that isn't eaten yet; another ground when this one doesn't fill them or its water has gone, the one that gives most for the walk and the way to drink.
 * CLOSED. A herd has a BODY, kilos all together, and everything that goes in or out of it is booked (`tally`): what is taken from the grass = eaten + trodden down; eaten = dung + breathed + what the body gains. Dung falls where they stood; the dead lie where they died and go back into that ground. Calves come out of the mothers' bodies, as many as there is flesh for, and grow by eating. So a dry year is a lean herd, few calves and a poorer ground, and nobody writes it.
 */
import { LAWS } from '../alive/laws';
import { between } from '../alive/places';
import { pick } from '../alive/whole';
import { LIVE, MM, part } from './laws';
import { open, type Beasts, type Maps } from './maps';
import { gives, graze, wayIn } from './neighbours';
import { toWater, type Ways } from './thirst';
import { YEAR } from './weather';

const KILO = 1000000, FAR = 65535, H = LIVE.herd;
/** Kilos a mouth can get on a cell. */
export function kilos(m: Maps, c: number): number { if (m.snow[c] > 120 * MM || m.flood[c] > 0) return 0; const v = m.green[c] + m.straw[c] - LAWS.foot; return v <= 0 ? 0 : Math.floor((v * m.P.area * open(m, c)) / KILO); }
const ways = new WeakMap<Maps, { day: number; W: Ways }>();
/** Ways to water, told anew every third day (and after a storm's day): brooks fall dry slowly. */
export function waysOf(m: Maps): Ways { let o = ways.get(m); if (o === undefined || m.day - o.day >= 3 || m.day < o.day) { o = { day: m.day, W: toWater(m) }; ways.set(m, o); } return o.W; }
/** So many kilos fall on the ground at a cell. */
function falls(m: Maps, c: number, kg: number): void { m.dung[c] += kg; m.tally.dung += kg; }
const away = (B: Beasts): boolean => B.out !== undefined && B.out >= 0;
function die(m: Maps, B: Beasts, many: number, each: number, hunted: boolean): void { const n = Math.min(many, B.many); if (n <= 0) return; B.lack -= Math.floor((B.lack * n) / B.many); const kg = n === B.many ? B.body : Math.min(B.body, n * each), ground = hunted ? kg >> 1 : kg; /* (Who hunts eats half of it: that is breathed elsewhere.) */ B.many -= n; B.body -= kg; if (away(B)) m.near[B.out!].dung += ground; else m.dung[B.at] += ground; const T = away(B) ? m.outside : m.tally; T.dead += ground; T.hunted += kg - ground; }

export function herdsDay(m: Maps, warm: Int16Array): void {
  const { L, P, tally } = m, doy = m.day % YEAR, key = P.seed + 977 + (m.cut.dice ?? 0) * 10007, W = waysOf(m); for (const k of ['taken', 'trodden', 'eaten', 'dung', 'breathed', 'grown', 'dead', 'hunted', 'came', 'rotted'] as const) tally[k] ??= 0; // (A valley kept from before there was this book begins it now.)
  for (const B of m.herds) one(B, -1, L.herds[B.no].grounds, key);
  m.near.forEach((Q, k) => { for (const B of Q.beasts) { const own: number[] = []; Q.pastures.forEach((p, g) => { if (p.own === B.no) own.push(g); }); one(B, k, own, key + 101 * (k + 1)); } });
  /** A DAY OF ONE HERD, whosever. `home`: -1 the valley, else which neighbour; `own`: its grounds there. */
  function one(B: Beasts, home: number, own: readonly number[], key: number): void {
    if (B.many <= 0) return; m.outside.days += 1; if (B.body === undefined) { B.body = B.many * H.full; B.dry = 0; B.lack = 0; tally.came += B.body; }
    const flesh = (): number => (B.body * 100) / Math.max(1, B.many * H.full - B.lack), lean = flesh() < 96, need = Math.ceil((B.body * (lean ? H.hungry : H.eats)) / 1000), on = (g: number): number => { let s = 0; for (const c of L.grounds[g].cells) s += kilos(m, c); return s; }, week = 7 * need, bulk = m.cut.straw === false ? 1 : (lean ? H.hungry : H.eats) / H.straw; /* (A kilo of straw takes the room of so many of green.) */
    /* WHERE: grass for the walk, and water near. Past some three kilometres from water they don't graze. (Of the neighbours' water nothing is kept: it is taken as at hand.) */
    const drink = (g: number): number => { const d = W.far[L.grounds[g].seed]; return d >= FAR ? 0 : Math.max(0, 1 - (d / LAWS.ground.water) * 0.7) * (d > LAWS.ground.water ? 0.25 : 1); }, here = B.out ?? -1, snow = here < 0 && m.snow[B.at] > 5 * MM, far = (g: number): boolean => !snow && W.far[L.grounds[g].seed] > LAWS.ground.water;
    const holds = (land: number, g: number): number => (land < 0 ? on(g) : gives(m.near[land].pastures[g])), worth = (land: number, g: number, most: number): number => Math.min(most, holds(land, g)) * (land < 0 && !snow ? drink(g) : 1);
    // (From where it stands to a ground anywhere: within a land from ground to ground, over an edge by way of it, from one neighbour to another through the valley. Under 0: no way.)
    const walk = (land: number, g: number): number => { if (land === here) { if (land >= 0) return wayIn(m, m.near[land], B.ground, g); const v = between(L, B.ground, g); return v >= 0x1fffffff ? -1 : v; } if (here < 0) { const v = m.near[land].come[B.ground]; return v < 0 ? -1 : v + m.near[land].deep[g]; } if (land < 0) { const v = m.near[here].come[g]; return v < 0 ? -1 : v + m.near[here].deep[B.ground]; } return m.near[here].deep[B.ground] + m.near[land].deep[g] + Math.floor(256 * P.far[0] * m.rough); };
    const go = (land: number, g: number): void => { if (land !== here && home < 0) { if (here < 0) m.outside.went += B.body; else if (land < 0) m.outside.back += B.body; } B.out = land; B.ground = g; if (land < 0) { B.x = L.grounds[g].seed % 256; B.y = Math.floor(L.grounds[g].seed / 256); if (here >= 0) B.at = L.grounds[g].seed; } };
    /* HOME AGAIN, as soon as its own grounds together hold a week's food. */
    let back = false; if (here !== home) { let all = 0; for (const g of own) if (home >= 0 || !far(g)) all += holds(home, g); back = all >= week; }
    if (back || holds(here, B.ground) < need || (here < 0 && far(B.ground))) {
      let land = here, best = B.ground, top = back ? 0 : worth(here, B.ground, Infinity), by = 5000; const ask = (l: number, g: number, most = 0x1fffffff, least = 0): void => { if (l === here && g === B.ground) return; const d = walk(l, g); if (d < 0 || d >= most) return; const v = worth(l, g, week), w = 5000 + d; if (v > least && v * by > top * w) { land = l; best = g; top = v; by = w; } };
      if (back || here === home) for (const g of own) ask(home, g, back ? undefined : 90000);
      // (Out there among strangers: any ground.)
      else if (here < 0) L.grounds.forEach((_, g) => ask(-1, g)); else m.near[here].pastures.forEach((_, g) => ask(here, g));
      // THE WAY OUT: where no ground holds a day's food for it any more, the lands over the edge stand in the same choice, by the same measure. The neighbours' herds come to us by the same hunger.
      if (!back && m.cut.out !== false && m.near.length > 0 && holds(land, best) < need) { if (here >= 0) L.grounds.forEach((_, g) => { if (home >= 0) ask(-1, g, undefined, need); }); if (home < 0) m.near.forEach((Q, k) => { if (k !== here) Q.pastures.forEach((_, g) => ask(k, g, undefined, need)); }); }
      if (land >= 0 && holds(land, best) < need) m.outside.rim += 1;
      if (land !== here || best !== B.ground) go(land, best);
    }
    /* THEY EAT, from the nearest on. */
    const near = (x: number, y: number) => (a: number[], b: number[]): number => ((a[0] - x) ** 2 + (a[1] - y) ** 2) - ((b[0] - x) ** 2 + (b[1] - y) ** 2) || a[2] - b[2], list: number[][] = []; if (!away(B)) for (const c of L.grounds[B.ground].cells) { const k = kilos(m, c); if (k > 0) list.push([c % 256, Math.floor(c / 256), c, k]); }
    let want = need, green = 0, straw = 0; if (list.length > 0) { let f = list[0]; const by = near(B.x, B.y); for (const o of list) if (by(o, f) < 0) f = o; list.sort(near(f[0], f[1])); }
    const stood: number[] = []; for (const [x, y, c, k] of list) {
      if (want <= 0) break; const full = (m.green[c] + 400) / (m.green[c] + m.straw[c] + 400) /* (how much of a mouthful is green) */, takes = full + (1 - full) * bulk, t = Math.min(Math.ceil(want / takes), k), room = P.area * open(m, c), ha = Math.min(m.green[c] + m.straw[c], Math.ceil((t * KILO) / room)), a = Math.min(m.green[c], Math.ceil((ha * (m.green[c] + 400)) / (m.green[c] + m.straw[c] + 400))), s = Math.min(m.straw[c], ha - a); want -= Math.ceil(t * takes);
      m.green[c] -= a; m.straw[c] -= s; const off = Math.floor(((a + s) * room) / KILO), g = Math.min(t, part((t * a) / Math.max(1, a + s), c, m.day + 541)); green += g; straw += t - g; tally.taken += off; if (off > t) { m.dung[c] += off - t; tally.trodden += off - t; } else tally.taken += t - off; m.eaten[c] = Math.min(30000, m.eaten[c] + ha); m.eater[c] = home < 0 ? B.no : -1; m.worn[c] += B.many >> 1; if (stood.length === 0) { B.x = x; B.y = y; } stood.push(c);
    }
    if (away(B)) ({ green, straw } = graze(m.near[B.out!], B.ground, need, bulk, B.no + 97 * (home + 1), m.day));
    const ate = green + straw, T2 = away(B) ? m.outside : tally; T2.eaten += ate; if (stood.length > 0) B.at = stood[0];
    /* WHAT BECOMES OF IT: a good third of green and half of straw goes through them; what is left keeps them going; what is over grows on them, what lacks they take from themselves. */
    const dung = part((green * H.through[0] + straw * H.through[1]) / 100, B.no, m.day + 5), kept = ate - dung, keep = (B.body * H.keeps) / 1000, over = kept - keep, gain = over >= 0 ? Math.min(part((over * H.grows) / 100, B.no, m.day + 17), Math.max(0, B.many * H.most - B.lack - B.body)) : -Math.min(B.body, part((-over * H.grows) / 100, B.no, m.day + 17));
    B.body += gain; B.lack -= Math.ceil(B.lack / H.grownIn); /* (The young have their time to grow, fed or not: who isn't fed in it is lean.) */ T2.grown += gain; T2.breathed += kept - gain; if (dung > 0 && away(B)) { m.near[B.out!].dung += dung; T2.dung += dung; } else if (dung > 0) { const spots = stood.length > 0 ? stood : [B.at], part = Math.floor(dung / spots.length); spots.forEach((c, k) => falls(m, c, k === 0 ? dung - part * (spots.length - 1) : part)); }
    /* THIRST: so much a day by the warmth, less what green food holds; down to the water and back wears a way. */
    if (away(B)) { B.dry = 0; B.water = -1; } const T = away(B) ? 0 : warm[B.at], litres = Math.max(0, B.many * (20 + Math.max(0, T) * 0.18) - green * 3); let way = B.at, steps = 0; if (away(B)) way = -1; else if (!snow && litres > 0) { if (W.far[B.at] >= FAR || W.far[B.at] > 2 * LAWS.ground.water) B.dry += 1; else { B.dry = 0; while (way >= 0 && W.far[way] > 0 && steps < 400) { m.worn[way] += B.many * 2; way = W.next[way]; steps += 1; } } } else B.dry = 0; B.water = B.dry > 0 ? -1 : way;
    /* CALVES in the second month of grass, out of their mothers' bodies. */
    if (doy === 45) { const n = Math.floor((B.many * H.mothers * Math.max(0, Math.min(1, (flesh() - H.thin) / (100 - H.thin)))) / 100 + pick(100, key, m.day, B.no) / 100); B.many += n; B.lack += n * (H.full - H.calf) + n * H.calf; /* (A calf weighs what its mother gave it: so the herd as a whole lacks a whole grown beast for each.) */ }
    /* DEATHS: by age and by hunters; the thinnest when flesh gives out; all alike when there is no water. */
    const thin = B.body / B.many, now = flesh(); if (m.day % 10 === 3) die(m, B, Math.floor((B.many * H.dies * 10) / YEAR / 100 + pick(100, key + 5, m.day, B.no) / 100), Math.floor(thin), true);
    if (B.many > 0 && now < H.starves) die(m, B, part(B.many / 50, B.no, m.day + 3), Math.floor(thin * 0.8), false); if (B.many > 0 && B.dry > 3) die(m, B, part(B.many / 10, B.no, m.day + 7), Math.floor(thin), false);
    B.hungry = now < H.thin ? B.hungry + 1 : 0; if (B.hungry === 30 || B.dry === 4) { if (home >= 0) return; const b = burntShare(m, own); m.book.push({ no: m.book.length, day: m.day, what: 'hunger', at: B.at, size: B.many, because: b.no >= 0 && b.share >= 15 ? [[b.no, b.share]] : m.dry >= 0 ? [[m.dry, 100]] : [], says: { herd: B.no, snow: !away(B) && m.snow[B.at] > 120 * MM ? 1 : 0, out: away(B) ? 1 : 0, thirst: B.dry > 3 ? 1 : 0, weighs: Math.floor(thin), flesh: Math.floor(now) } }); }
  }
  /* WHAT LIES ON THE GROUND rots into it, a hundredth part a day when it is warm: then the grass there grows better (`rich`). */
  for (let c = 0; c < 65536; c += 1) { const d = m.dung[c]; if (d <= 0 || warm[c] <= 0) continue; const r = Math.min(d, part((d * Math.min(200, warm[c])) / 15000, c, m.day + 61)); m.dung[c] = d - r; tally.rotted += r; m.fed[c] += r; const k = Math.floor(m.fed[c] / H.feeds); if (k > 0) { m.fed[c] -= k * H.feeds; m.rich[c] = Math.min(400, m.rich[c] + k); } }
}
function burntShare(m: Maps, grounds: readonly number[]): { no: number; share: number } { const by = new Map<number, number>(); let all = 0; for (const g of grounds) for (const c of m.L.grounds[g].cells) { all += 1; if (m.ash[c] > 0 && m.ash[c] < 150 && m.burntBy[c] >= 0) by.set(m.burntBy[c], (by.get(m.burntBy[c]) ?? 0) + 1); } let no = -1, n = 0; for (const [k, v] of by) if (v > n) { no = k; n = v; } return { no, share: all === 0 ? 0 : Math.floor((n * 100) / all) }; }
