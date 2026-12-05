# SPEC: LEAGUEBOT TIME, a scale of game time, then a friendlier LEAGUEBOT (card R1130-31; 2026-11-30)

Status: **building from the defaults the coordinator took** (below, "Defaults taken"). Luke has not been asked yet; an
answer from him that differs changes only that part. No database change. Scout and REUSE CARD:
`I:\DEBASER\sessions\scouts\R1130-31.md` (committed with step 1 as `docs/catalogue/cards/R1130-31.md`).
`SPEC-leaguebot.md` and `SPEC-leaguebot-live-champs.md` stand: keyless, the same sources in the same order, Riot's
rules, the art rule, Riot's notice at the foot.

## Luke's words
> "There is another feature request. For the leaguebot. Work on this in three steps. The new feature will be to show a
> selectable scale of a timeframe in the game and then the selected champion / user playing the champions average items,
> average stats as seen in game, average level, everything. The other steps will go into making the leaguebot UI more
> friendly and accommodating and feature full while also refining the data shown and the way it's shown. Make it fun to
> interact with for someone with ADHD while not being overwhelming." (2026-11-30, typed to the coordinator)

## What can be had without a Riot key (the scout, 2026-11-30)
- **One player's game, minute by minute: yes.** U.GG's match data (already used by REVIEW) holds, for each finished game,
  the player's and their lane opponent's gold, CS and XP every minute, every item bought with its second, the skill order,
  and the player's kills and deaths with their seconds. One request per game.
- **Champion-wide numbers at a minute: no source** (CORRECTED 2026-12-05: there is one. U.GG's `getMinuteByMinuteTierData`
  gives a champion's usual gold, CS, XP, kills, deaths and wards at every minute by lane and rank, keyless; LEAGUEBOT 20's
  feature 12 uses it, SPEC-leaguebot-20.md, "As built, 12". What follows was the scout's reading on 2026-11-30.) OP.GG's
  app server gives the champion's usual build *order* (starter, core, 4th to 6th item, skill order) but no times.
  Lolalytics and League of Graphs fill theirs by script or refuse scripts. Riot's own match timelines need a key. So
  "typical for the champion at minute N" can only come from games we average ourselves (Q1).
- **The stat panel: worked out.** No keyless source has the in-game stat panel minute by minute. It is worked out the
  way the game does it: the champion's base stats plus growth at the level (Riot's published formula, Data Dragon's
  numbers for the patch), plus the stats of the items owned. Runes, shards, passives, stacks and buffs are not in the data,
  so the panel says **"Worked out from level and items. No runes or temporary effects."** Attack speed uses the champion's
  base attack speed for its growth ratio (Data Dragon doesn't publish the ratio), so it can be a little off for champions
  whose ratio differs; the panel's note covers it.

## Questions written for Luke (2026-11-30; defaults in bold; held for his final batch, see "Defaults taken")
1. **Typical for the champion:** **A. Top players' games on a press** (about 10 recent games of 5 Master+ players on that
   champion, from OP.GG's leaderboard then U.GG's minute data, kept for the patch, labelled `TOP PLAYERS · 10 games`;
   about 15 requests per champion per patch) / B. only the player's own games, plus OP.GG's usual order without times.
2. **Where it lives:** **A. A fourth tab, TIME** / B. inside STATS, each champion row opening its own scale.
3. **How far back "your average" reaches:** **A. The last 10 games on that champion** / B. the last 20.

## Defaults taken (coordinator, 2026-11-30; Luke not asked yet)
The coordinator chose the three defaults and put them in Luke's final batch as defaults taken, not asked now (Luke today:
"prompt me in batches ... only if absolutely necessary"). These are the coordinator's decisions, not Luke's answers; each
is built as a small change that can be switched later.
- **Q1 → A, top players' games on a press**, on top of B, with these edges:
  - Labelled as what it is, `TOP PLAYERS · N games` with N the real count; never "the champion's average" or "typical".
  - Only on a press; kept for the patch in the server's memory keeper (`cache.ts`), no database change (if it ever
    needed a table, that is one question to the coordinator first); nothing fetched that isn't shown.
  - A ceiling across the whole site: `TOP_PLAYER_CHAMPIONS_PER_HOUR` (one constant, small) fresh champions an hour, the
    requests spaced, inside the visitor limit (20 a minute then; 60 since R1201-28).
  - When a source refuses, is slow or changes shape, the panel falls back to **B**, the player's own games plus OP.GG's
    usual build order (no times), and says so plainly. B is therefore built too.
  - The risk, said once: OP.GG's leaderboard and U.GG's match data are unofficial and may block or change shape.
