// D5 (Luke, 2026-12-18): OMEGA starts on AUTO again, so DETAIL steps down by itself on a slow machine. Exact-once, CRLF-aware edits.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
function edit(rel, pairs) {
  const f = path.join(ROOT, rel);
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  let s = raw.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`${rel}: not once: ${a.slice(0, 80)}`);
    s = s.replace(a, () => b);
  }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
  console.log('edited', rel);
}

edit('app/lib/backdrops/cyclical/def.ts', [
  [
    "  // DETAIL HIGH (it came AUTO; AUTO is still a choice).\n  detail: 'high',\n",
    "  // DETAIL AUTO (D5, Luke, 2026-12-18: it steps down by itself when the frames run slow, and back up; ONE LOOK had made it HIGH,\n  // which never steps). AUTO starts at HIGH, so a quick machine sees what HIGH draws.\n  detail: 'auto',\n",
  ],
]);

edit('app/lib/backdrops/cyclical/looks.ts', [
  [
    " * own colours on the site's NIGROSINE ground, DETAIL HIGH, GRID 4 px,",
    " * own colours on the site's NIGROSINE ground, DETAIL AUTO (D5, 2026-12-18; it was HIGH from 12-12: `OMEGA_ONE_LOOK_BASE`), GRID 4 px,",
  ],
  ["export const OMEGA_DEFAULT: Values = {\n  // How it is drawn.\n  detail: 'high',\n", "export const OMEGA_DEFAULT: Values = {\n  // How it is drawn.\n  detail: 'auto',\n"],
  [
    "export const OMEGA_OLD_DEFAULTS: Values = { detail: 'auto' };\n",
    "export const OMEGA_OLD_DEFAULTS: Values = { detail: 'auto' };\n\n" +
      "/**\n" +
      " * D5 (Luke, 2026-12-18): DETAIL comes AUTO again, as it did before ONE LOOK. What the defaults were from ONE LOOK until then, where\n" +
      " * they differ from today's: a stored copy written in those days (`_d: 2`, `store.ts`) that holds any setting left DETAIL out\n" +
      " * when it was HIGH, and keeps HIGH.\n" +
      " */\n" +
      "export const OMEGA_ONE_LOOK_DEFAULTS: Values = { detail: 'high' };\n\n" +
      "/**\n" +
      " * What a list of SAVED SETTINGS written from ONE LOOK until D5 (`_sb: 2`) was stored lean against: the one default as it was then,\n" +
      " * DETAIL HIGH. FROZEN like `OMEGA_DEFAULT`, so every such entry loads with exactly the values it had.\n" +
      " */\n" +
      "export const OMEGA_ONE_LOOK_BASE: Values = { ...OMEGA_DEFAULT, ...OMEGA_ONE_LOOK_DEFAULTS };\n",
  ],
]);

