# SPEC: LEAGUEBOT BUILDS, a build searcher with every change noted, plain-word build questions, and a Deadlock-inspired LEAGUEBOT (card R1205-08; 2026-12-05)

Status: **scouted, waiting on Luke's four answers; free models cut after his "fork" question (2026-12-05)** (under "Questions for Luke"; each has a default, so a builder can
start on push 1 before they arrive). Written by the LEAGUEBOT BUILDS SCOUT, which built nothing, installed nothing and
signed in to nothing. REUSE CARD: `I:\DEBASER\sessions\reuse-cards\R1205-08.md` (the builder commits it as
`docs/catalogue/cards/R1205-08.md`). No database table: every new thing is a file on SERVER or a memory cache.
`SPEC-leaguebot.md`, `SPEC-leaguebot-live-champs.md`, `SPEC-leaguebot-timescale.md` and `SPEC-leaguebot-20.md` still
apply: no Riot key needed, the same sources, Riot's rules, the art rule, Riot's notice at the foot of the page.

## Luke's words
> "new feature for leaguebot planned, first of all a comprehensive build searcher for the current patch, and if results
> are low, the most recent patch, while displaying changes in the form of clear notes, all noted, as well as this, the
> ability to ask in plain words, like a smart faq, to find a build based on a description, use the business api tokens
> and all the foree models and everyting you can think of for most efficient tokenisation and referancing, take some
> inspiration from the valve game deadlock for displaying stats and the ui, their information expression is effective."
> (2026-12-05, typed)