- **Q2 → A, a fourth tab TIME.** The panel is one self-contained piece (`LeagueTime.tsx`, given a player, server,
  history and data) so a STATS row could open it later.
- **Q3 → A, the last 10 games**: one named constant (`TIME_GAMES` in `client.ts`); the strip always says `FROM <NAME>'S
  LAST N GAMES` with the real N (3 games reads 3).

## Step 1: TIME (the new feature)
A **TIME** tab beside STATS, LIVE and REVIEW (Q2 A).

**What you see, top to bottom:**
1. **The strip** (always visible, so nothing has to be remembered): the champion's icon and name, the player, the
   sample (`from your last 9 games on Ahri`), the patch. A champion picker: the player's champions from STATS, most played
   first, as icon keys; the last one picked is remembered.
2. **The scale.** One big readout, `MINUTE 15`, and a real slider under it from minute 1 to the longest game in the
   sample (capped at 40). Under the track, text keys for the stops that matter: `[5] [10] [15] [20] [25] [30]` and the
   spikes named in words, `[LVL 6] [1ST ITEM] [2ND ITEM]`. Arrows step a minute, Page Up/Down jump to the next stop,
   Home/End go to the ends, number keys 1-8 jump to minute 5, 10 ... 40. Every move answers at once (no APPLY, no wait:
   all the games are already in the tab).
3. **The headline:** one plain sentence for that minute, e.g. `Minute 15: level 11, 6,200 gold, Luden's done, 2nd item
   on the way.`
4. **Four big numbers:** LEVEL, GOLD, CS, K/D (with the lane opponent's beside each in a quieter tone, and the change
   since the pinned minute when one is pinned).
