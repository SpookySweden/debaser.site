// THE TEN STANDS of the land's board: one world, one hour, one landing. NEVER CHANGE ONE. A picture is only worth laying beside an older one if it was taken from the same place.
// The world and the landing are those of Temp/round-ground/fall.cjs; `at`, `height` and `yaw` are what world.cjs river() found on 25 December 2026, written down here so that no later land can move the stand.
const D = Math.PI / 180;
const ANEW = process.env.BOARD_LANDING ? JSON.parse(require('node:fs').readFileSync(process.env.BOARD_LANDING, 'utf8')) : null, WORLD = ANEW?.world ?? 'temperate:3', HOUR = { az: 330, high: 38 }, W = 600, H = 323, FOV = 74;
const LANDING = { at: [-0.5178650759145166, -0.4261627081493106, -0.7417554242005227], height: 677.7251330841625, river: [-0.5178655549459867, -0.4261633570332834, -0.7417547169533927], water: 42127644, half: 4.634274959540488, yaw: -2.0031972255323915, /** How high the ground is DRAWN there, by which a later land is told to be higher or lower. */ drawn: 677.7297314869752 };
/** THE DAY THE LAND CHANGES (Temp/bones-day): a landing found anew, as a file (BOARD_LANDING). All ten are then seen from there, as a round of its own beside the one from the old stands; the old stands themselves never move. */
if (ANEW !== null) { const l = ANEW; Object.assign(LANDING, { at: l.at, height: l.height, river: l.river, water: l.water, half: l.half, yaw: l.yaw, drawn: null }); }
/** The fall's own line of how far down one looks at a height (degrees), copied from fall.cjs: if that one is ever changed, the board stays. */
const LOOK = [[0.23, -5], [1.2, -9], [2.2, -16], [3.6, -21], [5, -24], [5.6, -33], [6.18, -49], [6.95, -80]];
const bend = (P, x) => { const n = P.length; if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; const s = P.slice(1).map((p, k) => (p[1] - P[k][1]) / (p[0] - P[k][0])), m = P.map((_, k) => k === 0 ? s[0] : k === n - 1 ? s[n - 2] : s[k - 1] * s[k] <= 0 ? 0 : (2 * s[k - 1] * s[k]) / (s[k - 1] + s[k])); let k = 0; while (x > P[k + 1][0]) k += 1; const w = P[k + 1][0] - P[k][0], t = (x - P[k][0]) / w, a = t * t; return (1 + 2 * t) * (1 - t) ** 2 * P[k][1] + t * (1 - t) ** 2 * w * m[k] + a * (3 - 2 * t) * P[k + 1][1] + a * (t - 1) * w * m[k + 1]; };
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
/** The fall's twenty seconds: how high at a share of the way. */
const TOP = Math.log10(1.4 * 6371000), LOW = Math.log10(1.7), SECONDS = 20, FPS = 15;
const heightAt = (t) => { const e = 0.09, v = t < e ? (t * t) / (2 * e) : t > 1 - e ? 1 - e - ((1 - t) * (1 - t)) / (2 * e) : t - e / 2; return 10 ** (TOP + (LOW - TOP) * (v / (1 - e))); };
/** An eye. up: metres over the ground at the landing; turn: degrees to the left of the fall's way; pitch: degrees, the fall's own if not told. */
function eyeOf(C, { up, turn = 0, pitch, at = LANDING.at, height = LANDING.height }, rise = 0) { const x = Math.log10(up), p = (pitch ?? bend(LOOK, x)) * D, back = smooth((x - 2) / 1.6); return C.eyeAt(at, height + rise, up, LANDING.yaw + turn * D, p, FOV, W, H, (back * up) / Math.tan(-p)); }
const VIEWS = [
  { key: 'ball', name: 'BALL', up: 1.4 * 6371000 },
  { key: 'map', name: 'MAP', up: 1.8e6 },
  { key: 'coast', name: 'COAST', up: 1.6e5 },
  { key: 'country', name: 'COUNTRY, 15 KM', up: 15000 },
  { key: 'three', name: 'FROM 3 KM', up: 3000 },
  { key: 'mountains', name: 'MOUNTAINS, 700 M', up: 700 },
  { key: 'valley', name: 'VALLEY, 160 M', up: 160 },
  { key: 'seventeen', name: 'FROM 17 M', up: 17 },
  // Moved once, on 25 December 2026, two metres on along the bank: the land's record had grown a tree in front of the bend. All rounds were drawn anew from here. Not to be moved again.
  { key: 'bank', name: 'THE BANK, UP THE RIVER', up: 1.7, at: [-0.5178648985166218, -0.42616296600046355, -0.74175539990893], height: 677.7467336612285 },
  { key: 'river', name: 'THE RIVER, CLOSE BY', up: 1.7, turn: 35, pitch: -26 },
];
if (process.env.BOARD_LANDING) { /* (Row 10 looks AT the river: to the left on the old bank, to whichever side it lies on a new one.) */ const q = LANDING.at, l = Math.hypot(q[0], q[2]), e = [q[2] / l, 0, -q[0] / l], n = [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]], d = q.map((c, k) => LANDING.river[k] - c), way = Math.atan2(d[0] * n[0] + d[1] * n[1] + d[2] * n[2], d[0] * e[0] + d[1] * e[1] + d[2] * e[2]) - LANDING.yaw, left = Math.sin(way) > 0; for (const v of VIEWS) { delete v.at; delete v.height; if (v.key === 'river' && !left) v.turn = -v.turn; } }
module.exports = { WORLD, HOUR, W, H, LANDING, VIEWS, SECONDS, FPS, eyeOf, heightAt };
