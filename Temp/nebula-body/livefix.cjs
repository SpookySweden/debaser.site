/* NEBULA BODY, push 1 as a patch against main's `nebulae.ts`: node Temp/nebula-body/livefix.cjs <in> <out> */
const fs = require('fs'); const [, , from, to] = process.argv; let s = fs.readFileSync(from, 'utf8').replace(/\r\n/g, '\n');
const sw = (a, b) => { if (s.split(a).length !== 2) throw new Error(`${s.split(a).length - 1} times: ${a.slice(0, 80)}`); s = s.replace(a, () => b); };
sw("import { awayBy, farNow } from './faraway';", "import { farNow } from './faraway';");
sw(` * NIGHT SKY (\`./faraway.ts\`): the clouds drawn away with everything far. A cloud is a soft thing of no one size, so it draws off by
 * the root here rather than the whole way: the great ones are left as small soft patches. The same list while nothing has moved.
 */
const CLOUD_OFF = 0.42;`, ` * NIGHT SKY (\`./faraway.ts\`): the clouds by night. A cloud is ONE BODY: it is never moved and never made smaller (Luke, 2026-12-23: "they are really
 * buggy and zip around as you zoom"; till then they drew away with everything far, near any star, one only passed too, and sprang back). Night dims it where
 * it stands, and only once you are really at a star: from \`NIGHT_FROM\` of the way. The same list while nothing has moved.
 */
const NIGHT_FROM = 0.5;`);
sw("export function drawnOff(clouds: readonly Cloud[], camera: Camera): readonly Cloud[] {\n  const { along } = farNow;", "export function drawnOff(clouds: readonly Cloud[], camera: Camera): readonly Cloud[] {\n  const along = smooth(NIGHT_FROM, 1, farNow.along);");
sw("  const moved = (c: Cloud): Cloud => {\n    const off = Math.hypot(c.x - x, c.y - y, c.z - z);\n    const by = awayBy(along, off) ** CLOUD_OFF;\n", "  const dimmed = (c: Cloud): Cloud => {\n    const off = Math.hypot(c.x - x, c.y - y, c.z - z);\n");
sw("const left = c.kind === 'dark' ? Math.max(0, 1 - 3 * along) :", "const left = c.kind === 'dark' ? 1 - along :");
sw("return { ...c, strength: (c.strength ?? 1) * left, x: x + (c.x - x) * by, y: y + (c.y - y) * by, z: z + (c.z - z) * by };", "return { ...c, strength: (c.strength ?? 1) * left };");
sw("list: clouds.map(moved).filter(", "list: clouds.map(dimmed).filter(");
// The hollow round the followed star, a share of the screen wide: gone, with all that only it used.
const a = s.indexOf("  // The hollow a sun has blown in it, seen clear round that sun:"), b = s.indexOf("  const facingGain = step === GRID ? 2 : 1.6;"); if (a < 0 || b < a) throw new Error('hollow'); s = s.slice(0, a) + s.slice(b);
const c = s.indexOf("      // Clear round its sun, ragged (its lumps stand into it), and its inner edge alight."), d = s.indexOf("      // (What is beside it and above it: the last few,"); if (c < 0 || d < c) throw new Error('clear'); s = s.slice(0, c) + s.slice(d);
sw("      let dense = d * thin;", "      const dense = d * thin;");
sw("/** The hollow a sun has blown in its cloud: how big, as a share of the cloud's size and at the most of the picture's width. */\nconst HOLLOW = { size: 0.28, most: 0.19, least: 0.09, near: 2.2 };\n", '');
sw("        GAS.edge = edge;\n", "        GAS.edge = 0;\n");
sw("let own = Math.max(glow > 0.4 ? 0.55 * smooth(0.4, 1, glow) * (0.4 + 0.6 * tint) : 0, edge * 0.75) * (1 - far);", "let own = (glow > 0.4 ? 0.55 * smooth(0.4, 1, glow) * (0.4 + 0.6 * tint) : 0) * (1 - far);");
sw(" * (1 + 0.8 * edge) * light;", " * light;");
sw("own = Math.max(sunLight.amount, edge * 0.75) * (1 - far);", "own = sunLight.amount * (1 - far);");
fs.writeFileSync(to, s);
const left = [...s.matchAll(/\b(HOLLOW|awayBy|CLOUD_OFF|hollowTo|sunX|sunY)\b/g)].map((m) => m[0]); console.log(left.length === 0 ? 'nothing of it left behind' : `still named: ${[...new Set(left)].join(', ')}`);