edit('app/lib/backdrops/store.ts', [
  [
    "import { OMEGA_DEFAULT, OMEGA_OLD_DEFAULTS, OMEGA_OLD_SAVED_BASE } from './cyclical/looks';",
    "import { OMEGA_DEFAULT, OMEGA_OLD_DEFAULTS, OMEGA_OLD_SAVED_BASE, OMEGA_ONE_LOOK_BASE, OMEGA_ONE_LOOK_DEFAULTS } from './cyclical/looks';",
  ],
  [
    "const MOVED_DEFAULTS: Readonly<Record<string, Values>> = { starfieldplus: STARFIELD_PLUS_OLD_DEFAULTS, cyclical: OMEGA_OLD_DEFAULTS };\nconst DEFAULTS_STAMP = 2;\n",
    "// D5 (Luke, 2026-12-18): DETAIL comes AUTO again. A copy stamped `_d: 2` was written while it came HIGH, and keeps HIGH; OMEGA's\n" +
      "// copies written since carry `_d: 3`. Each background has its own stamp (STARFIELDPLUS's stays 2), and what a copy holding knobs\n" +
      "// was written against, by the stamp it carries (`other`: no stamp, or any but these).\n" +
      "const DEFAULTS_STAMPS: Readonly<Record<string, number>> = { starfieldplus: 2, cyclical: 3 };\n" +
      "const MOVED_DEFAULTS: Readonly<Record<string, { readonly other: Values; readonly [stamp: number]: Values }>> = {\n" +
      "  starfieldplus: { other: STARFIELD_PLUS_OLD_DEFAULTS },\n" +
      "  cyclical: { other: OMEGA_OLD_DEFAULTS, 2: OMEGA_ONE_LOOK_DEFAULTS },\n" +
      "};\n" +
      "/** What a stored copy holding knobs was written lean against, where it differs from the def's defaults now; none for one up to date. */\n" +
      "function movedFor(id: string, held: Record<string, unknown>): Values | undefined {\n" +
      "  const moved = MOVED_DEFAULTS[id];\n" +
      "  if (moved === undefined || held._d === DEFAULTS_STAMPS[id]) return undefined;\n" +
      "  return (typeof held._d === 'number' ? moved[held._d] : undefined) ?? moved.other;\n" +
      "}\n",
  ],
  [
    " * CLASSIC, and is read against that: every entry loads with exactly the values it had. A list written since carries `_sb: 2`.\n */\nconst SAVED_BASES: Readonly<Record<string, Values>> = { cyclical: OMEGA_DEFAULT };\nconst LEGACY_SAVED_BASES: Readonly<Record<string, Values>> = { cyclical: OMEGA_OLD_SAVED_BASE };\nconst SAVED_BASE_STAMP = 2;\n",
    " * CLASSIC, and is read against that: every entry loads with exactly the values it had. A list written from then carried `_sb: 2`,\n" +
      " * read against the one default as it was until D5 (2026-12-18, DETAIL HIGH); one written since carries `_sb: 3`.\n */\n" +
      "const SAVED_BASES: Readonly<Record<string, Values>> = { cyclical: OMEGA_DEFAULT };\n" +
      "const ONE_LOOK_SAVED_BASES: Readonly<Record<string, Values>> = { cyclical: OMEGA_ONE_LOOK_BASE };\n" +
      "const LEGACY_SAVED_BASES: Readonly<Record<string, Values>> = { cyclical: OMEGA_OLD_SAVED_BASE };\n" +
      "const SAVED_BASE_STAMP = 3;\n",
  ],
  [
    "  const old = MOVED_DEFAULTS[def.id];\n  const before = old !== undefined && held._d !== DEFAULTS_STAMP && def.knobs.some((knob) => knob.key in held);\n",
    "  const old = movedFor(def.id, held);\n  const before = old !== undefined && def.knobs.some((knob) => knob.key in held);\n",
  ],
  [
    "  const base = held._sb === SAVED_BASE_STAMP ? SAVED_BASES[def.id] : (LEGACY_SAVED_BASES[def.id] ?? SAVED_BASES[def.id]);\n",
    "  const base = held._sb === SAVED_BASE_STAMP ? SAVED_BASES[def.id] : held._sb === 2 ? (ONE_LOOK_SAVED_BASES[def.id] ?? SAVED_BASES[def.id]) : (LEGACY_SAVED_BASES[def.id] ?? SAVED_BASES[def.id]);\n",
  ],
  [
    "  if (lean !== undefined && MOVED_DEFAULTS[lean.id] !== undefined && lean.knobs.some((knob) => knob.key in stored)) stored._d = DEFAULTS_STAMP;\n",
    "  if (lean !== undefined && MOVED_DEFAULTS[lean.id] !== undefined && lean.knobs.some((knob) => knob.key in stored)) stored._d = DEFAULTS_STAMPS[lean.id];\n",
  ],
]);

edit('Temp/check-cyclical-sandbox.cjs', [
  [
    "  // (DETAIL comes as HIGH since ONE LOOK, 2026-12-12; AUTO's ladder is what this section tests, so it is asked for.)\n  const AUTO_VALUES = { ...values, detail: 'auto' };\n",
    "  // D5 (Luke, 2026-12-18): DETAIL comes AUTO again, so the ladder below runs on the default itself, as a fresh visitor's sky does.\n" +
      "  assert.equal(values.detail, 'auto', 'DETAIL comes AUTO (D5): the default steps down on a slow machine');\n" +
      "  const AUTO_VALUES = values;\n",
  ],
]);
