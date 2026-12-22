# LIFE TWO: ages, babies, and two human quirks (stands alone; everything named is in this repository)

You are working on a small simulated village. Its people have hunger, memories, values, loves and grudges, and they choose for themselves by rules, with no language model. A command prints one village's year in words, with the reason behind each choice read from the mind that made it. The owner, Luke, reads that year. He doesn't write code: he judges by reading.

**House rules:** `.claude/rules/core.md` and `AGENTS.md`. No database, no pages, no artwork. Nothing outside `app/lib/life/` may import this code yet; a check says so.

## Where things are
| File | What |
|---|---|
| `app/lib/life/village.ts` | The village: ground, food, founders, and the order of one minute |
| `app/lib/life/tell.ts` | The year in words (`Teller`) |
| `app/lib/life/core/` | The rules. Mostly in `core/sim/`: `Brain`, `Memories`, `Social`, `HardTimes`, `Population`, `Upbringing` |
| `app/lib/life/data/` | Their numbers |
| `scripts/life-year.cjs` | `node scripts/life-year.cjs 88` prints village 88's year (2 to 4 minutes) |
| `Temp/check-life-core.cjs` | The check; `--plants` breaks the code on purpose and must catch each break. `scripts/life-checks/` holds nine older checks it runs |

The code must stay pure: no clock, no `Math.random`, no page. Use `core/sim/steady.ts` for powers, logs and waves, so every browser agrees.

## What Luke said, on reading the year and hearing of two faults
- "about right, but fix the ages and the babies"
- "These two sounds like funny emergent quirks"

So the tone and the hardship stay. The two faults, now mended, were: the living stayed banded with someone who had died, and a hatred gave its smallest grievance as its reason. He wants both kept as things a mind does, not as slips of the code.

## Do them in this order

### 1. Ages: the calendar wins
The reader sees dates and ages side by side.

| Rule | Now | Make it | Where |
|---|---|---|---|
| Pregnancy | 60 days | about 274 days | `data/population.json`, `love.pregnancyMs` |
| Oldest age to carry a child | none | 45, for the one who carries (either of a couple can) | `generation()` in `core/sim/Population.ts`: the `couples` filter and the choice of `carrier` |
| Next child | at once | at least 18 months after a birth | the same filter; keep the last birth's date on `core/world/Npc.ts` |
| Childhood | 4 times too fast until 11 | a day a day | `age.childSpeed` in the same data |
| Founders | parents 40-60, children 18-30 | parents 30-44, with some small children | `foundersYears`, and `found()` in `village.ts` |

`bornCatchingUp` and `devChild` make children too: hold them to the same rules. `tell.ts` prints "Children grow up faster here than the calendar": it goes. If fewer births empty the villages, say so with the 20 seeds below and don't paper over it.

### 2. Babies: what a mind can do comes with age
Today a newborn chooses with a grown-up's brain: it steals, hates and is asked for food.

| Age | Can | Can't yet |
|---|---|---|
| 0 | Be carried, fed, missed, mourned | Walk, choose, remember a wrong, be asked for food |
| 1-4 | Walk near whoever raises it, take what is offered, like | Resent, forage, steal, refuse |
| 5-11 | Forage close by, resent, take food that isn't theirs | Love, join a band, leave |
| 12-17 | Everything but love | Have a child |

Fewer steps are fine if they read true. One small module (`core/sim/ages.ts`, `can(npc, what)`), asked in:
- `options` in `Brain.ts` and in `HardTimes.ts`;
- `minute()` in `village.ts` (`n.autonomous`; a carried baby is wherever its carrier is);
- `tick()` in `Social.ts` (who is free to talk, ask, refuse, hate);
- `add()` in `Memories.ts` (what a small child can hold against anybody; others may remember the child from its first day);
- `feedYoung` in `Population.ts` (feeds a child under 13 within 64 px, once an hour).

`Upbringing.ts` already knows who raised a child. If whoever carries a baby dies, somebody picks it up or it dies: the year says who, and why.

**Names:** two children never get one name (today there can be a "Nesin" and a "Nesin 2"). `hybridName` joins halves of the parents' names. Try other cuts, then `NAMES` in `village.ts`, before any number. The names of the dead are taken.

