# SPEC: LEAGUEBOT BUILDS, a build searcher with every change noted, plain-word build questions, and a Deadlock-inspired LEAGUEBOT (card R1205-08; 2026-12-05)

Status: **scouted; Luke's four answers in (2026-12-05): ready to build from push 1.** Written by the LEAGUEBOT BUILDS SCOUT, which built nothing, installed nothing and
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

His answers to the SPEC's four questions (the coordinator's box, 2026-12-05, word for word):
- Which Claude writes the tags? "haiku 5.5 but in absolute super bulk, hitting every niche with density, find the best
  application". So: Haiku 5.5 through the Batch API, run dense, in many narrow passes (see "The tagging pipeline").
- Daily ceiling on the business key for visitors' questions? "make that fallback go to free models rather than the
  business key,". So: **no Claude at question time.** The business key pays only for the per-patch batch.
- Free models answering visitors live, before anything else is tried? "Yes, I'll add keys (Recommended)". So: Groq,
  then Cloudflare, as live rungs after the quick matcher. Luke adds the site's keys (item 11 on his list, below).
- Where does the build search sit? "Section inside BUILD". So: a `FIND A BUILD` section inside the BUILD tab, no new
  tab.
The scout's earlier advice (cut the free models, Claude Haiku for live questions) is kept under "Free models: where
they help, and where they are a detour" as the record of the numbers. Luke chose otherwise, and the design below works
around the weaknesses those numbers show.

