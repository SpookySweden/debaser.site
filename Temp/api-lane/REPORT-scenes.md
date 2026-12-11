STATE: done

# API-LANE scenes: PORTABLE: SCENES (CYCLICAL push 7)

## What was built (all new files)
- `app/lib/backdrops/cyclical/scenes.ts`, `Temp/check-cyclical-scenes.cjs`, `Temp/cyclical/mutate-scenes.cjs`. No shared or CYCLICAL-owned file edited.

## The API and how CYCLICAL wires it
```ts
import { idbBackend, newSceneStore, cleanName, fitsRow, type Scene } from './scenes';
const scenes = newSceneStore(idbBackend());           // opened lazily; no IndexedDB (server) => empty lists, refused saves
await scenes.save({ v: 1, name: 'my setup', savedAt: now /* passed in */, knobs, clock: { t, rate }, bodies, galaxy });
const list = await scenes.list();                     // [{ name, savedAt }] newest first
const s = await scenes.load('MY SETUP');              // Scene | null
await scenes.remove('MY SETUP');                      // boolean
```
Also: `encodeScene`, `decodeScene` (never throws; junk/truncated/wrong version/other background gives null), `cleanScene`, `cleanName`,
`sceneBytes`, `fitsRow` (3400, for a future account copy only), `memoryBackend()` for tests, `SceneBackend` (get/put/delete/keys).
Caps (exported): 256 bodies, 200 knob keys, depth 6, text 65536 chars (the IndexedDB cap), 50 scenes, name 24 chars of `A-Z 0-9 space - _ .`
(upper-cased; others dropped; spaces collapsed). `save` returns false when refused (bad scene, too big, store full, no IndexedDB).
`-0` round-trips (written as `{"$n":"-0"}`); NaN/Infinity are refused (encodeScene of such a scene gives '').

## Checks, word for word
- `node Temp/check-cyclical-scenes.cjs` (heavy-step --light): `check-cyclical-scenes: OK`
- `node Temp/cyclical/mutate-scenes.cjs`: `mutate-scenes: unplanted green, all 23 plants turned the check red` (full list in `Temp/api-lane/mutate-out.txt`)
- `npx tsc --noEmit -p .` (heavy-step, gaming PC): exit 0. `npx eslint app/lib/backdrops/cyclical/scenes.ts`: no output (clean).

## Plants (all red)
negative zero as 0; names not upper-cased; name cap 32; wrong version accepted; other-background tag accepted; body cap off by one;
`__proto__` knob reaches prototype; default DB = debaser-starfieldplus; default DB = debaser-cyclical; row room 3401; fitsRow strict;
replace refused in a full store; save keeps the raw name; cleaning writes into the input; Math.random in encode; clock read in save;
decode ignores the text cap; non-number galaxy accepted; list oldest first; remove of nothing reports true; list shows a text kept
under another key; non-finite knob let through; scene cap 5000.
Dropped as equivalent: removing the "no indexedDB" test (the ReferenceError would be caught by the try and resolve null anyway).
The first draft's check was too weak on the cap plant (it used the mutated constant): fixed by asserting `MAX_SCENES === 50`.

## Choices beyond the brief / QUESTION FOR CYCLICAL
- **Default database name is `debaser-cyclical-scenes`, not `debaser-cyclical`.** `omega-atlas.ts` opens `debaser-cyclical` at version 1 and
  creates only its `atlas` table. If the atlas opens first, a `scenes` table can never be added there without raising the version, and
  then the atlas's own `open(DB, 1)` would fail with a VersionError and silently keep nothing. A separate CYCLICAL-owned database avoids
  touching the atlas. If you want one database, the atlas must move to a versioned upgrade creating both tables (omega-atlas.ts is not mine to edit).
- Stored text is the encoded scene under the cleaned name as key; a text under a different key than its own name is ignored by list/load.
- `fitsRow` uses a local `SCENE_ROW_ROOM = 3400` (importing store.ts would pull non-pure code); the check reads store.ts and asserts the
  number and `JSON.stringify(row).length <= ROW_ROOM` measure are unchanged.
- Knob values must be JSON-plain (finite numbers, strings, booleans, null, arrays, objects); anything else makes the scene invalid.

## Not proved
- Real browser IndexedDB: idbBackend is run only against a small fake IndexedDB in the check (names, store creation, get/put/delete/getAllKeys, failed
  and throwing open, laziness). No browser drive; nothing is wired into the sandbox UI (not in my remit).
- Account row copy is not built (a database change).