5. **Named chunks, each open/closed with one press, remembered:** `ITEMS (4)` the items usually owned by then (owned in at
   least half the games, Riot's icons, with how many of the games: `7/9`) and the next one usually bought; `STATS (8)` the
   worked-out panel (attack damage, ability power, health, armour, magic resist, attack speed, move speed, ability haste,
   and mana where the champion has it) with the note; `SKILLS` the order so far (`Q W E Q Q R`), from the most common
   order; `TIMINGS` when each item is usually finished (`Luden's 13:40, median of 8 games`), first back, level 6;
   `VS TOP PLAYERS` (Q1 A, on its own press).
6. **PIN:** a `[ PIN 15 ]` key pins the minute; moving on shows every number's change since the pin
   (`GOLD 9,100  +2,900 since 15`). `[ UNPIN ]` clears it.

**The numbers:** averages over the games that lasted at least that long (a minute past a short game's end isn't counted;
the strip says when the sample thins: `minute 32: 4 of 9 games still going`). Level from XP by Riot's XP table. Items
owned = the buys up to that minute, minus the parts that went into a finished item (Data Dragon's recipes). Finish times
are medians, not means. Kills and deaths by minute come from the game's events; assists aren't in the data and aren't
shown.

**The champion without a player:** with no Riot ID looked up, TIME shows only `VS TOP PLAYERS` for a champion picked
from the full list (Q1 A), or says what it needs.

**Being a good guest:** the player's games load once per champion picked, never all champions; each game is kept a day
(finished games don't change); the top players' sample is kept for the patch; the per-visitor limit (20 a minute then; 60 since R1201-28) stays.

## Step 2: a friendlier LEAGUEBOT
- **Easier to start:** the first screen asks for one thing (`Riot ID`) with the server guessed from the last one used.
  No real person's name is put on the page as our suggestion (coordinator, 2026-11-30): an example is only ever one of
  the looked-up player's own recent names, or there is none.
- **Remembers where you were:** the last tab, the last player and server, the last champion and minute in TIME, which
  chunks were open. Kept in the browser (localStorage, no database change).
- **Kinder when something is wrong:** a misspelt name says what was searched and offers the nearest fixes (tag missing,
  wrong server: `Not found on EUW. Try EUNE?`); a source down says which, what is shown instead, and offers `[ TRY AGAIN ]`.
- **Easier to find things:** each tab opens with its headline; a short `WHAT'S HERE` line; keyboard keys shown on the keys.
- `ui-ux-auditor` once on the whole window.

## Step 3: the data, refined
- **Headline first, detail on demand** in STATS, LIVE and REVIEW as in TIME: one sentence, up to four big numbers, then
  named chunks (open/closed, remembered).
- **Never the same thing twice:** where two tabs show one number (win rate, CS/min, the build), one place owns it and the
  other links to it.
- **Numbers that mean something beside each other:** every number beside its comparison (your average, the lane
  opponent's, the top players'), with units and the sample size; differences shown as `+` / `-` in the success/danger
  tokens. As built: the site has no success/danger colour tokens, so a difference is a sign, an arrow and a word in bold
  ink (`+4% ▲ BETTER`, `-0.3 ▼ WORSE`, `= SAME`), never colour alone; a comparison resting on fewer than 5 games says so
  in words instead (`FEW_GAMES`, coordinator's condition 2026-12-01).
- The advice logs keep their rules; their lines move under the headline.

## The ADHD-friendly rules (what I settled on, and where they come from)
1. **One focus at a time:** one big readout and one headline above everything (W3C COGA "Help users focus",
   w3.org/TR/coga-usable).
2. **Two levels at most:** headline and four numbers; everything else one press away in a named chunk. Deeper levels
   "usually have poor usability" (NN/g, progressive disclosure).
3. **Named ways in with counts:** `ITEMS (4)`, never `MORE` (same source).
4. **Small chunks:** about six items, eight stats per chunk (COGA "Avoid too much content").
5. **Nothing relies on memory:** the strip keeps champion, player, sample, patch and pin in view (COGA objective 6).
6. **Never asked twice:** the last player, champion, minute, tab and open chunks come back (WCAG 2.2 3.3.7 Redundant
   Entry; COGA).
7. **A real slider with words:** `aria-valuetext="Minute 15"`, arrows/Page/Home/End (WAI-ARIA slider pattern).
8. **A click-only way too:** the text stop keys under the track (WCAG 2.2 2.5.7 Dragging Movements).
9. **Every press answers at once:** no apply button; the whole panel follows the scale on every input (Bret Victor,
   "Explorable Explanations"; the house rule "instant feedback").
10. **Change, not only totals:** the pin and the `+` deltas (design choice, no study found; said so).
11. **Nothing moves by itself:** no auto-play through the minutes, no counters running (WCAG 2.2.2; the house "no
    easing"). Reward is shown with static marks: `+ NEW` beside items new since the last stop, `!` on a power spike.
12. **Plain words, same order every time:** `Gold`, not `GPM differential`; chunks never reorder.
13. **Say how old and how much:** patch, sample size, games still going at that minute.
14. **One plain suggestion:** under the headline, one line in the advice log's style when the numbers show something
    (`> Luden's lands 2 minutes later than in your wins.`). The rule, as built (step 3, `timescale.ts` `suggestion`):
    the first finished item that isn't boots in each game of the sample; the one most games finish first (a tie goes to
    the lower item number); its median finish time in the wins and in the losses; the line shows only when **each side
    has at least 3 games** (`SUGGEST_MIN_GAMES`) and **the two medians are at least 90 seconds apart**
    (`SUGGEST_GAP_SEC`). Otherwise there is no line at all, never a weaker one. It says both medians and both samples:
    `> Luden's is done 2:00 later in your losses than in your wins (median 13:40 against 11:40; 4 losses, 5 wins).`
The research found practitioner guides, W3C notes and design writing, but no peer-reviewed study of interfaces for ADHD;
rules 10 and 14 are design inferences.

## The toys (all text, no animation, no art)
Pin and compare; stops at the spikes (`[LVL 6]`, `[1ST ITEM]`); number keys as stops; text bars for gold and CS (`#` per
500 gold, the bar's length changes as you scrub); `+ NEW` marks on items that appeared since the last stop.

## Where the data comes from
| What | Source | When |
|---|---|---|
| The player's games on the champion | U.GG match list (fallback: none for minute data; OP.GG has no minute data, and TIME says so) | on pick, 10 minutes |
| Each game's minutes, buys, skills, kills/deaths | U.GG match (as REVIEW) | on pick, kept a day per game |
| Champion base stats and growth | Data Dragon `champion/<alias>.json` `stats` | per patch |
| Item stats and recipes | Data Dragon `item.json`: `stats` and the `<stats>` lines of `description` (ability haste, lethality, which `stats` lacks), `from` | per patch |
| Usual build order and skill order | OP.GG app server `lol_get_champion_analysis` | per patch |
| Top players' sample (Q1 A) | OP.GG `lol_list_champion_leaderboard`, then U.GG match list and match per player | on a press, kept for the patch |

## Code
- `app/lib/leaguebot/timescale.ts` (pure): average at a minute, items owned, finish times, level from XP, deltas.
- `app/lib/leaguebot/champion-stats.ts` (pure): Riot's growth formula, items' stats, the `<stats>` parser.
- No new route (as built): `client.ts` `lookUpTimeGames` asks the routes REVIEW and STATS already use (`/api/leaguebot/
  champion` for the list, `/api/leaguebot/match` per game, three at a time), so each game is kept a day on the server and
  counted against the 20-a-minute limit only when fresh.
- `app/components/LeagueTime.tsx` and the tab in `LeagueBot.tsx`; `static-data.ts` keeps the champions' `stats` and the
  items' recipes, prices and `<stats>` lines.
- Mock: `mock-answers.ts` `mockTimeGames` varies the recorded game ten ways per player (a name ending `1`: one game; `3`:
  three; `7`: none; starting `blocked`: U.GG down). Drive: `scripts/drive-leaguebot-time.cjs --serve`.
- `VS TOP PLAYERS` (Q1 A, with B under it), as built: `GET /api/leaguebot/top-players?region&champion&lane&patch`
  (`app/api/leaguebot/top-players/route.ts`) over `app/lib/leaguebot/sources/top-players.ts`: OP.GG's leaderboard (first
  5 players with a Riot ID), 2 recent games each from U.GG, read one request at a time 300 ms apart; kept a day per patch
  in the keeper; `TOP_PLAYER_CHAMPIONS_PER_HOUR = 6` across the site (18 since R1201-28); over 45 seconds, a refusal, a changed shape or the
  ceiling used up answers B (OP.GG's usual starter, core, boots and skill order for the champion and the player's usual
  lane, kept 6 hours) with the reason. The panel (`VsTopPlayers` in `LeagueTime.tsx`) asks only on its press and sets
  level, gold and CS at the scale's minute beside the player's, with the gap and the items they hold. Mock: a name ending
  `3` gets B.
- **The champion without a player** (above) is not in step 1: TIME opens from a looked-up player. It goes with step 2's
  "easier to start". Rule 14's one plain suggestion under the headline goes with step 3 (the data, refined).
- After the step-1 review: a sample past 45 seconds stops at its next gap (no second crawl behind a refused answer); a
  build that didn't come isn't kept; a fresh sample counts against the visitor before it takes a slot; the skill order is
  always one a game really took; `+ NEW` is since the last minute shown; TIMINGS has the first back; CS has a text bar
  (`#` per 10 CS); `[ TRY AGAIN ]` asks again. U.GG's own paging inside one player's list (up to 3 pages) has no gap.
- **Step 2, as built (2026-12-01):**
  - `app/lib/leaguebot/find-help.ts` (pure): each server's usual tag (`TRY Name#TAG` when the tag is missing), the
    servers to try when a player isn't found (the tag's own server first, then two nearby, never the one just asked),
    and the `LOOKED UP HERE` list (5, newest first, one per player and server, checked on reading back).
  - Memory, all in this browser (no database): `debaser.leaguebot.v1` (server, tab, the list), `.time.v1` (TIME's
    champion, minute, open chunks), `.alone.v1` (the champion panel's champion, lane, minute). Arriving at a bare
    `/leaguebot`: the player in the address, else your saved Riot ID, else the last one looked up; never over a look-up
    you already started.
  - Kinder faults: not found offers `[ TRY EUNE ] [ TRY TR ]` keys; a look-up that fails outright, and every
    source-down note, offer `[ TRY AGAIN ]` (the first is an ordinary look-up, the notes' one a fresh read).
  - Easier to find things: `WHAT'S HERE` under the tabs, `LOOK UP · ENTER`, and the scale's keyboard keys written out.
  - The champion without a player: `app/components/LeagueTimeAlone.tsx`, shown when nobody is looked up: type part of a
    name, pick, a lane, one press; the same `TimeScale` and top-players route as TIME (`lookUpTopPlayers(null, ...)`);
    a late reply never lands on a different choice. `TimeScale` and `UsualBuild` are exported from `LeagueTime.tsx`.
  - Mock: `elsewhere...` is found only on EUNE; `down...` fails outright; with no player, SUPPORT gets the usual build.
    Drive steps 8 to 10.
- **Step 3, as built (2026-12-01; the coordinator's conditions):**
  - `app/components/LeagueChunks.tsx`: `useChunks`, `Chunk`, `AllKey`, `Figures`, shared by STATS, REVIEW and LIVE.
    A chunk's header is a real button (Enter and Space, `aria-expanded`, the focus stays on it, the ring in the title's
    own ink so it shows in every CONSTITUTION look, no motion). Which chunks are open is remembered per tab in this
    browser (`debaser.leaguebot.chunks.v1`); a first visit opens only the first chunk (LIVE: YOUR LANE and ADVICE),
    a reversible default. One `[ OPEN ALL ]` / `[ CLOSE ALL ]` key per tab (TIME too).
  - `· NEW` on a closed chunk's header when what it holds changed since it was last seen (the advice lines, a count),
    per player; the first sight only sets what counts as seen; opening it clears the mark.
  - `app/lib/leaguebot/compare.ts` (pure): `versusWords`, the sign-and-word comparison and the few-games words.
  - STATS: a headline (`Last 20 games: 12 won, 8 lost; better than the 80 before in 3 of 4 numbers.`), four numbers
    (win rate, KDA, deaths, CS a minute: the last 20 against the games before, each with its sample), then ADVICE,
    OVERVIEW, FORM, LATELY, LP OVER TIME, PAST SEASONS, CHAMPIONS, LANES, HARDEST LANE OPPONENTS. One owner per
    number: LATELY and OVERVIEW leave those four to the top and keep a key to them.
  - REVIEW (a game open): a headline (result, champion, lane, opponent, length, KDA, gold at 15), four numbers against
    your usual on that champion (gold at 15 against the lane opponent), keys `[ YOUR CHAMPIONS ON STATS ]` (opens STATS
    on CHAMPIONS, the owner of the per-champion numbers) and `[ BOTH SCOREBOARDS ]`, then ADVICE, YOUR LANE, BUILD,
    TIMELINE.
  - LIVE (in a game): the clock, a headline (you, lane, opponent, OP.GG's lane verdict), the next objective and both
    laners' record on their champion (the team tables own those), keys `[ ALL SPAWNS ]` (MATCH CLOCK) and
    `[ BOTH TEAMS ]`; THIS PLAYER under a picked champion keeps `[ ALL YOUR CHAMPIONS ON STATS ]`.
  - TIME: rule 14's suggestion under the headline; the champion panel's boxes take the same `Figures`.
  - Mock: a name starting `slow` buys 2:30 later in its losses (the suggestion shows), `even` at the same times (it
    doesn't); both play every game to its recorded end. Drive step 11; render check (STATS).

## Proofs
- **Step 1:** `Temp/check-leaguebot-time.cjs`, seen failing first: averages at minute 10 from three recorded games checked
  against numbers worked by hand; level from XP; items owned (parts absorbed); finish medians; the stat formula against
  the wiki's worked example; the `<stats>` parser on real item text. A drive on a local mock dev server: move the scale,
  the whole panel follows; pin and compare; a player with one game; U.GG down. Capture + audit; 390 wide not broken. One
  short look at the real sources for one player and champion.
- **Step 2:** the drive again with a reload (everything remembered), a wrong name, a source down; `ui-ux-auditor`.
- **Step 3:** the render check per tab (headline first, chunks); the drive; capture + audit.
- Each step: verify, checks:changed, `code-reviewer`, commit, one verify:clean, push, deploy-status, `npm run read`.

## Risks (said once)
- U.GG and OP.GG are unofficial and may block or change; TIME needs U.GG's minute data and has no fallback for it. When
  U.GG is down TIME says so plainly; the other tabs fall back as today.
- The stat panel is worked out, not read from the game (labelled).
- A player with few games on a champion gets thin averages: the sample size is always shown, and under 3 games the
  scale says `FROM ONE GAME: READ IT LOOSELY` (or two).
- Selling isn't in U.GG's data: when more than six items would be held, the cheapest counts as sold (said under ITEMS).

## Out of scope
Anything inside a running match; a score or ladder of players; runes' effects in the stat panel; storing match data;
Arena/ARAM.