## What it means (the scout's reading, confirming the coordinator's)
The coordinator read Luke's first answer as: tag everything once per patch, in bulk, with paid Claude, then match
visitors' questions against those tags almost for free. **Confirmed, with four additions** that make it work better:
1. **Example questions written ahead of time, densely.** The bulk passes write about 42,000 phrasings a patch: about 25
   questions a real player might type for each build ("tanky ap top that can split push"), 30 for each champion, 20 for
   each lane, 15 for each item, and 30 ways of saying each tag. A visitor's question is then usually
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
1. **A `FIND A BUILD` section inside BUILD** (Luke's answer), above the planner. Today BUILD only appears after a Riot
   name is looked up, so the section also shows on LEAGUEBOT's first screen before any look-up, the way TIME already does
   (`LeagueTimeAlone`, `LeagueBot.tsx`). A visitor can use it straight away with no name typed. Once a name is looked up,
   the same section heads the BUILD tab. Its one-line help: `Every champion's build this patch. Ask in plain words, or
   pick a champion.`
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
   - Keys: `USE IN THE PLANNER` (it fills the BUILD planner below; before a look-up it opens BUILD's planner on its
     own), `COPY AS ITEM SET` (the existing item-set copy),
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
   below updates at once, with no model needed. Under the list: `ANSWERED BY: THE QUICK MATCHER` (or `SAVED ANSWER`,
   `GROQ`, `CLOUDFLARE`, or `A QUICK GUESS`), so Luke can see which rung did the work. Under the box, one quiet line:
   `Questions the quick matcher can't place go, as words only, to a free AI service (Groq or Cloudflare).`
6. **TAGS everywhere.** Every build card shows its tags as chips. Clicking one searches for it (`ALL BUILDS: ANTI-HEAL`).
7. **PATCH NOTES**, folded at the foot of FIND A BUILD: every change in this patch, all noted, Deadlock's line-per-change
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
- `asks.json`: the answer cache (normalised question → tags), kept across patches, capped at 20,000 entries (push 5; was 50,000: "As built, push 5").
- `free-day.json`: today's live calls to Groq and Cloudflare (counts only, no questions), against the site's share.
- `_batches.json`: batches sent and not yet collected (as the advice script keeps), and each run's cost, against the
  per-run and monthly caps.
In development and checks, a recorded set in `app/lib/leaguebot/fixtures/builds/` stands in (mock data source).

## The tagging pipeline (Claude Haiku 5.5 in dense bulk, once per patch)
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

**The best application of Haiku, dense (Luke: "absolute super bulk, hitting every niche with density, find the best
application").** Haiku is cheap and quick but weaker at judgement on a big mixed request. So the work is cut into
**many narrow passes, one angle each**, so that every request asks one small thing well. The numbers stay
programmed (step 4 below). Each pass answers in a fixed JSON shape (structured outputs), with thinking off.

1. **Vocabulary first, once (then only on review):** about 250 tags in families (role, damage, style, defence, counters,
   phase, difficulty, economy, rank, fun / off-meta). Each tag gets a one-line definition. Haiku drafts it, a builder
   reads every line, and it is kept. New tags come only through that review.
2. **The passes, per patch** (counts for patch 26.23: 172 champions, about 280 champion-and-lane pairs with enough games,
   about 840 builds with the top three cores per pair):

   | Pass | One request per | Requests | What comes back |
   |---|---|---|---|
   | P1 Champion | champion | 172 | kit tags (damage type, range, burst, poke, engage, peel, split push, scaling ...), strengths and weak spots, difficulty, new-player friendly or not, the champion's nicknames ("j4", "asol", "mf"), 30 example questions; the WHAT CHANGED sentence when Riot touched it |
   | P2 Build | build (one core in one lane) | about 840 | its tags, `what this build is for`, when to pick it over the other cores, each situational item's "when" tags (vs healers, vs AP, vs tanks, behind, ahead), 25 example questions in mixed voices (new player, slang, short, typos, comparisons) |
   | P3 Lane | champion and lane | about 280 | lane tags (lane bully, scales, roams, safe blind pick), which kinds of opponent it beats and fears (by class; real opponents if U.GG's matchups file proves to be served, checked in push 3), 20 example questions |
   | P4 Item | 10 items | 20 | tags, synonyms and nicknames ("botrk", "ie", "rabadon"), "build it when" situations, 15 example questions each |
   | P5 Rune | 10 runes or shards | 8 | tags, synonyms, when it is taken |
   | P6 Slang | 25 tags | 10 | 30 ways of saying each tag: abbreviations, common typos, non-native English, gamer slang ("antiheal", "gw", "vs soraka") |
   | P7 Niche sweep | theme | 50 | questions players ask that no tag covers yet (new players, climbing, fun picks, team comps, one-tricks, "cheese"), each mapped to existing tags, or put up as a new tag for the builder's review |
   | P8 Second look | champion | 172 | a cheap check: Haiku reads the champion's P1 and P2 tags next to the vocabulary's definitions and drops any that don't fit |

   About 1,550 requests and about 42,000 example phrasings a patch. The Batch API takes up to 100,000 requests in one
   batch, so it is one batch.
3. **Standing passes rerun only when something changed:** P1, P4 and P5 rerun only for the champions, items and runes
   Riot changed (about 30 champions and 20 items a patch). P6 reruns when the vocabulary changes. P2, P3, P7 and P8 run
   every patch, because builds move.
4. **Tags from the numbers, no model (free density):** win rate by rank band (`STRONG IN LOW RANKS`, `HIGH-RANK PICK`),
   niche or popular (pick rate), `BUFFED THIS PATCH` / `NERFED THIS PATCH` (from the notes), core cost (`CHEAP CORE`,
   `EARLY SPIKE`), skill max, keystone. These come from U.GG and Riot's numbers, so they are never a model's opinion.
5. **Caching, laid out for this:** every request starts with the same block, byte for byte: the vocabulary with its
   definitions (about 6,000 tokens). That is cache point one, shared by all 1,550 requests. Then the pass's own
   instructions and an example (about 1,500 tokens): cache point two, shared within the pass. Then the request's own
   data. Requests go out grouped by pass, the 1-hour cache is used (a batch may take a while to start), and the model id
   is fixed for the run.

**Checks before anything is kept:** every tag is in the vocabulary; every build named is a real one; lines within
lengths; no numbers in Haiku's sentences (the page prints Riot's and U.GG's numbers, never a model's); example
questions de-duplicated across passes. A request that fails a check is asked again once, then dropped (its build keeps
the number tags and last patch's model tags).

**No free models in the tagging** (Luke's "haiku 5.5" answer). Only public game text goes to Claude: champion kits,
item names, Riot's patch notes, U.GG's build lists. Nothing of Luke's, no visitor's question, no key.

## Cost of the dense tagging (per patch; prices from the `claude-api` skill, cached 2026-11-03)
Haiku 5.5: $0.10 in / $0.50 out per million tokens. The Batch API halves both: **$0.05 in / $0.25 out**. A cached read
costs a tenth of the input price. A 1-hour cache write costs twice the input price, once per cache point, so pennies.

| Pass | Requests | Own words in (each) | Written back (each) | Cost |
|---|---|---|---|---|
| P1 Champion | 172 | 4,000 | 3,000 | about $0.17 |
| P2 Build | 840 | 2,500 | 2,500 | about $0.63 |
| P3 Lane | 280 | 2,000 | 2,000 | about $0.17 |
| P4 Item | 20 | 4,000 | 6,000 | about $0.03 |
| P5 Rune | 8 | 3,000 | 4,000 | about $0.01 |
| P6 Slang | 10 | 2,000 | 8,000 | about $0.02 |
| P7 Niche sweep | 50 | 1,000 | 4,000 | about $0.05 |
| P8 Second look | 172 | 3,000 | 500 | about $0.05 |
| Cached shared words | all 1,550 | 7,500 read from cache | — | about $0.06 |
| **Full run (first patch)** | about 1,550 | | | **about $1.20** |
| **A normal patch** (P1, P4, P5 only for what changed) | about 1,400 | | | **about $1.05** |

- **About $1.05 to $1.20 a patch, so about $2.50 a month** at two patches a month, plus daily top-ups for builds that
  appear mid-patch (a few cents). The one-off vocabulary pass is under $0.10.
- For scale: the same density on Sonnet 5.5 would be about $24 a patch, so Haiku is the only model that makes this
  density cheap.
- The script's `--dry` prints the real figure from the token counter before sending. It refuses to send above **$5 a
  run**, and stops all runs for the month past **$15 a month**. Both are kept in `_batches.json` and are changeable.
  This is the only money the business key spends on this feature.

## The plain-word ask path (visitors too)
Every question goes down a ladder. It stops at the first rung that is sure:

| Rung | What it does | Cost |
|---|---|---|
| 0. The answer cache | the question, normalised (lower case, spelling folded, words sorted), looked up in `asks.json` | free |
| 1. The quick matcher | MiniSearch over every build's tags, synonyms, nicknames and example questions, plus champion, role and item names found by exact match. It is "sure" when the top score is high and well clear of the next. | free, on SERVER, milliseconds |
| 2. Groq | turns the question into tags, on the site's own Groq key: a small fast model (`llama-3.1-8b-instant`, chosen because Groq's free allowance is counted per model, so it should not eat the gpt-oss allowance Luke's sessions use; the builder confirms on Groq's limits page). Gives up after 3 seconds. | free |
| 3. Cloudflare Workers AI | the same job, if Groq is out of allowance, slow or down: a small model on the site's Cloudflare token. Gives up after 4 seconds. | free (inside 10,000 Neurons a day) |
| — | neither answered | rung 1's best guess, saying `A QUICK GUESS: THE CLEVER MATCHERS ARE RESTING` |

**No Claude at question time** (Luke: "make that fallback go to free models rather than the business key"). The
business key pays only for the per-patch batch. **Gemini is never a live rung:** its free tier may not serve visitors in
Europe (the terms table below). **OpenRouter** stays off too: some of its free models keep or train on what they're sent.

**Making the free rungs work despite the numbers below** (a visitor waits, and the ledger shows Groq's free day often
used up and other routes slow):
- **A short prompt, built from a shortlist.** The model never sees the whole vocabulary. The quick matcher's 60 best
  candidate tags and any champion, lane or item names it found go in, about 600 tokens with the question. Groq's free
  tier counts tokens a minute and a day, so a short prompt means more questions fit. It is also quicker.
- **Its own allowance where possible:** Groq's small model has its own per-model allowance (to be confirmed). Cloudflare's
  10,000 Neurons a day are shared with the session pool. So the site keeps to a share: **Groq at most 500 questions a
  day, Cloudflare at most 300**, counted in `free-day.json`. FREEPOOL is told, so the session pool knows the site uses
  that share.
- **A hard time limit:** 3 s for Groq, 4 s for Cloudflare, and never more than 8 s in all. Past that, the matcher's best
  guess shows, and a slow answer arriving later is still saved for next time.
- **Every free answer saved:** its tags go into the answer cache, so a question the free models answered once is free
  and instant from then on, for everyone. The dense bulk pass means most questions should never get this far. Push 4's
  test questions measure how many do.
- **Visitors' words:** only the question goes out, as data inside a fixed frame, with nothing about the visitor. Groq's
  terms don't train on inputs. Cloudflare's data use for Workers AI was not covered on the pages the scout read, so the
  builder reads it before push 5. If it keeps or trains on inputs, the Cloudflare rung stays off. The quiet line under
  the box tells visitors their unplaced questions go to a free AI service.

Whatever rung answers, its tags are checked against the vocabulary (anything else dropped), saved in the cache, and the
search runs locally on them. The answer is always real builds from `index.json`.

**Hard caps (defaults):**
- **Money at question time: none.** No paid model is ever called for a visitor. The only spend is the batch, capped
  above.
- **Free services:** the daily shares above. Past one, that rung is skipped until midnight. When Groq says "slow down",
  it is skipped for a minute (`backoff.ts`).
- **Per visitor:** 20 questions an hour and 60 a day, signed in or not, counted in memory by a hashed address with a
  daily salt (nothing stored; `createKeeper`). Over the limit: `THAT'S A LOT OF QUESTIONS: PICK A CHAMPION, OR TRY
  AGAIN IN 20 MINUTES`. Clicking tags and pickers is never limited (it never reaches a model).
- **Site-wide:** free-model calls at most 120 an hour (`createCeiling`), so a looping bug or a crowd can't spend the
  day's share in minutes.
- **The question itself:** 200 characters at most, plain text, one at a time per visitor. It goes to a model only as
  data inside a fixed frame, and only tags come back.
- **Cached answers are free** and are served even when every limit is reached.
- A daily line in the existing ledger (`npm run ask -- ledger`): questions by rung, cache hits, free calls used,
  answers that took too long.

**The site's keys (Luke adds them: item 11 on his list).** The live site reads its outside keys from
`G:\DEBASER-HOST\site.env`. Keys go in through the paste file `G:\DEBASER-HOST\site-keys-paste.txt`, merged by
`node scripts/host/merge-pasted-keys.cjs site`. Push 5 adds these three names to that script's `site` list, which today
holds `ANTHROPIC_API_KEY` and five others:
- `GROQ_API_KEY`: a key from Luke's Groq account, made for the site (named "debaser-site"). A second account to get a
  second free day would likely break Groq's terms, so don't.
- `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_AI_TOKEN`: the same names the session pool uses. A token with Workers AI read
  permission only.
No session reads, prints or copies the values. Until they are in, the ladder skips rungs 2 and 3 and says
`A QUICK GUESS`, so pushes 4 and 5 can land first.

## Free models: where they help, and where they are a detour
Luke, 2026-12-05 (through the coordinator): "okay make sure its efficient, using free models may just be a fork in the
process. look into it". The scout's answer was to cut free models from both paths. **Luke then chose (2026-12-05) to keep
them for live questions, in place of Claude, and to add the keys.** The tagging stays Claude only, as advised. This
section stays as the record of the numbers. The ask path above answers its points with a short shortlist prompt, the
site's own daily shares, a hard time limit, every answer saved, Gemini left out, and the matcher's guess when none
answers. The numbers:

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

**The scout recommended (a) first, then (b), no (c). Luke chose (a) first, then (c), with no (b).** The figures for (b)
stay here in case the free rungs answer too few questions in use. The bulk pass gives (a) its best chance: tags, slang lists, nicknames and
about ten example questions per build. So most questions should never reach (b), though that share is a guess until push
4's test questions measure it. (b) is cheap enough that a free model saves at most cents a day. In exchange it would add
a slower, less reliable, partly forbidden route that also eats the allowance Luke's sessions use.
A small **embedding index** (sentence meanings as numbers, so "beefy" can find "tank") would strengthen (a). It is
built when the tags are written and asked on SERVER with no outside call. It stays push 7, built only if push 4 shows
the matcher sending more than a third of questions to a model. It needs one new library and a 25 MB model file on SERVER.
Cloudflare's embeddings would also fit inside the free allowance (about 54,000 short questions a day), but they put an
outside call back into the wait.

**The bulk tagging, compared** (nobody waits; quality and sameness matter):

| | Batch API + prompt caching (Claude only) | Free models write a first pass, Claude checks it |
|---|---|---|
| Cost a patch | about $2.50 (Sonnet 5.5, the earlier plan; Luke chose Haiku 5.5 dense, about $1.05-1.20) | free pass, then Claude still reads every kit and every draft to check it, and writes the corrections: about $1.20 stays, so it saves about $1.30 a patch |
| Time | one batch, usually back within hours; the script collects it next run | 200 requests at 8-14 s each over a 1,000-a-day allowance shared with sessions, then the Claude batch anyway |
| Same tags every patch | yes: one model, one fixed prompt, so standing tags stay put and cached questions stay right | no: a different free model each run would drift the tags, which breaks "standing" tags and the answer cache |
| Extra parts | none beyond the advice script's pattern | a merge step, disagreement handling, two failure paths |

**Recommended, and chosen: the Batch API alone** (Luke picked Haiku 5.5 for it). Saving about $1.30 a patch (under $3 a month) isn't worth tags that wander
between patches, or the extra machinery.

**Free models as builder tooling too:** once, outside the pipeline. To test the matcher fairly,
its 60 test questions should come from a different writer than the one that wrote the example questions. Gemini or
OpenRouter can draft them at build time (public game words only), and the builder reads every one. If none is
available, the builder writes them. Gemini and OpenRouter are used only here, never for visitors.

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
families, the better-higher table; `LeagueStatLine.tsx`, `LeagueItemCard.tsx`, `LeaguePhaseRow.tsx`). FIND A BUILD is
built in them from the start. Then each existing tab is moved onto them, one push per group of tabs, **after the LEAGUEBOT 20
card is finished** (its lane edits the same tab files; two writers never touch the same files).

## The pushes, in order (smallest useful first)
1. **FIND A BUILD, by champion, inside BUILD.** The decoder, the patch mapping, the thin-patch rule, the per-patch
   script's `check` and `fetch` steps (no Claude yet), the files, `/api/leaguebot/builds` and its mock. The section
   itself is its own new component, `LeagueFindBuild.tsx`, with champion, lane and rank pickers and the build card.
   **BUILD is the LEAGUEBOT lane's file area** (`LeagueBuild.tsx`, `LeagueBot.tsx`), so this push touches them by one
   mount line each: the section at the top of `LeagueBuild.tsx`, and in `LeagueBot.tsx` the same section on the first
   screen before any look-up (beside `LeagueTimeAlone`). It lands only when the lane is not editing those two files,
   agreed through the coordinator, or the lane adds the two lines itself. `USE IN THE PLANNER` fills the planner below.
   The shared display pieces (`display/`, stat line, item card, phase row) and the four family tokens come in this push,
   used only by FIND A BUILD.
2. **WHAT CHANGED + PATCH NOTES.** The notes parser, the Data Dragon diff, the build shift; shown on the card and in the
   folded PATCH NOTES under the section. Still no model (the one plain sentence arrives in push 3).
3. **Dense tags.** The vocabulary (one Haiku pass, read by the builder), the per-patch batch with passes P1-P8
   (`submit` / `collect`, `--dry`, the $5-a-run and $15-a-month caps), the number tags, tags on the cards, click-a-tag
   search, the plain sentence in WHAT CHANGED, and the daily scheduled task on SERVER (made only after a line to the
   coordinator). It checks whether U.GG's matchups file is served, for P3.
4. **ASK, no model.** The question box with the cache and the quick matcher (MiniSearch: the one new dependency,
   with a line to the coordinator first), the "read as" line with removable tags, the per-visitor and site-wide limits.
   It already answers most questions.
5. **ASK, free models for the rest.** Groq as rung 2 and Cloudflare as rung 3, with the shortlist prompt, the time
   limits, the daily shares in `free-day.json`, the quiet line under the box, `ANSWERED BY` and the ledger line. Also:
   the three key names added to `merge-pasted-keys.cjs`'s `site` list, Cloudflare's data-use page read first, and Groq's
   per-model allowance confirmed. Until Luke's keys are in (item 11), the rungs are skipped and the quick guess shows.
   Once they are in, the real waits are measured on SERVER and written into this SPEC.
6. **The restyle, in three pushes, after LEAGUEBOT 20:** (a) STATS, REVIEW, IMPROVE; (b) TIME, BUILD; (c) LIVE and its
   champion panel.
7. **Only if measured worth it:** embeddings for rung 1 (`@huggingface/transformers` on SERVER, or Cloudflare's
   embeddings), if the checks show the quick matcher sending more than a third of questions to a model.

## As built, push 1 (LEAGUEBOT 20 session, 2026-12-05)
- **The decoder** is `app/lib/leaguebot/builds/ugg-overview.ts`, self-contained so the per-patch script runs that very
  file (Node strips its types) and the check runs it compiled: the three never disagree. U.GG's overview file, verified:
  region 12 is the world; ranks challenger 1, master 2, diamond 3, platinum 4, gold 5, silver 6, bronze 7, iron 12,
  grandmaster 13, emerald 16, emerald and above 17 (each "and above" group adds up exactly); roles jungle 1, support 2,
  bottom 3, top 4, mid 5; slots 0 runes, 1 spells, 2 start, 3 core, 4 skills, 5 the 4th/5th/6th items' choices, 6 the
  whole build's games, 8 shards. The overview file's version per patch comes from U.GG's own version list.
- **Patch names:** Riot 26.23 = Data Dragon 16.23.1 = U.GG 16_23; last patch is looked up in U.GG's list, so a year's turn
  works. The script takes the newest patch that already has files (a brand-new patch can be listed before it has any).
- **The files:** `scripts/leaguebot-builds.mjs check | fetch [--only <n>] [--out <folder>] [--force]` reads every
  champion (Data Dragon's list, 173 on 16.23.1) for this patch and last, one at a time with a pause, and keeps each cut
  down to about **24 KB** (not the ~5 KB guessed above: 5 lanes × 11 ranks × every slot) in
  `I:\DEBASER\leaguebot-builds\<patch>\builds\<champion>.json`; `latest.json` is written last, only once this
  patch's files are in. Last patch's files already kept are not read again unless `--force`. By hand on SERVER for now;
  the daily scheduled task comes with push 3 (a line to the coordinator first).
- **The route** `/api/leaguebot/builds?champion=&lane=&rank=` only reads those files (kept ten minutes in memory): a
  visitor's press never reaches U.GG, so it needs no look-up limit. Champion (1-4 digits), lane and rank are checked
  against fixed lists, a 400 before any file is opened. Before the first run it answers "none, not read", and the section
  says so in words.
- **On screen:** `LeagueFindBuild.tsx` (champion finder, lane keys, RANK list shared with TIME, REVIEW and BUILD's
  COMPARE WITH, default Emerald and above) and `LeagueBuildCard.tsx` (START with ×2 for a doubled potion, CORE, BOOTS
  taken out of the core, SITUATIONAL with each slot's three most played choices and their games and win rate, RUNES with
  shards, SPELLS, SKILLS with the max order and all 18 levels). Help line for now: "Every champion's most played build
  this patch. Pick a champion, a lane and a rank." (the plain-word ASK arrives in push 4). On the first screen, USE IN THE
  PLANNER keeps the build for BUILD (which opens on it after a look-up) and says so; inside BUILD it fills the planner
  below. COPY AS ITEM SET saves it on BUILD's item-set shelf (STARTING, CORE, SITUATIONAL).
- **The thin-patch rule** (`pickPatch`): under 1,000 games the card opens on last patch only when last patch has more,
  with the line `26.23 HAS 98 GAMES: TOO FEW TO TRUST. SHOWING 26.22 (149 GAMES).` and one key to switch.
- **Shared display pieces:** `display/compact.ts`, `display/families.ts`, `display/stat-words.ts`,
  `LeagueStatLine.tsx`, `LeagueItemCard.tsx`, `LeaguePhaseRow.tsx`. **The four family colours reuse inks every theme
  already has for words on the window** (the stream queue's red, blue and green and the accent ink, each checked there at
  4.5:1 or better, lowest 4.96:1), so no new theme token and no theme file change, instead of the four new tokens above.
- **Not in push 1, and why:** OTHER BUILDS (U.GG's builds file is about 4.2 MB a champion: its own look later); PICKED %
  (the overview file has no pick rate); the OP.GG fallback (U.GG's file covered every champion in the run); the item
  card's BUILT FROM tooltip (hover-only words; the card shows name, cost and stat lines instead).
- **Proof:** `Temp/check-leaguebot-builds.cjs` (decoder on the recorded Ahri files, patch names both ways, the thin rule
  both ways, the route's refusals before any read, the display), red first; drive step 4i in
  `scripts/drive-leaguebot-20.cjs` (first screen, then BUILD after a look-up, by keyboard); one `check` and one
  `fetch --only 103` against the real U.GG files (16_23: Ahri mid, Emerald and above, 322,581 games, core 3118 3020 3100).
  The first full `fetch` on SERVER before the push (coordinator-1205's word, 2026-12-05): 173 champions on 16_23 and on
  16_22, 346 files, 8,048,308 bytes, no failures, 423 seconds, so the section was never empty on the live site.
- **When U.GG changes or goes** (an unofficial source): a run that writes nothing for this patch leaves `latest.json` as
  it was, so the last good patch's files stay on disk and are served, the card saying which patch they are.

## As built, push 2 (LEAGUEBOT 20 session, 2026-12-05)
- **The notes code** is `app/lib/leaguebot/builds/patch-notes.ts`, pure like the decoder (the script runs it, the check
  runs it compiled, the route and the components import it). No model anywhere in push 2.
- **Riot's page** (`www.leagueoflegends.com/en-us/news/game-updates/league-of-legends-patch-<a>-<b>-notes/`, SERVER only,
  added to the script's host list; coordinator-1205's word, 2026-12-05) carries the article in Next's page data
  (`__NEXT_DATA__`, `props.pageProps.page.blades[2].richText.body`, about 52 KB on 26.23). Only its Summoner's Rift
  sections are read: Champions, Items, Runes, Summoner Spells (ARAM, ARAM: Mayhem, Arena and the rest are skipped). In
  each change block the `h3` names the thing (matched to Data Dragon's names, entities decoded, so `Vel&#x27;Koz` meets
  `Vel'Koz`), the `h4` the part, and each `<li><strong>Stat</strong>: old ⇒ <strong>new</strong></li>` is one line. The
  new value is the bold part only, so a sentence after it (Riot's prose) is not kept. The context paragraphs are never
  read into anything. A line with no arrow keeps its bold label and nothing else. A block nothing matches is kept under
  ALSO IN RIOT'S NOTES (summoner spells land there), not lost.
- **The direction** (`wayOf`) compares the numbers both sides have, in order: all up or all down gives BUFF or NERF
  (lower is better for cooldown, cost, cast time, recharge, delay and windup, but a cooldown refund or reduction is
  better higher); mixed, or no numbers, is CHANGED, never a guess. Shown as `▲ BUFF`, `▼ NERF`, `◆ CHANGED` in words.
- **NOT IN THE NOTES:** this patch's and last patch's Data Dragon `champion.json` (full), `item.json` and
  `runesReforged.json`, compared for base stats, each spell's cooldown, cost and range, the numbers in the spells' and
  passive's text (placeholders like `{{ e1 }}` dropped), item stats, total cost and the numbers in an item's text (only
  Summoner's Rift items: four-digit ids on map 11), and the numbers in each rune's text. A change in an ability, item or
  rune Riot already wrote up is dropped, so nothing is shown twice. On the real 26.22 → 26.23 files every file change
  was one Riot wrote up, so the group says NOTHING ELSE FOUND IN THE FILES there.
- **The file:** the script's new `notes` step (also run at the end of every `fetch`) writes
  `I:\DEBASER\leaguebot-builds\<patch>\notes.json`. On 26.23: Riot's page read, 13 champions (25 lines), 1 item, 0
  runes, nothing unplaced, about 4.6 KB. If Riot's page can't be read the file says so and keeps the files' changes
  (`page: "missing"`), and both places say so in words.
- **THE BUILD SHIFTED** is worked out on the visitor's card from the two builds the route already returns (this patch's
  and last's), not stored: the core changed, a new item in the core, the same core's share moving 5 points or more, the
  keystone overtaken, the second path, skill order, spells, start, the 4th item, and win rate. On a thin patch it says
  too few games instead.
- **The route** adds each found build's slice (`notes`: the champion's lines, the lines of the items in its build, its
  keystone's) and answers `?notes=all` with the whole file for PATCH NOTES; both kept ten minutes in memory. The mock is
  `fixtures/builds/notes-16_23.json` (Ahri, Annie, two of the recorded build's items, its keystone, one unplaced line;
  made-up numbers).
- **On screen:** `LeagueChangeNotes.tsx`. WHAT CHANGED IN 26.23 is a fold under the card's header, open by itself only
  when the patch touched the champion or something in its build (otherwise its key adds `· NOTHING FOR <CHAMPION> OR ITS
  BUILD`): RIOT CHANGED (the champion's lines, or `<CHAMPION>: UNCHANGED THIS PATCH`, then its items' and keystone's),
  NOT IN THE NOTES, THE BUILD SHIFTED, and a link to Riot's page. PATCH NOTES is a closed fold at the foot of FIND A
  BUILD (first screen and BUILD): one count line first, then CHAMPIONS (each name a key that opens that champion's build
  and brings FIND A BUILD's title back into view), ITEMS, RUNES, ALSO IN RIOT'S NOTES and NOT IN THE NOTES, by name.
- **Proof:** `Temp/check-leaguebot-notes.cjs` (8 parts on a hand-made page in Riot's shape with placeholder words, small
  Data Dragon entries and the recorded Ahri builds), red first: with the not-shown-twice rule, the lower-is-better table
  or the bold-only value broken, each is caught. The browser steps moved to `scripts/drive-leaguebot-builds.cjs` (step
  4i left `drive-leaguebot-20.cjs`, so the restyle has that drive to itself): FIND A BUILD as before, WHAT CHANGED and
  PATCH NOTES by keyboard alone, at 1366 and 390 wide.

## As built, push 3a (LEAGUEBOT 20 session, 2026-12-06; coordinator-1205's word: 3a GO with the vocabulary pass and a 3-champion pilot)
- **A build** in the tags is a champion in a lane at Emerald and up (U.GG's overview has one core per lane and rank; OTHER
  BUILDS stays for later). The index holds every lane with at least 1,000 games there (`INDEX_FLOOR`, raised from 200:
  on 26.23 a quarter of the lanes with any games had under a thousand); a thin patch uses last patch's build, as the card
  does. 26.23: 549 builds.
- **Tags from the numbers** (`number-tags.ts`, no model, ids `n:` and `k:`): STRONG IN LOW RANKS / HIGH-RANK PICK (Gold
  against Emerald+ win rate, a point or more apart, both with 1,000 games), POPULAR / NICHE (top and bottom fifth of the
  lane's builds by games), MAIN LANE / OFF-LANE (60% and 15% of the champion's games), BUFFED / NERFED / CHANGED THIS
  PATCH (Riot's and the files' lines), CHEAP CORE / COSTLY CORE (the cheapest and dearest sixth of the patch's cores by
  Data Dragon price: fixed gold lines tagged 689 of 729 builds cheap, as every core is three items), MAX Q/W/E FIRST and
  the keystone by Riot's rune name. Every champion has them, model or not.
- **The tag list:** one Haiku 5.5 call (`scripts/leaguebot-builds.mjs vocab`; dry $0.0121 at most, real $0.0034) gave
  130 tags in the ten families; the builder read every line and dropped 9 (the model's own cheap/expensive build and low/
  high elo, which the numbers decide; four near-twins; one dubious), fixed four meanings and moved the crowd-control tags
  to style: 121 tags, `vocabulary.json` version 2026-12-06-1. New tags only come through that review.
- **The batch** (`submit`, `collect`; `scripts/leaguebot-builds/prompt.mjs` and `tagging.mjs`): P1 champion (6-14
  tags, IN SHORT sentence, example questions), P2 build, P4 items and P5 runes ten a request, P6 other words players use
  (for ASK), then P7 deep cuts and P8 the second look once P1/P2 are in. The tag list is the first cached system block,
  the pass's instructions the second (1h). Each answer is first tidied (a tag not on the list dropped, repeats removed, a
  list cut to the pass's most, the truest first as the prompt asks; P6's words with a digit dropped; sentences never
  touched: the pilot's first round refused 11 of 23 answers, nearly all a list a few tags too long or one stray tag), then
  checked in code: a tag not on the list, a digit in a sentence,
  an item or rune not asked about or missing, a count out of range: refused, asked once more (`submit --retry`), then
  dropped and listed in `tags.json`. `--dry` prints a cautious price (no cache counted, outputs at 1.5 times the usual);
  the caps ($5 a run, $15 a month) are counted in `_batches.json` and a run over either is refused. The key is read the
  advice script's way, never printed. `overrides.json` (Luke's adds and drops per build, beside the patches) wins over
  every model tag.
- **The index** (`index`, also in `daily`): `<patch>\index.json`, the one file the route reads: each build's tags (Luke's
  adds, build, numbers, champion; the second look's and Luke's drops gone), the words of every tag in use, and the IN
  SHORT sentences (only for a champion Riot changed). The model's tags come only from the vocabulary.
- **On screen:** TAGS under the card's header (the first eight, `[ +N MORE ]` for the rest; each a key that says what the
  tag means); pressing one lists BUILDS TAGGED <WORD> (N) under the card: most played first, each row the champion's
  icon, lane, win rate and games, opening that build on the card; `[ CLOSE ]`. IN SHORT heads RIOT CHANGED in WHAT
  CHANGED, saying it was worded by an AI model from Riot's lines (the only model-written words on the card).
- **Pilot** (Annie, changed this patch; Garen and Thresh, not; 2026-12-06), every pass, each priced `--dry` first:
  round 1 (P1, P2, P4, P5, P6; 23 requests) dry at most $0.0105, real $0.0056: 12 kept, 11 refused (a list too long or
  one stray tag; this led to the tidy step); the retry of the 11 dry $0.0045, real $0.0013: 10 kept, Garen's top build
  refused twice for a too-long ASK line (which led to dropping only that line), asked again on its own (dry $0.0010, real
  $0.0002, kept); P7 dry $0.0010, real $0.0008, 3 kept; P8 dry $0.0008, real $0.0008, 3 kept. **Pilot $0.0087; with the
  tag list $0.0121 in all.** Index after: 549 builds, 56 tags in use (25 from the model), 8 pilot builds carrying model
  tags (Thresh support; Garen top, mid, jungle; Annie mid, support, top, bottom), one IN SHORT (Annie). What it showed:
  (1) the cautious dry price ran about two to eight times the real one; (2) P8, the second look, dropped all 9 of P7's
  deep cuts (one of P7's own reasons said the tag didn't apply) and 16-23 tags a champion, so P7 earns little and is a
  candidate to skip in the full run (3b's figure will say both ways); (3) a few doubtful tags survive (Garen: FLASHY,
  CC IMMUNE): `overrides.json` is the fix, and the full run's spot checks should read a sample before it goes live.
- **U.GG's matchups, looked at (read only):** besides `overview`, U.GG lists `counters` and `matchups` files per champion
  on the same host. `counters` holds, per rank and lane, the overall wins and games and the ten best and ten worst
  opponents with wins and games (Ahri mid, Emerald+: 165,489 of 322,581; one opponent 3,639 of 6,532). A good source for a
  later STRONG INTO / WEAK INTO line; not built.
- **Proof:** `Temp/check-leaguebot-tags.cjs` (8 parts), red first in the same call: a planted bug in the drops, the IN
  SHORT rule, the search's word check, the made-up-tag refusal and the tidy step's two halves (stray tags, the cut) is
  each caught. `scripts/drive-leaguebot-builds.cjs`
  step 2b drives TAGS, the list and IN SHORT by keyboard on the mock.

## As built, push 3b (LEAGUEBOT 20 session, 2026-12-06; Luke via coordinator-1206: "you have the yes for the deep cuts on the tagging")
- **The full patch (26.23), every pass, each priced `--dry` first** (Haiku 5.5 batches): P1+P2+P4+P5 (743 requests) dry
  at most $0.2514, real $0.0529 (738 kept, 5 refused, all 5 kept on the retry: dry $0.0019, real $0.0004); P7 deep cuts
  (173) dry $0.0573, real $0.0210 (105 kept, 68 refused for reasons over 100 characters; after the tidy change below,
  all 68 kept on the retry: dry $0.0225, real $0.0081); P8 second look (173) dry $0.0487, real $0.0187 (173 kept).
  **3b real $0.1011 (dry $0.3818 in all); December $0.1132.** The dry price again ran about four times the real one.
- **What the full run changed in the pipeline** (each a planted bug in `Temp/check-leaguebot-tags.cjs`, now eleven):
  (1) a deep cut with an unsound reason (too long, a digit, none) is dropped with its reason, not the whole answer;
  (2) **P8 judges only the deep cuts** (`modelForIndex` in prompt.mjs): as a judge of everything it was erratic. It
  dropped every tag of 32 champions (Garen kept none, not even TANKY), 80% or more of 17 more, and 1,598 build tags the
  champion pass never gave, while dropping nothing of others (Master Yi). On the deep cuts it kept 89 of 929; those 89
  join the champion's tags. (3) Of tags that contradict (LOW/MEDIUM/HIGH DIFFICULTY, LOW/HIGH SKILL CEILING,
  TANKY/FRAGILE) the first met stands, the build's over the champion's (70 builds had two difficulties, 18 both TANKY and
  FRAGILE). (4) `overrides.json` takes a champion alone as its key ("86": every build of Garen).
- **overrides.json** (I:\DEBASER\leaguebot-builds, from the spot read): drop FLASHY from Garen (86), Ivern (427) and
  Renata Glasc (888), OUTPLAY POTENTIAL from Renata, SOLO HERO from Jarvan IV (59). Luke can change or empty it; the
  next `index` (or the daily run) applies it.
- **Spot read of the 'fun' tags** (the family most open to taste): FLASHY on 35 champions, mostly right (Yasuo, Zed,
  Draven, Samira, Kai'Sa, Akshan, Zoe); wrong on Ivern and Renata (dropped). COSY on Nunu, Janna, Taric, Yuumi, Milio:
  right. SATISFYING KILLS, CHAOTIC TEAMFIGHTS, SOLO HERO mostly right (Jarvan IV's dropped). FRUSTRATING TO FACE given
  once only (Nilah): stingy, not wrong. On builds: FLASHY 129, HIGH RISK 88, TEAM PLAYER 54, SATISFYING KILLS 53.
- **Index after:** 549 builds, 152 tags in use, 14 to 31 a build (median 22; the card shows eight), **13 IN SHORT
  sentences** (Annie, Galio, LeBlanc, Master Yi, Ezreal, Syndra, Gnar, Vel'Koz, Vi, Azir, Bard, Mel, K'Sante), each read
  against Riot's lines: right ability, right direction, nothing added. Live as data the moment `index` wrote it (the
  route reads the file): `?tag=flashy` gave 129 builds, none Garen's.
- **The daily task** (written, not run, not copied; Luke double-clicks): `scripts/host/register-leaguebot-builds-task.cmd`
  says on screen what it will do, waits for a key, copies `scripts/host/leaguebot-builds-daily.cjs` to
  `G:\DEBASER-HOST\leaguebot-builds-daily.cjs` and adds the task DebaserLeaguebotBuilds (05:30 daily, as Luke, only while
  he is signed in), then prints the remove line (`schtasks /delete /tn DebaserLeaguebotBuilds /f`). The launcher runs
  the served copy's `leaguebot-builds.mjs daily` (fetch, collect if a batch waits, index) and logs to
  `G:\DEBASER-HOST\logs\leaguebot-builds-<date>.log` (last 14 kept). It never sends a batch: when a new patch comes, its
  builds get number tags at once and model tags only when a builder (or a later `--submit`, Luke's word) sends one.

## As built, push 4 (LEAGUEBOT 20 session, 2026-12-06; coordinator-1206: "GO PUSH 4 ASK, THE PLAIN MATCHER, NO INSTALL")
- **What Luke sees:** ASK FOR A BUILD at the head of FIND A BUILD, above the champion search, on the first screen and in
  BUILD. A grey example in the box changes each visit (the six SPEC examples, in turn). Enter gives READ AS: each tag,
  lane and champion it read, as a key with ×. Then NOT PLACED (words it couldn't read) and LEFT OUT (a tag that
  contradicts one before it, the first standing). Then up to 12 builds that carry the most of the tags, most played
  first, each with FITS and its win rate and games; a row opens that build on the card below. ANSWERED BY: THE QUICK
  MATCHER, or YOUR PICKS once something was taken off. Pressing × takes that piece off: the answer stays on screen
  while the new list is read (nothing jumps), and the keyboard lands back on READ AS. A question with nothing in it to
  read says so in words, with words to try.
- **The matcher only, no model, no library** (REUSE CARD `docs/catalogue/cards/R1205-08-ask.md`). Phrases of 1 to 4
  words, longest first, over the patch index's tag words, also.json's phrases, HOUSE (everyday words read by hand:
  ganks, low elo, anti heal, aery, one shot...), the lanes and Data Dragon's names plus a short list of nicknames.
  - **Typos:** none under five letters, one to eight, two from nine; one swapped pair forgiven ("tnaky").
  - **Counters:** "beats / vs / counter to" turns a tag into its counter ("beats assassins" → VS BURST,
    "counter to splitpushers" → VS SPLIT PUSH).
  - **Matchups:** a champion after one of those words is a matchup and is left unplaced ("vs zed", "hard counter to
    akali"): ASK doesn't answer matchups yet.
  - **Sure** means every word with meaning was placed, nothing contradicted, and something was read. Push 5's free
    rungs take over where it isn't sure.
  - **A named champion keeps their builds** without the tags, after any that carry them ("sustain items for vayne").
- **How many it reads** (`Temp/check-leaguebot-ask.cjs`, B):
  - **My 80 tuning questions:** 76 sure. They were read while the HOUSE words were chosen, so this figure flatters it.
  - **20 held-out questions:** 17 sure. These were written before they were run and never tuned on. The three unsure:
    "safe adc that scales", "tank that peels for carries", "duo with my friend bot".
  - **Another writer's 60** (SPEC proof 4; written by a free model, gpt-oss-120b on Groq, then read by me):
    - **Sure:** 18 at first read, 35 after tuning on them.
    - **Top-3 judgement, my own read:** an expected build is in the top three for **40 of 60**, exactly the SPEC's line.
    - **Out of scope:** about fifteen ask what ASK doesn't answer: how-to play, matchups, an item or rune choice,
      ARAM or 2v2.
    - **Known misreadings:** "kite a fed morde" reads as wanting Mordekaiser. "support for hyper carry bot" lists
      bottom carries as well as supports. "best mythic for a bruiser" ranks Leona first (bruiser reads as HIT AND
      STICK).
  - Under the coordinator's 80% line on the tuning set, so minisearch stays out.
- **Limits:** 20 questions an hour and 60 a day per visitor, **counted in this server's memory only** (no database,
  nothing stored), by a hash of the address with a salt that changes daily. The oldest visitors are forgotten past
  2,000, and a restart forgets all. A limit answers 200 with when it lifts. The page says it on the visitor's own clock,
  "20 ASKS AN HOUR: AGAIN AT 14:42. PICKING A CHAMPION OR PRESSING A TAG STILL WORKS.", never a bare 429. Taking a
  piece off (`?tags=`) is never counted.
- **Not yet (push 5):** no answer cache (`asks.json`), no site-wide ceiling (it guards the free rungs), no free-model
  rungs. Item names are not matched.
- **Check:** `Temp/check-leaguebot-ask.cjs` runs on a frozen copy of the real lexicon (`Temp/leaguebot-ask-fixture.json`:
  16_23's words, also.json, Data Dragon 16.23 names). It plants six bugs, each caught: the stop-word list emptied;
  contradicting tags both kept; a typo past the limit placed; a champion after "vs" taken as wanted; the per-visitor
  limit off; a made-up tag searched after a take-off. Drive: `scripts/drive-leaguebot-builds.cjs` step 1b (mock).

## As built, push 5 (LEAGUEBOT 20 session, 2026-12-06; coordinator-1206: "GO for push 5 as carded")
- **What Luke sees:** a quiet line under ASK FOR A BUILD: "Questions the quick matcher can't place go, as words only,
  to a free AI service (Groq or Cloudflare)." ANSWERED BY now names who answered: THE QUICK MATCHER, YOUR PICKS,
  A SAVED ANSWER, GROQ, A FREE AI SERVICE, CLOUDFLARE, A FREE AI SERVICE, or A QUICK GUESS: THE CLEVER MATCHERS ARE
  RESTING (the matcher's own builds, as before). **A QUICK GUESS until Luke adds the keys:** with no keys in site.env
  every question the matcher isn't sure of answers that way; nothing breaks.
- **The ladder** (`app/lib/leaguebot/builds/free-rungs.ts`, called by `app/api/leaguebot/ask/route.ts`):
  1. The quick matcher first: if it is sure, that is the answer and nothing else runs. (The SPEC had the saved
     answers first; the matcher is free and instant, so the saved answers only hold what a free model answered.)
  2. The saved answers (`asks.json`). A saved answer whose tags are no longer in this patch's index is dropped and
     asked again.
  3. Groq, then Cloudflare, each turning the question into tags from a shortlist of the matcher's 60 best tags.
  4. Neither answered: A QUICK GUESS.
  A model's answer is checked before it is used: only tags in this patch's index (at most 8), only real lanes, and of
  two contradicting tags the first stands (the other shows under LEFT OUT).
- **Models:**
  - Groq: `openai/gpt-oss-20b`, not the SPEC's `llama-3.1-8b-instant`. Groq shut that model down for the free and dev
    tiers on 2026-08-16 and names gpt-oss-20b as its replacement (Groq's deprecations page). Groq counts free
    allowance per model, and Luke's sessions use the 120b, so this one has its own allowance.
  - Cloudflare: `@cf/openai/gpt-oss-20b`. Its Workers AI data-usage page (read 2026-12-04) says nothing sent is kept
    or used for training.
- **Shares** (in `free-day.json`, counted per UTC day, failed calls counted too). Both are smaller than the card's 500
  and 300 because the real allowances are smaller:
  - Groq: 200 calls and 180,000 tokens a day. Groq's free plan for this model gives 200,000 tokens a day, and a call is
    about 900 tokens (the shortlist prompt plus at most 400 back).
  - Cloudflare: 65 calls and 70,000 tokens a day. A call costs about 29 Neurons, so 65 stay under 2,000 of the 10,000
    a day the session pool shares (its own ceiling is 8,000). FREEPOOL is told this share after the push lands.
- **Ceilings and times:**
  - Per visitor: 20 an hour and 60 a day, unchanged.
  - Site-wide: 120 free-model calls an hour, kept in memory. Past it, or past a provider's share, the visitor sees
    A QUICK GUESS, never an error.
  - Groq gets 3 s, Cloudflare 4 s, 8 s in all. A slow answer that arrives within 15 s is still saved for next time.
  - A provider that fails waits 2 minutes before it is asked again (the site's usual backoff, `backoff.ts`).
- **`asks.json`:** in the builds folder beside the patches (`buildsDir()`), kept across patches. Each entry holds the
  normalised question (lower case, spelling folded, each word once, sorted), its tags, its lanes, which service
  answered and when. **Capped at 20,000 entries**, replacing the SPEC's 50,000 (coordinator-1206: "One rewrite of a
  6 MB file per new answer is kinder to the disk than 15 MB"): every new answer rewrites the whole file (a temporary
  copy, then renamed, so a crash never leaves half a file). Past 20,000 the least recently used go first. It is never
  cleared by itself; deleting the file starts it fresh. No database.
- **What goes out:** the question's words (cut at 200 characters) inside a fixed frame, and the shortlist's tag words.
  Never who asked: no address, no account, no "user" field. The planted bug below proves it.
- **Keys:** `GROQ_API_KEY`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_AI_TOKEN`, read on the server from site.env (item 11
  on Luke's list; FREEPOOL places them). The three names are in `scripts/host/merge-pasted-keys.cjs`'s site list;
  LEAGUEBOT never reads or moves a value. Nothing reaches the browser: check F fails if any browser file names them.
- **Measured with the real keys (2026-12-06, after Luke's keys were placed):** the other writer's 60, through the site's
  own ask code run on this computer against the real Groq and Cloudflare and this patch's index. It was run locally
  because one visitor may ask 20 an hour on the live site.
  - **First run: Cloudflare answered 0 of 11.** Its model spent all 400 tokens reasoning (`finish_reason: length`,
    no content). Push 5b asks it for low reasoning, as Groq already was: one probe then answered in 1.7 s for about 11
    Neurons. The run also asked Groq faster than its 8,000 tokens a minute allow (about 14 unplaced questions a
    minute). Past that, Groq refuses, waits 2 minutes, and Cloudflare carries the questions.
  - **After the fix, spaced as visitors would be:**
    - **Who answered:** the matcher 35, Groq 21, Cloudflare 3 (each after Groq found no tags), A QUICK GUESS 1. So 59 of
      60 came back with a reading the site stood behind.
    - **Time:** Groq answered in 0.2 to 0.8 s. A Cloudflare answer after a Groq miss took 2 to 5 s.
  - **Right build in the top three, my own read:** 40 of 60, the same count as push 4's read.
    - The matcher's 35: 30.
    - The 25 the free models read: 10. They fixed "best mythic for a bruiser" (Jarvan IV, Ambessa, Briar instead of
      Leona), "how to survive early game as nasus", "need a good poke comp for aram" and "jungle pathing for amumu
      beginner".
    - The other 15 are mostly what ASK doesn't answer: how-to, matchups, item choices, 2v2, nonsense words ("sleepy",
      "hound").
    - "kite a fed morde" still reads as wanting Mordekaiser.
  - **Calls used** (the keys' own allowances; local runs don't count in the site's `free-day.json`):
    - Groq: 43 calls, 24,071 tokens.
    - Cloudflare: 18 calls, about 14,000 tokens and about 320 Neurons, including 3 probes.
  - **The first live ask cut off, so push 5b also gives both services 1,000 tokens instead of 400.** After the keys'
    rebuild, "how to survive early game as nasus" came back A QUICK GUESS. The live `free-day.json` held Groq 1 call,
    808 tokens and Cloudflare 1 call, 807 tokens: the question plus exactly 400 each, so both services ran out while
    still thinking.
    - **How long the thinking runs varies from ask to ask.** On eight hard questions at 400, Groq cut off in 5. At
      1,000 it cut off in none (the longest used 691 tokens, 1.3 s). The same Nasus question asked again four times
      (two at each cap) answered every time in about 134 tokens. So the cut-off comes and goes, and 1,000 leaves room
      for the long ones.
    - **The 25 unplaced questions again, on this code:** Groq 24, Cloudflare 1, A QUICK GUESS 0. Groq used 25 calls
      and 14,354 tokens, about 574 a call. The top-three read is unchanged at 40 of 60.
    - **What the bigger cap costs:**
      - **Groq's 8,000 tokens a minute.** A worst-case ask is the question (about 450 tokens) plus the full 1,000,
        about 1,450. That is 5 asks a minute at worst before Groq refuses and Cloudflare takes over (it was 9 at
        400). At the measured 574 a call it is about 13.
      - **The site's ceiling of 120 an hour** averages 2 a minute, under both figures. A burst of more than 5
        unplaced asks in one minute can still spill to Cloudflare.
      - **Groq's day:** at worst about 124 asks before its 180,000-token share ends (200 calls at the typical size).
        That is under its real 1,000 requests and 200,000 tokens.
      - **Cloudflare's day:** at worst 35 Neurons an ask. The 70,000-token share ends first, at about 48 asks. Even
        if every token were answer it is about 1,950 Neurons, under the 2,000 promised to the session pool.
- **Check:** `Temp/check-leaguebot-ask.cjs` E (the ladder, with fake services) and F (no browser file names a key). It
  plants eight more bugs, each caught: a free model down shows an error instead of the guess; a service's fault
  thrown up the ladder (Cloudflare never asked); the time limit gone; the site's hourly ceiling off; a provider's day
  share off; the saved answers serving another question's answer; a made-up tag let through from a model; a field
  naming the visitor sent with the question. Push 5b adds two: Cloudflare's low reasoning dropped, and the answer
  cap back at 400. Drive: `scripts/drive-leaguebot-builds.cjs` step 1b (mock: the note, and
  A QUICK GUESS for "tanky top for carries").

## Proof per push (house loop each time)
Each push: `npm run verify` → `checks:changed` → capture + audit (visual pushes) → `code-reviewer` → commit → one
`verify:clean` → push on the coordinator's word → `deploy-status` → `npm run read` → `docs/STATE.md`. All behaviour is
proved on a local dev server with the mock data. On the live site, only that it is there.
1. `Temp/check-leaguebot-builds.cjs`, seen failing first. The decoder runs on a recorded U.GG file (Ahri, kept in
   `fixtures/builds/`) and gives the cores, items, runes and skills, compared with what U.GG's own page shows for that
   file. The patch mapping works both ways. The thin-patch rule switches below 1,000 games and back, on two recorded
   files. A drive on the mock dev server: the section on the first screen with no Riot name, then at the top of BUILD
   after a look-up; pick a champion, lane and rank; the fallback note; USE IN THE PLANNER fills the planner. One look at
   the real U.GG file on SERVER through the script.
2. Recorded Riot page and two Data Dragon versions go in, and the expected lines come out. That covers an ability
   change, an item change, a rework line with no numbers, and a stat changed silently, found by the diff and not
   doubled. Build-shift lines come from two recorded U.GG files. Direction words are checked against a hand-made table.
3. `--dry` shows the plan and price per pass. One real batch for three champions through every pass (cents) is checked
   against the shapes, and its real cost is set against the table above. Then the whole patch, with Luke told the figure
   first. A bad answer gets refused (a made-up tag, a number in a sentence, a
   missing build), seen in a check with stand-in answers.
4. A set of 60 test questions from a different writer than the example questions (a free model drafts them once at
   build time and the builder reads each, or the builder writes them). None is a Claude example question. Each has the builds a
   person would expect. The matcher must put an expected build in its top 3 for at least 40 of them. The real figure
   is reported either way. Limits: the 21st question in an hour is refused, a tag click never is. The cache answers the
   same question twice with no second search.
5. With stand-in models (no calls out): the ladder order; the matcher unsure falling through to Groq; Groq too slow or
   over its share falling through to Cloudflare; both out giving the quick guess; no keys giving the quick guess; a late
   answer saved for next time; a question trying to give orders (only shortlist tags come back, anything else dropped);
   and no call ever going to Anthropic at question time. Once Luke's keys are in: one real question through each rung
   on SERVER, its wait written down.
6. Each restyle push: the render check per tab, `npm run contrast` in both themes and every constitution, capture +
   audit at 1440 and one look at 390, `ui-ux-auditor`. The four family tokens get their own check in `check-themes`.

## Questions for Luke
All four answered on 2026-12-05 (quoted under "Luke's words"). None open.

**Item 11 on Luke's list** (`I:\DEBASER\sessions\handovers\luke-list-items.md`; FREEPOOL keeps the hub): the site's
free-model keys. Luke puts `GROQ_API_KEY`, `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_AI_TOKEN` into
`G:\DEBASER-HOST\site-keys-paste.txt` (or types them into the hub's hidden prompt, which writes them there). Then
`merge-pasted-keys.cjs site` moves them into `G:\DEBASER-HOST\site.env`, and the next rebuild picks them up. This
unblocks the free rungs of ASK. It only works after push 5, which teaches the merge script those names.

## Defaults taken (the scout's; each is a small change to switch)
- Thin means under 1,000 games for that champion, role and rank. Ranks default to Emerald and up. Region: all.
- Per visitor: 20 questions an hour and 60 a day. Site-wide: 120 free-model calls an hour; Groq at most 200 a day,
  Cloudflare at most 65 (push 5; the card said 500 and 300: "As built, push 5").
- Changes shown: build shifts of 5 points or more.
- Patch-note text: Riot's page and the Data Dragon diff. The wiki is not used: its share-alike licence would need
  Luke's OK.
- Questions in English only.
- Arena and ARAM builds are out (Summoner's Rift ranked solo only; U.GG has the others for later).

## Risks (said once)
- **Unofficial sources:** U.GG's stats files are not a public API and may change or block. The script keeps the last
  good copy of every file, so the tab keeps working with an `AS OF <date>` note. OP.GG's MCP is the second source for
  the current patch. Riot's page layout may change; the Data Dragon diff still gives every number.
- **Cost:** the business key pays only for the batch: shown first by `--dry`, at most $5 a run and $15 a month, about
  $2.50 a month expected. Visitors' questions cost nothing; a bug that loops is stopped by the site-wide hourly ceiling
  and the daily shares, so it can't run up a bill, only use up a free day.
- **Free services are unofficial-grade for this job:** their free tiers change without notice, and the ledger shows
  them often busy or slow. Questions still get an answer (the matcher's guess) when both are out, and every answer
  they give is saved. The site's use shares Cloudflare's free day with the session pool (and Groq's, if the per-model
  allowance turns out shared), so on a heavy day sessions may find less left. The daily shares cap that.
- **Abuse by visitors:** question length, per-visitor and site-wide limits. Models only pick from a fixed list, so a
  question trying to make the site say something has nothing to say it with. Nothing a visitor types is stored except
  as normalised question words in the answer cache (no name, no address).
  **Risk:** that cache could keep an offensive question's words. Defaults: only questions that matched at least one
  real tag are cached, and the cache is never shown to anyone.
- **Free models down, out of allowance or keys not yet in:** the quick matcher answers alone and says so. Questions never
  fail outright. Anthropic down only delays the next patch's tags; last patch's tags keep working.
- **Visitors' words leave the house:** an unplaced question goes to Groq or Cloudflare as words only, said under the box.
  Nothing else about the visitor goes with it.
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
`build-shift.ts`, `number-tags.ts`, `vocabulary.ts`, `match.ts`, `ask.ts`, `ask-free.ts`, `free-day.ts`,
`builds-store.ts`), `app/lib/leaguebot/display/`,
`app/api/leaguebot/builds/route.ts`, `app/api/leaguebot/ask/route.ts`, `app/components/LeagueFindBuild.tsx`,
`LeagueBuildCard.tsx`, `LeagueChangeNotes.tsx`, `LeagueStatLine.tsx`, `LeagueItemCard.tsx`, `LeaguePhaseRow.tsx`,
`scripts/leaguebot-builds.mjs` (+ `scripts/leaguebot-builds/prompt.mjs`), `app/lib/leaguebot/fixtures/builds/`,
`Temp/check-leaguebot-builds.cjs`, `Temp/check-leaguebot-ask.cjs`.
Changed: `app/components/LeagueBuild.tsx` and `LeagueBot.tsx` (one mount line each; the LEAGUEBOT lane's files),
`app/lib/leaguebot/client.ts` + `fixtures/mock-answers.ts`, `app/lib/leaguebot/sources/safe-fetch.ts` callers' allowed
hosts (`stats2.u.gg`, `static.bigbrain.gg`, `api.groq.com`, `api.cloudflare.com`), `scripts/host/merge-pasted-keys.cjs`
(three key names, push 5), `app/lib/ui/themes.ts` and the theme CSS (the four family tokens), `package.json`
(`minisearch`, push 4), and in push 6 the existing League tab components.
Next.js: read `node_modules/next/dist/docs/` on route handlers before writing the two routes (AGENTS.md).