His answers (the coordinator's question box, 2026-12-05):
- What should answer the plain-word questions? "i want all the associations made en masse now using prolonged default
  tags and every ingenious method you can think of combined into one solution."
- Who can use the plain-word build search? "Everyone, visitors too".
- Which changes should the notes cover? "Both (Recommended)": what this patch changed for that champion and its items
  (Riot's patch notes), and how the popular build itself shifted since the last patch.
- How much of LEAGUEBOT should the Deadlock-inspired look change? "All of LEAGUEBOT".

## What it means (the scout's reading, confirming the coordinator's)
The coordinator read Luke's first answer as: tag everything once per patch, in bulk, with paid Claude, then match
visitors' questions against those tags almost for free. **Confirmed, with four additions** that make it work better:
1. **Example questions written ahead of time.** For each build, the same bulk pass writes about ten questions a real
   player might type that the build answers ("tanky ap top that can split push"). A visitor's question is then usually
   close to one of these, and a plain word search finds it. No model is needed at question time for most questions.
2. **Slang and synonyms, written once.** Every tag gets its own list of words people use for it ("anti-heal",
   "grievous", "GW", "vs healers", "antiheal"). Item nicknames come too ("ie", "botrk", "rabadon"). A question in
   gamer shorthand matches without a model.
3. **A model turns a question into tags, never into an answer.** When a model is needed, it may only pick names from the
   fixed tag list and champion list. The answer is always built from the real build data. A model can't invent an item,
   a win rate or a build, and a visitor can't talk it into saying anything, because nothing it writes reaches the page.
4. **Answers are cached by meaning.** What is kept for a question is its tags, not the build list. Tags stay right across
   patches, so a question answered once is answered free from then on. Each new patch only reruns the search.

## What Luke sees, step by step
1. **A new BUILDS tab** opens LEAGUEBOT's row (`BUILDS STATS LIVE REVIEW TIME BUILD IMPROVE`; where it sits is question
   4). It needs no Riot name typed, so a visitor can use it straight away. Its one-line help: `Every champion's build
   this patch. Ask in plain words, or pick a champion.`
2. **At the top, one box:** `ASK FOR A BUILD`, with grey example text that changes each visit (`tanky ap top`, `adc that
   beats assassins`, `easy jungler for a new player`). Beside it, `CHAMPION` and `ROLE` pickers and a `RANK` picker
   (default Emerald and up; U.GG's default).
3. **Pick a champion** (or click an answer) and the **build card** opens, laid out in phases, Deadlock style:
   - The header: champion, role, `PATCH 26.23`, games and win rate (`48,912 GAMES · 51.8% WIN · 12.4% PICKED`).
   - **When this patch has too few games** (under 1,000 for that champion, role and rank), the card says so and shows
     last patch beside it: `26.23 HAS 412 GAMES: TOO FEW TO TRUST. SHOWING 26.22 (8,904 GAMES).` One key switches
     between them. On a new patch's first days, most cards will fall back.
   - Rows: `START` (items, potions), `CORE` (the three-item core, with its own win rate and games), `BOOTS`,
     `SITUATIONAL` (4th, 5th and 6th item options, each with its games and win rate), `RUNES` (keystone, paths, shards),
     `SPELLS`, `SKILLS` (the max order `E > Q > W` and the first levels).
   - Each item is a small **item card** (see the restyle): Riot's icon, name, cost, the stat lines in their family
     colour. Pointing at it opens the full tooltip.
   - Keys: `OPEN IN BUILD` (it fills the BUILD planner), `COPY AS ITEM SET` (the existing item-set copy),
     `OTHER BUILDS` (the second and third most played cores).
4. **WHAT CHANGED**, folded under the card's header, open by default when this patch touched the champion:
   - `RIOT CHANGED`: this champion's changes and those of each item in the build, one line each, old to new:
     `E: STUN 1.4S → 1.6S` with a `▲ BUFF` / `▼ NERF` / `◆ CHANGED` word. Grouped champion first, then items, then runes.
   - `NOT IN THE NOTES`: numbers that changed in Riot's game files but that the patch notes don't mention (found by
     comparing this patch's Data Dragon files with last patch's). Labelled as found that way.
   - `THE BUILD SHIFTED`: how the popular build moved since last patch, in plain lines: `RIFTMAKER CORE: 41% → 28% OF
     GAMES`, `NEW: STORMSURGE IN THE CORE (19%)`, `KEYSTONE: ELECTROCUTE OVERTOOK FIRST STRIKE`, `WIN RATE 50.1% → 51.8%`.
   - One sentence at the top in plain words, written ahead of time: `Buffed this patch: her stun lasts longer, and
     players moved off Riftmaker.`
5. **ASK** something and the answers appear as a short list of build cards, best first. Each shows **why it matched**:
   the tags it fit (`TANKY · AP · TOP · SPLIT PUSH`), and a quiet line saying how the question was understood:
   `READ AS: TANK, AP DAMAGE, TOP LANE, SPLIT PUSHING`. A wrong reading can be fixed by clicking a tag off. The list
   below updates at once, with no model needed. Under the list: `ANSWERED BY: THE QUICK MATCHER` (or `CLAUDE`, or
   `SAVED ANSWER`), so Luke can see which rung did the work.
6. **TAGS everywhere.** Every build card shows its tags as chips. Clicking one searches for it (`ALL BUILDS: ANTI-HEAL`).
7. **PATCH NOTES section** at the foot of BUILDS: every change in this patch, all noted, Deadlock's line-per-change
   style, grouped CHAMPIONS / ITEMS / RUNES / NOT IN THE NOTES, each linking to its build card. A link to Riot's page.
8. **All of LEAGUEBOT changes look** (the restyle, last): every tab's numbers, stat lines and item rows wear the same
   Deadlock-inspired display: stat families in four colours, compact numbers, short line first and detail on demand.

## Data sources and fallbacks
Patch names: Riot calls the patch 26.23; Data Dragon calls it `16.23.1`; U.GG `16_23`; Community Dragon `16.23`. One
small function maps them (fetched and checked 2026-12-05: Data Dragon's newest is `16.23.1`).

| Need | Source (first) | Fallback | Checked by the scout |
|---|---|---|---|
| Builds per champion, role, rank, patch | U.GG's stats files: `stats2.u.gg/lol/1.5/overview/<16_N>/ranked_solo_5x5/<championKey>/<version>.json`; the version per patch from `static.bigbrain.gg/.../ugg-api-versions.json` | 1) the last good copy kept on SERVER; 2) OP.GG's MCP `lol_get_champion_analysis` (current patch only, text) | Fetched Ahri, 26.23: 513 KB, updated 2026-12-04, 13 slots per entry (runes, spells, start items, core, skill order, later items, overall games and wins, shards). Old patches (26.1) still served. Roles: U.GG's numbers (5 = mid, confirmed with Ahri). |
| Thin-patch rule | U.GG's games count on each entry | the previous patch's file, same address with `16_(N-1)` | Ahri mid has 1.3M games all ranks, off-roles a few hundred: the rule matters per role. |
| Riot's changes | Riot's patch-notes page `leagueoflegends.com/en-us/news/game-updates/league-of-legends-patch-<26>-<23>-notes/`: its `__NEXT_DATA__` holds the change blocks (`patch-change-block`) with `⇒` lines | 1) the Data Dragon diff alone (numbers, no words); 2) the LoL Wiki page `V26.23` (CC BY-SA: only with Luke's OK, attributed) | Fetched 26.23: 34 change blocks, 144 `⇒` lines. The shorter address `patch-26-23-notes` is a 404. |
| Changes not in the notes | Data Dragon `champion/<Name>.json`, `item.json`, `runesReforged.json` for this version and the last, compared | Community Dragon folders `16.22` and `16.23` | Both are versioned and kept. |
| Items, runes, champions | Data Dragon (already loaded by `static-data.ts`); stat shards from `runes/rune-numbers.ts` | none needed | |
| Tag seeds | Data Dragon tags (items: `Damage`, `SpellBlock`, `Boots` ... ; champions: `Fighter`, `Mage` ...), Meraki's item `nicknames` and champion `roles` | Claude writes them | Meraki's "latest" looks stale (Aatrox last changed 25.04): seeds only, never numbers. |

Fetches happen on SERVER in the per-patch script, never per visitor. All of them go through `safe-fetch.ts` with the
hosts allowed, with the existing backoff on "slow down".

## Where it lives (files, no database)
`I:\DEBASER\leaguebot-builds\` (env `LEAGUEBOT_BUILDS_DIR`, like the advice notes):
- `<patch>\builds\<alias>.json`: each champion's builds, decoded and cut down (about 5 KB from 500 KB): per role and rank,
  the top cores, items, runes, skills, games and wins. Rewritten daily (U.GG refreshes daily).
- `<patch>\index.json`: every build in one list for the search, with its tags (about 1-2 MB).
- `<patch>\notes.json`: Riot's changes, the not-in-the-notes changes and the build shifts, per champion and item.
- `<patch>\tags.json`: the tags Claude wrote for champions, items, runes and builds, with the example questions.
- `vocabulary.json`: the standing tag list with synonyms (changes rarely, reviewed when it does).
- `asks.json`: the answer cache (normalised question → tags), kept across patches, capped at 50,000 entries.
- `spend.json`: what the business key has spent on visitors' questions, per day, and the ceiling.
- `_batches.json`: batches sent and not yet collected (as the advice script keeps).
In development and checks, a recorded set in `app/lib/leaguebot/fixtures/builds/` stands in (mock data source).

## The tagging pipeline (paid Claude, once per patch)
**Who runs it:** `scripts/leaguebot-builds.mjs` on SERVER (heavy step through the shared lane), started by a scheduled
task once a day (`check`). It does nothing unless something is new. Its steps:
1. `check`: has Data Dragon a new version? If not, refresh only the U.GG builds (daily) and stop.
2. `fetch`: U.GG files for every champion, this patch and last; decode; write `builds\`. Riot's notes page; Data Dragon
   both versions.
3. `notes`: parse Riot's change lines; diff Data Dragon; work out the build shifts. All without a model.
4. `submit`: one Message Batch to Anthropic, prepared as in "Cost" below. `--dry` prints the plan and the price first.
5. `collect` (the next run): check every answer against the fixed shape, keep the good ones, ask again once for the rest.
   Then rebuild `index.json`.
- **Mid-patch:** a build that appears mid-patch (a new popular core) gets tags from its items and runes straight away,
  with no model. The next day's small top-up batch (a few cents) writes its own tags and questions.

**What Claude writes (one request per champion):** the shared words (cached; see below) carry the tag vocabulary and
the rules. Each request carries one champion's kit (Data Dragon's spell texts), its builds this patch (item and rune
names), and its parsed changes. It answers in a fixed JSON shape:
- **champion tags** (standing; rewritten only when Riot changed the champion): damage type, range, strengths
  (`burst`, `poke`, `engage`, `peel`, `split push`, `scaling` ...), difficulty, `new-player friendly` or not;
- **per build:** its tags, a one-line `what this build is for`, and about ten example questions;
- **the champion's change sentence** for WHAT CHANGED, in its own words (Riot's text stays Riot's: shown as change
  lines and a link, never copied as prose);
- **buff, nerf or changed** for any change line the program could not judge from numbers alone.
Items (about 200 Summoner's Rift items) and runes go in groups of twenty, in the same batch: tags, synonyms, nicknames.
The vocabulary itself (about 250 tags in families: role, damage, style, defence, counters, phase, difficulty, economy)
is written once by Claude, read by a builder, and kept. New tags come only through that review.

**Checks before anything is kept:** every tag is in the vocabulary; every build named is a real one; lines within
lengths; no numbers in Claude's sentences (the page prints Riot's and U.GG's numbers, never a model's).

**No free models in this pipeline** (Luke's "fork" question; the comparison is in "Free models: where they help, and
where they are a detour" below). Claude writes everything in one batch. The example questions and synonyms that widen
the quick matcher come from that same batch, for pennies. Only public game text goes to Claude: champion kits, item
names, Riot's patch notes. Nothing of Luke's, no visitor's question, no key.

## Cost of the bulk tagging (per patch; prices from the `claude-api` skill, cached 2026-11-03)
Per million tokens: Haiku 5.5 $0.10 in / $0.50 out; Sonnet 5.5 $2 / $10; Opus 5.5 $4 / $20. The Batch API halves
these. A cached read costs a tenth of the input price or less. The smallest prefix that caches on these models is 512
tokens.
- About 200 requests a patch: about 172 champions, plus item and rune groups.
- Each request: about 4,000 tokens of shared words (cached, the same in every request, and put first), about 3,500 of its
  own, and about 1,500 written back.
- **Sonnet 5.5 (recommended): about $2.50 a patch, so about $5 a month at two patches a month.**
- Haiku 5.5: about $0.15 a patch, with weaker judgement on playstyle. Opus 5.5: about $5 a patch.
- Plus a one-off vocabulary pass, under $1.
- The script's `--dry` prints the real figure from the token counter before sending, and refuses to send above a
  per-run cap ($10, changeable).
- Caching tricks used: the shared words go first and are byte-identical in every request, with a 1-hour cache since
  a batch may take a while to start. The model id is fixed per run (caches belong to one model). Requests are
  ordered so the cache warms once.

## The plain-word ask path (visitors too)
Every question goes down a ladder. It stops at the first rung that is sure:

| Rung | What it does | Cost |
|---|---|---|
| 0. The answer cache | the question, normalised (lower case, spelling folded, words sorted), looked up in `asks.json` | free |
| 1. The quick matcher | MiniSearch over every build's tags, synonyms, nicknames and example questions, plus champion, role and item names found by exact match. It is "sure" when the top score is high and well clear of the next. | free, on SERVER, milliseconds |
| 2. Claude Haiku 5.5 | turns the question into tags, on the business key. The vocabulary (about 2,500 tokens, no synonyms) is the cached shared words; the question is the only new text. Low effort, an answer of about 60 tokens. | about $0.0003 a question (worked below) |
| — | Claude held (ceiling reached, or Anthropic down) | rung 1's best guess, saying `A QUICK GUESS: THE CLEVER MATCHER IS RESTING` |

No free model answers visitors (see the comparison below: slower, often unavailable, one not allowed for European
visitors, one that may keep visitors' words).

**Rung 2's price, worked out** (Haiku 5.5: $0.10 in, $0.50 out per million tokens; cached reads a tenth). Thinking is
off for this job (allowed on Haiku 5.5 at low effort), and the answer is a fixed JSON shape.
- With the cache warm: 2,500 cached tokens ≈ $0.00003, plus about 100 new tokens ≈ $0.00001, plus about 60 written
  ≈ $0.00003. That is about **$0.0001**.
- With the cache cold (the first question after five quiet minutes): the cache write adds about $0.0003.
- Call it $0.0003 a question at the worst. $1 a day is then at least 3,000 Claude-answered questions.
- Time: not measured yet (expected 1-3 seconds for an answer this short). Push 5 measures it on SERVER and writes the
  real figure here.

Whatever rung answers, its tags are checked against the vocabulary (anything else dropped), saved in the cache, and the
search runs locally on them. The answer is always real builds from `index.json`.

**Hard caps (defaults; question 2 sets the money one):**
- **Business key, visitors' questions:** a daily ceiling of **$1** (at least 3,000 Claude-answered questions), and a monthly
  hard stop of $20. Before each call the worst case is added to today's spend (as `tagging.ts` does). Past the ceiling
  Claude isn't called until midnight. Kept in `spend.json`, never in the database. The bulk tagging has its own per-run
  cap, above.
- **Per visitor:** 20 questions an hour and 60 a day, signed in or not, counted in memory by a hashed address with a
  daily salt (nothing stored; `createKeeper`). Over the limit: `THAT'S A LOT OF QUESTIONS: PICK A CHAMPION, OR TRY
  AGAIN IN 20 MINUTES`. Clicking tags and pickers is never limited (it never reaches a model).
- **Site-wide:** Claude calls at most 300 an hour (`createCeiling`).
- **The question itself:** 200 characters at most, plain text, one at a time per visitor. It goes to a model only as
  data inside a fixed frame, and only tags come back.
- **Cached answers are free** and are served even when every limit is reached.
- A daily line in the existing ledger (`npm run ask -- ledger`): questions by rung, cache hits, dollars.

## Free models: where they help, and where they are a detour
Luke, 2026-12-05 (through the coordinator): "okay make sure its efficient, using free models may just be a fork in the
process. look into it". **The answer: he is right for this feature. Free models are cut from both paths.** The numbers:

**What the free models actually did on this machine** (`I:\DEBASER\free-models\ledger.jsonl`, 5,090 lines,
2026-11-30 to 2026-12-05, worked out by the scout on 2026-12-05; seconds are for answers that came back):

| Route | Answered / asked | Typical wait (half were faster) | Slow wait (9 in 10 faster) | Why it failed |
|---|---|---|---|---|
| Gaming PC's own model | 3,097 / 3,193 (97%) | 10.0 s (short jobs 5.2 s) | 22.9 s | the PC is off, busy or in a game; **out now: its card fan failed** |
| Groq | 121 / 337 (36%) | 1.2 s | 1.9 s | 201 of 216 failures: its free day (1,000 requests, 200,000 tokens) was already half used, the half kept for sessions |
| Gemini (free key) | 91 / 110 (83%) | 13.8 s (short jobs 1.2 s) | 34.8 s | timeouts, unreachable, bad answers |
| OpenRouter `:free` | 776 / 889 (87%) | 13.0 s (short jobs 8.0 s) | 26.5 s | rate limits (66), empty answers (38) |
| No free model free at all | 0 / 411 | — | — | 363 times nothing was available |

**What the free tiers allow** (official pages read 2026-12-05 by a research agent; the deciding words quoted):

| Service | May it answer public visitors? | Its free day | Visitors' words |
|---|---|---|---|
| Gemini free tier | **No for Europe**: "You may use only Paid Services when making API Clients available to users" in the EEA, Switzerland or UK (Gemini API terms) | not published on the page | used to improve Google's products, may be read by people |
| Groq | yes (its services agreement allows end users) | 1,000 requests and 200,000 tokens for the gpt-oss models, already shared with Luke's sessions | not used for training |
| Cloudflare Workers AI | yes (no limit on end users found) | 10,000 Neurons: about 990 short questions on a small model; our own ceiling is 8,000 | not covered on the pages read |
| OpenRouter `:free` | yes | 1,000 requests (this account), 20 a minute | "Some Models may store or train on your Inputs" |
| Anthropic (business key) | yes, the commercial terms allow it | paid, no daily cap of its own | not used for training under the commercial terms |

**The question path, compared** (a visitor is waiting):

| | (a) No model: the quick matcher | (b) Claude Haiku 5.5 when (a) isn't sure | (c) Free models when (a) isn't sure |
|---|---|---|---|
| Wait | milliseconds | 1-3 s expected (to be measured in push 5) | Groq 1.2 s when it has allowance left (36% of the time); otherwise 8-14 s; nothing at all 411 times in 5 days |
| Cost | free | about $0.0003 at worst; 300 a day ≈ $0.09 | free |
| Same answer every time | yes | yes (fixed list, fixed shape, low effort) | no: the model behind a route changes with whatever is free |
| Allowed for European visitors | yes | yes | Gemini no; OpenRouter may keep the words; Groq and Cloudflare yes |
| Extra parts to build and keep | the matcher | one call, the spend file | site keys, a second ladder, holds and benches, sharing the free day with sessions |
| Catches | questions near the tags, synonyms, nicknames and example questions | anything else in plain words | the same as (b), less reliably |

**Recommended: (a) first, then (b). No (c).** The bulk pass gives (a) its best chance: tags, slang lists, nicknames and
about ten example questions per build. So most questions should never reach (b), though that share is a guess until push
4's test questions measure it. (b) is cheap enough that a free model saves at most cents a day. In exchange it would add
a slower, less reliable, partly forbidden route that also eats the allowance Luke's sessions use.
A small **embedding index** (sentence meanings as numbers, so "beefy" can find "tank") would strengthen (a). It is
built when the tags are written and asked on SERVER with no outside call. It stays push 7, built only if push 4 shows
the matcher sending more than a third of questions to Claude. It needs one new library and a 25 MB model file on SERVER.
Cloudflare's embeddings would also fit inside the free allowance (about 54,000 short questions a day), but they put an
outside call back into the wait.

**The bulk tagging, compared** (nobody waits; quality and sameness matter):

| | Batch API + prompt caching (Claude only) | Free models write a first pass, Claude checks it |
|---|---|---|
| Cost a patch | about $2.50 (Sonnet 5.5) | free pass, then Claude still reads every kit and every draft to check it, and writes the corrections: about $1.20 stays, so it saves about $1.30 a patch |
| Time | one batch, usually back within hours; the script collects it next run | 200 requests at 8-14 s each over a 1,000-a-day allowance shared with sessions, then the Claude batch anyway |
| Same tags every patch | yes: one model, one fixed prompt, so standing tags stay put and cached questions stay right | no: a different free model each run would drift the tags, which breaks "standing" tags and the answer cache |
| Extra parts | none beyond the advice script's pattern | a merge step, disagreement handling, two failure paths |

**Recommended: the Batch API alone.** Saving about $1.30 a patch (under $3 a month) isn't worth tags that wander
between patches, or the extra machinery.

**Where a free model may still help:** only as builder tooling, once, outside the pipeline. To test the matcher fairly,
its 60 test questions should come from a different writer than the one that wrote the example questions. Gemini or
OpenRouter can draft them at build time (public game words only), and the builder reads every one. If none is
available, the builder writes them. Nothing at run time depends on a free model.

## The notes, "all noted"
Three kinds, each labelled with where it came from:
1. **RIOT CHANGED**, from Riot's page: each line keeps Riot's structure: thing, ability, stat, old → new. Its direction
   comes from the numbers, using a small table of which stats are better higher or lower (cooldowns and costs: lower).
   Claude labels only the lines with no numbers (`reworked`, new effects). The context paragraphs are Riot's prose, so
   they are never copied: Luke sees Claude's one sentence and a link to Riot's page.
2. **NOT IN THE NOTES**, from comparing Data Dragon's files for the two versions: base stats, item stats and costs, rune
   values, ability numbers. A change Riot wrote up is matched to its line and not shown twice.
3. **THE BUILD SHIFTED**, from U.GG's two patches for the same champion, role and rank: core and item shares (only a move
   of 5 points or more), new items in the top builds, keystone and path changes, skill-order changes, win rate and pick
   rate. Written by a template, no model.
Shown on each build card (that champion and its build's items) and all together in PATCH NOTES. A champion with nothing
changed says `UNCHANGED THIS PATCH`, so "nothing" is noted too.

## The Deadlock-inspired restyle of all LEAGUEBOT
Inspiration only. Nothing of Valve's is copied (no art, icons, frames or fonts), and no icon is drawn: Riot's own icons
(already allowed in LEAGUEBOT) and text marks only (`.claude/rules/art.md`). What was studied (2026-12-05, the Deadlock
wiki, Dignitas, SteamDB, patch-note write-ups): its shop sorts every item into three families, each with one colour.
Items in a tier cost the same. A component's price comes off the item it builds into. Items with an active effect have
a different shape. Detail is short first, full on hover. Builds are made of named phase sections. Patch notes are one
terse line per change, old and new value. The card's exact visuals were not verifiable from text sources: Luke should
look at the game himself if a detail matters.

**The rules for LEAGUEBOT (in DEBASER's own design system, tokens only):**
1. **Four stat families, one colour each:** ATTACK (attack damage, attack speed, crit, lethality, armour pen), MAGIC
   (ability power, magic pen, mana), DEFENCE (health, armour, magic resist, tenacity), UTILITY (ability haste, move speed,
   heal and shield power, life steal, omnivamp). Each is a new theme token (`lb-attack`, `lb-magic`, `lb-defence`,
   `lb-utility`), pointing at one of the theme's existing dyes in each theme (no new colour), and checked at 4.5:1 in both
   themes and every constitution (`npm run contrast -- --constitution all`).
2. **The colour goes only on the number and a thin edge:** never a filled panel. The panel stays the window's own.
3. **Every number is tabular** (`tabular-nums`), so columns line up. Labels in capitals at `text-label`, values at
   `text-heading` or `text-display`, one size step between them.
4. **Compact numbers with full ones on demand:** `1.2K GOLD`, `48.9K GAMES`; pointing at one shows `48,912 games`. One
   formatter for all of LEAGUEBOT (`display/compact.ts`).
5. **Short line first, detail on demand:** a stat line or item shows one line; the full tooltip opens on hover or focus
   (keyboard too), never on its own.
6. **Changes as deltas:** `+12` / `−8%` beside the value, with `▲`/`▼` and the word for direction, so colour never
   carries the meaning alone. "Better" is decided per stat (the same table as the notes).
7. **Conditional numbers quieter:** a "while X" or "after Y" value wears `ink-quiet` and says its condition first.
8. **Item cards:** Riot's icon, name, cost; under them the stat lines in their family colour; then the passive or active
   in one line. An item with an active says `ACTIVE` in a corner mark (a text mark, not a drawn shape).
   `BUILT FROM: X (SAVES 400)` in the tooltip.
9. **Builds in phases:** START / CORE / BOOTS / SITUATIONAL rows, each titled, each with its own games and win rate.
   One line of description belongs to a phase, not to each item.
10. **Popularity is not success:** `PICKED` and `WIN` are always two separate labelled figures, never one bar.
11. **Hairline separators, one accent per card:** `border` hairlines between rows; the card's single accent is its
    champion's main family (an AP mage's card is MAGIC-edged).
12. **Patch-note lines Deadlock-terse:** `THING: STAT OLD → NEW`, one change a line, grouped by header, alphabetical.
13. **The headline first, the rest folded**: the existing chunk rule (`LeagueChunks`) stays; the restyle changes how a
    chunk looks, not what opens first.
Floors kept: nothing under 13px, 4.5:1 contrast, keyboard reachable, nothing moving unasked, both themes, no sideways
scroll at 390 wide.

**How it's carried out:** shared pieces first, as new files (`app/lib/leaguebot/display/`: compact numbers, stat
families, the better-higher table; `LeagueStatLine.tsx`, `LeagueItemCard.tsx`, `LeaguePhaseRow.tsx`). BUILDS is built
in them from the start. Then each existing tab is moved onto them, one push per group of tabs, **after the LEAGUEBOT 20
card is finished** (its lane edits the same tab files; two writers never touch the same files).

## The pushes, in order (smallest useful first)
1. **BUILDS, by champion.** The decoder, the patch mapping, the thin-patch rule, the per-patch script's `check` and
   `fetch` steps (no Claude yet), the files, `/api/leaguebot/builds` and its mock, and the BUILDS tab with champion, role
   and rank pickers and the build card. The shared display pieces (`display/`, stat line, item card, phase row) and the four
   family tokens come in this push, used only by BUILDS.
2. **WHAT CHANGED + PATCH NOTES.** The notes parser, the Data Dragon diff, the build shift; shown on the card and in the
   PATCH NOTES section. Still no model (the one plain sentence arrives in push 3).
3. **Standing tags.** The vocabulary (one Claude pass, read by the builder), the per-patch batch (`submit` / `collect`),
   tags on the cards, click-a-tag search, the plain sentence in WHAT CHANGED, and the daily scheduled task on SERVER
   (made only after a line to the coordinator).
4. **ASK, no model.** The question box with the cache and the quick matcher (MiniSearch: the one new dependency,
   with a line to the coordinator first), the "read as" line with removable tags, the per-visitor and site-wide limits.
   It already answers most questions.
5. **ASK, Claude for the rest.** Claude Haiku as rung 2; the spend file, the ceiling and the monthly stop;
   `ANSWERED BY`; the ledger line; Haiku's real wait measured and written into this SPEC.
6. **The restyle, in three pushes, after LEAGUEBOT 20:** (a) STATS, REVIEW, IMPROVE; (b) TIME, BUILD; (c) LIVE and its
   champion panel.
7. **Only if measured worth it:** embeddings for rung 1 (`@huggingface/transformers` on SERVER, or Cloudflare's
   embeddings), if the checks show the quick matcher sending more than a third of questions to a model.

## Proof per push (house loop each time)
Each push: `npm run verify` → `checks:changed` → capture + audit (visual pushes) → `code-reviewer` → commit → one
`verify:clean` → push on the coordinator's word → `deploy-status` → `npm run read` → `docs/STATE.md`. All behaviour is
proved on a local dev server with the mock data. On the live site, only that it is there.
1. `Temp/check-leaguebot-builds.cjs`, seen failing first. The decoder runs on a recorded U.GG file (Ahri, kept in
   `fixtures/builds/`) and gives the cores, items, runes and skills, compared with what U.GG's own page shows for that
   file. The patch mapping works both ways. The thin-patch rule switches below 1,000 games and back, on two recorded
   files. A drive on the mock dev server: pick a champion, role and rank; the fallback note; OPEN IN BUILD fills the
   planner. One look at the real U.GG file on SERVER through the script.
2. Recorded Riot page and two Data Dragon versions go in, and the expected lines come out. That covers an ability
   change, an item change, a rework line with no numbers, and a stat changed silently, found by the diff and not
   doubled. Build-shift lines come from two recorded U.GG files. Direction words are checked against a hand-made table.
3. `--dry` shows the plan and price. One real batch for three champions (cents) is checked against the shape. Then the
   whole patch, with Luke told the figure first. A bad answer gets refused (a made-up tag, a number in a sentence, a
   missing build), seen in a check with stand-in answers.
4. A set of 60 test questions from a different writer than the example questions (a free model drafts them once at
   build time and the builder reads each, or the builder writes them). None is a Claude example question. Each has the builds a
   person would expect. The matcher must put an expected build in its top 3 for at least 40 of them. The real figure
   is reported either way. Limits: the 21st question in an hour is refused, a tag click never is. The cache answers the
   same question twice with no second search.
5. With stand-in models (no money): the ladder order, the matcher unsure falling through to Claude, the ceiling reached
   (Claude not called, the quick guess said), the monthly stop, a question trying to give orders (only vocabulary tags
   come back, anything else dropped). One real Claude question on SERVER, its cost read from the ledger.
6. Each restyle push: the render check per tab, `npm run contrast` in both themes and every constitution, capture +
   audit at 1440 and one look at 390, `ui-ux-auditor`. The four family tokens get their own check in `check-themes`.

## Questions for Luke (through the coordinator; recommendation first)
1. **Which Claude writes the tags each patch?** (a) **Sonnet 5.5, about $2.50 a patch (Recommended)**: good judgement
   on playstyle at a small price. (b) Opus 5.5, about $5 a patch: the best judgement. (c) Haiku 5.5, about $0.15 a
   patch: cheapest, tags will be plainer.
2. **Daily ceiling on the business key for visitors' questions?** (a) **$1 a day, $20 a month stop (Recommended)**:
   at least 3,000 Claude-answered questions a day, more than the site will see. (b) $0.50 a day, $10 a month. (c) $3 a day,
   $50 a month.
3. **Free models in LEAGUEBOT BUILDS?** (Your "may just be a fork": the numbers are under "Free models: where they
   help, and where they are a detour".) (a) **Cut them: the quick matcher, then Claude Haiku; one Claude batch per
   patch (Recommended)**: answers in milliseconds or a few seconds, the same every time, about $5 a month in all.
   (b) Add Groq and Cloudflare as a live rung before Claude: saves cents a day, but adds keys in the site and a slower,
   less reliable route that shares your sessions' free allowance. (c) Free models write a first pass of the tags:
   saves about $1.30 a patch, but the tags drift between patches.
4. **Where does BUILDS sit?** (a) **A new BUILDS tab, first in LEAGUEBOT's row (Recommended)**: visitors land on the one
   tab that needs no Riot name. (b) A new tab after BUILD. (c) Inside the BUILD tab, as a "find a build" section above the
   planner.

## Defaults taken (the scout's; each is a small change to switch)
- Thin means under 1,000 games for that champion, role and rank. Ranks default to Emerald and up. Region: all.
- Per visitor: 20 questions an hour and 60 a day. Site-wide: 300 model calls an hour.
- Changes shown: build shifts of 5 points or more.
- Patch-note text: Riot's page and the Data Dragon diff. The wiki is not used: its share-alike licence would need
  Luke's OK.
- Questions in English only.
- Arena and ARAM builds are out (Summoner's Rift ranked solo only; U.GG has the others for later).

## Risks (said once)
- **Unofficial sources:** U.GG's stats files are not a public API and may change or block. The script keeps the last
  good copy of every file, so the tab keeps working with an `AS OF <date>` note. OP.GG's MCP is the second source for
  the current patch. Riot's page layout may change; the Data Dragon diff still gives every number.
- **Cost:** the bulk tagging is capped per run and shown first. Visitors' questions are capped per day and per month in
  a file the site checks before every call. A bug that loops is stopped by the site-wide hourly ceiling. The worst case
  for a month is the monthly stop plus two tagging runs: about $25 on the defaults.
- **Abuse by visitors:** question length, per-visitor and site-wide limits. Models only pick from a fixed list, so a
  question trying to make the site say something has nothing to say it with. Nothing a visitor types is stored except
  as normalised question words in the answer cache (no name, no address).
  **Risk:** that cache could keep an offensive question's words. Defaults: only questions that matched at least one
  real tag are cached, and the cache is never shown to anyone.
- **Anthropic down or the ceiling reached:** the quick matcher answers alone and says so. Questions never fail outright.
- **Tags can be wrong:** a model's judgement of "tanky" or "easy" is an opinion. Each build card shows the real numbers
  next to the tags. A tag Luke thinks wrong can be overruled in a small hand-kept file (`overrides.json`) that every
  patch keeps.
- **First days of a patch:** most cards fall back to last patch until enough games are played. That is what Luke asked
  for, and each card says so.
- **The restyle touches every LEAGUEBOT file:** it waits for the LEAGUEBOT 20 card to finish, and goes one group of tabs
  per push so any push can be undone alone.

## Out of scope
Builds inside a running game (LIVE keeps its own); Arena and ARAM; other languages; storing visitors' questions with
who asked; letting visitors write or rate builds; any database table.

## Files (expected; the builder confirms)
New: `app/lib/leaguebot/builds/` (`patch-names.ts`, `ugg-overview.ts`, `thin.ts`, `patch-notes.ts`, `ddragon-diff.ts`,
`build-shift.ts`, `vocabulary.ts`, `match.ts`, `ask.ts`, `spend.ts`, `builds-store.ts`), `app/lib/leaguebot/display/`,
`app/api/leaguebot/builds/route.ts`, `app/api/leaguebot/ask/route.ts`, `app/components/LeagueBuilds.tsx`,
`LeagueBuildCard.tsx`, `LeagueChangeNotes.tsx`, `LeagueStatLine.tsx`, `LeagueItemCard.tsx`, `LeaguePhaseRow.tsx`,
`scripts/leaguebot-builds.mjs` (+ `scripts/leaguebot-builds/prompt.mjs`), `app/lib/leaguebot/fixtures/builds/`,
`Temp/check-leaguebot-builds.cjs`, `Temp/check-leaguebot-ask.cjs`.
Changed: `app/components/LeagueBot.tsx` (the tab), `app/lib/leaguebot/client.ts` + `fixtures/mock-answers.ts`,
`app/lib/ui/themes.ts` and the theme CSS (the four family tokens), `package.json` (`minisearch`, push 4), and in push 6 the existing League tab components.
Next.js: read `node_modules/next/dist/docs/` on route handlers before writing the two routes (AGENTS.md).