### 3. The dead stay
Somebody close to a dead person can stay bound to them: go where they were, keep a share for them, count them in, turn a living suitor down. It fades, or doesn't, by how deep the bond was and who they are. Not everybody, and not for ever by rule.
- Build it as a memory of the living one. Leave the clean-up on `npc-removed` in `village.ts` alone.
- To build on: `partner`, the LOYALTY value, `bandMate` memories, and `shock` in `Upbringing.ts` (grief, fading over 14 days). `Memories` forgets anybody who is gone, so the dead need a small record of their own.

### 4. The reason they give
A mind knows what weighed most, but what it says, to others and to itself, can be the smallest grievance. The year always prints both: "Fenn came to hate Orin. Asked why, Fenn says Orin took the last apple. What weighed most was ..."
- `reasons()` in `Memories.ts` gives them all; `because()` in `tell.ts` puts the worst first.
- How often the two differ comes from the person (values, firmness, mood), never a bare roll. The said reason is always a real memory of theirs. Gossip passes on the said one.

## Proof
- Each rule has a claim in `Temp/check-life-core.cjs`, and a break in `PLANTS` that you saw go red.
- Two runs of one seed are alike; another seed is another village.
- Twenty seeds for three years, before and after. **Before**, by today's rules: all twenty still had people after three years, but only just: 2 to 5 each, from 7 to 9 at the start (152 people in all became 68 after one year, 68 after two, 69 after three). 211 were born and 135 strangers came in; 417 starved, 10 died of crowding and 2 of old age. **Strangers keep them going:** village 11 was empty on day 1,039 and filled again only because some came.
- Then print village 88's year and give it to the coordinator: Luke reads it.
- If you find another slip that reads human, tell the coordinator before mending it.

## Not here
Storing food, sowing, and births that wait for a good year. Name them if they are needed; they are another piece.

## The seed runner
Save as `Temp/life-seeds.cjs` (git ignores it) and run `node Temp/life-seeds.cjs 1 2 3 4`. The twenty: 1 to 19, and 88. Four at a time take about 4 to 6 minutes on GitHub's computers.

```js
// Three years of some villages: node Temp/life-seeds.cjs 1 2 3 4   (one process a seed; people at each year's end, and why they went)
const { spawn } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const [first, ...rest] = process.argv.slice(2);
if (first !== '--one') {
  const ts = require('typescript');
  const from = path.join(__dirname, '../app/lib/life'), to = fs.mkdtempSync(path.join(os.tmpdir(), 'seeds-'));
  const build = (d) => { for (const e of fs.readdirSync(path.join(from, d), { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) build(f); else { fs.mkdirSync(path.join(to, d), { recursive: true }); const t = fs.readFileSync(path.join(from, f), 'utf8'); fs.writeFileSync(path.join(to, f.replace(/\.ts$/, '.js')), f.endsWith('.ts') ? ts.transpileModule(t, { compilerOptions: { module: 1, target: 7, esModuleInterop: true } }).outputText : t); } } };
  build('');
  let bad = 0;
  for (const s of [first, ...rest]) spawn(process.execPath, [__filename, '--one', to, s], { stdio: 'inherit' }).on('close', (c) => { if (c) { bad = 1; process.exitCode = 1; } });
} else {
  const [dir, seed] = rest;
  const { Village } = require(path.join(dir, 'village.js'));
  const v = new Village(Number(seed));
  const ends = [v.everyone.length], gone = {}; let born = 0, came = 0, most = v.everyone.length, emptyOn = null;
  v.brain.log.on((e) => { if (e.type === 'gone') gone[e.detail.cause] = (gone[e.detail.cause] ?? 0) + 1; if (e.type === 'born') born++; if (e.type === 'arrived') came++; });
  for (let d = 1; d <= 1095; d++) { v.step(1440); most = Math.max(most, v.everyone.length); if (!v.everyone.length && emptyOn === null) emptyOn = d; if (d % 365 === 0) ends.push(v.everyone.length); }
  console.log(`SEED ${seed} food ${v.foodSpots.length} people ${ends.join(' > ')} most ${most} born ${born} came ${came} gone ${JSON.stringify(gone)} empty ${emptyOn ?? 'never'}`);
}
```
