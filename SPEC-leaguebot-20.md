# SPEC: LEAGUEBOT 20, more specific game data, Riot's icons on the stats, twenty features (card R1201-20; 2026-12-01)

Status: **building, one push at a time** (the list under "The pushes" says which are live). The plan was read and
approved by the coordinator on 2026-12-01; Luke has not been asked anything: every choice that could have been a question
is under "Defaults taken" as the building session's own, and what only he can decide is under "For Luke". No database
change, no download, no new library. REUSE CARD: `docs/catalogue/cards/R1201-20.md`.
`SPEC-leaguebot.md`, `SPEC-leaguebot-live-champs.md` and `SPEC-leaguebot-timescale.md` stand: keyless, the same sources,
Riot's rules, the art rule, Riot's notice at the foot.

## Luke's words
> "regarding league bot, persist with a new fable session running on the pc at full power, it needs to find ways
> creatively to ascertine as specific as possible data on games, it needs to add icons to the stats and inmplement 20
> creative constructive features on what we already have that increase the interactability and the way the information
> can be used, for example an intuitive builder and comparisons and tools that can be useful to learn more about yourself
> and your opponents and conitnue to improve" (2026-12-01, typed to the coordinator)

> "Make it fun to interact with for someone with ADHD while not being overwhelming." (2026-11-30, the TIME request)

## What it means
1. **More specific data** from the doors LEAGUEBOT already uses, before any new one.
2. **Riot's own icon before each stat** that has one. A stat Riot has no icon for keeps its word alone.
3. **Twenty features** on what is there: a builder, comparisons, tools to learn about yourself and your opponents and to
   keep improving. Each opens on one headline, the rest folded; keyboard reachable; nothing moves unasked; no meaning
   carried by colour alone; mock and real data both; desktop first, not broken at 390 wide.

## What the sources can give (the scout, 2026-12-01, real keyless asks)
- **U.GG's match data, asked in full** (the request REVIEW and TIME already make): all ten players every minute (gold,
  XP, CS, jungle CS, level, damage dealt and taken, where they stood), every kill with its place, victim and helpers,
  every ward with its kind, owner and time (no place), every tower with its lane and tier, items sold as well as bought.
  REVIEW keeps only the player against their lane opponent today. About 124 KB a game in full, so only REVIEW asks in
  full; TIME keeps its light ask.
- **U.GG's champion minutes**: the champion-wide average at every minute (gold, CS, XP, kills, deaths, wards), by lane
  and rank. `SPEC-leaguebot-timescale.md` says there is no source for this; it is corrected in the push that first uses
  it (push 3).
- **OP.GG**, wider than used: later items with their rates, counters, synergies; per game, the damage split, damage to
  objectives, control wards bought, multi-kills. Its game numbers are not Riot's, so a game is matched to U.GG's by start
  time and champion, and when it can't be matched the extra numbers are left out and the page says so.
- **Data Dragon**: item prices, what an item builds from, item tags.
- **Community Dragon**: Riot's stat icons (below).
- **Not used:** Riot's official API (needs a key only Luke can create) and the game's own live feed (a web page can't
  read it; it needs a helper program on the gaming PC). Both are under "For Luke"; neither is built.
- **Never shown**, whatever a source sends: a score, grade or tag of ours or theirs (U.GG's `performanceScore`,
  `carryPercentage` and post-game tags, OP.GG's `op_score` and `lane_score`). No look-up in champion select. No enemy
  cooldown timers.

The risk, said once: U.GG and OP.GG are unofficial doors and can change or refuse without warning. Every new field is
optional, and a section whose data didn't come says "not available for this game" instead of breaking. There is no
second source for minute-by-minute data.

## Push 0: the stat icons
**What you see:** a small Riot icon before each stat named below, on STATS, LIVE, REVIEW and TIME. The word is still
printed, exactly as before. Each icon sits on a small black chip, because Riot drew them pale for its dark client and they
would vanish on a bright look. The chip is black in every look (the `ink-plate` token; `chrome-dark` was tried first and is
yellow on the bright look). The one icon Riot drew dark, the vision eye, sits on a white chip (`ink-bar`) instead.

**How it behaves:**
- The word is what a screen reader reads; the icon is decoration and can't take the keyboard.
- If an icon doesn't load (Community Dragon is a volunteer mirror, and its `latest` folder can move a file), its small
  space stays empty and the word stays where it was: nothing moves.
- Riot's files load straight from Community Dragon, like the rank crests. Nothing is copied into `assets/`. Riot's "not
  endorsed" notice stays under the window. The dated line is in `.claude/rules/art.md`.

`CD` = `https://raw.communitydragon.org/latest/plugins`; `CDG` = `https://raw.communitydragon.org/latest/game`

| Stat as LEAGUEBOT words it | Riot's file | Folder |
|---|---|---|
| ATTACK DAMAGE | `scalead.png` | `CD/rcp-be-lol-game-data/global/default/assets/ux/fonts/texticons/lol/statsicon/` (the same down to RANGE) |
| ABILITY POWER | `scaleap.png` | |
| HEALTH | `scalehealth.png` | |
| ARMOUR | `scalearmor.png` | |
| MAGIC RESIST | `scalemr.png` | |
| ATTACK SPEED | `scaleas.png` | |
| MOVE SPEED | `scalems.png` | |
| ABILITY HASTE | `scaleah.png` | |
| MANA | `scalemana.png` | |
| CRIT CHANCE | `scalecrit.png` | |
| LETHALITY, ARMOUR PEN | `scaleapen.png` | |
| MAGIC PEN | `scalempen.png` | |
| LEVEL (a champion's, and LEVEL AT a minute) | `scalelevel.png` | |
| COOLDOWN | `scalecooldown.png` | |
| RANGE | `scalerange.png` | |
| GOLD, GOLD/MIN, GOLD AT a minute | `scoreboard-coins-icon.svg` | `CD/rcp-fe-lol-postgame/global/default/` (the same down to the clock) |
| KDA, K/D/A, K / D | `scoreboard-kda-icon.svg` | |
| CS, CS A MINUTE, CS/MIN, CS AT a minute | `scoreboard-stat-switcher-minions-slain.svg` | |
| DAMAGE, DAMAGE A MINUTE | `scoreboard-sword-icon.svg` | |
| DAMAGE TAKEN (from push 1) | `scoreboard-stat-switcher-shield.svg` | |
| VISION/MIN, VISION A MINUTE | `scoreboard-stat-switcher-eye.svg` | |
| MIN A GAME, the game clock on LIVE | `clock-icon.svg` | |
| KILLS (a team's) | `kills.png` | `CD/rcp-fe-lol-match-history/global/default/` (the same down to INHIBITORS) |
| TOWERS | `tower-100.png` | |
| DRAGONS | `dragon-100.png` | |
| BARONS | `baron-100.png` | |
| RIFT HERALD | `herald-100.png` | |
| INHIBITORS (from push 1) | `inhibitor-100.png` | |
| VOID GRUBS | `grub.png` | `CDG/assets/ux/minimap/icons/` (the match history's own grub file, `right_icons_grub.png`, is a strip of several pictures, so the minimap's single one is used) |

**The word alone, no icon** (Riot has none that means this): WIN RATE, DEATHS, DEATHS A GAME, KILL PART. / K.P., KILL
SHARE, LP, GAMES, FORM, XP, FIRST BACK, CHAMPIONS, SHORT / LONG, COST, NEXT OBJECTIVE, the account's level in the header
(it is not a champion's level), and the lanes (see "Defaults taken").

**Where:** the table is `app/lib/leaguebot/stat-icons.ts` (one word, one file; a new stat is one line). The piece that
draws it is `app/components/LeagueStat.tsx`; the big numbers (`Figures` in `LeagueChunks.tsx`) and every table head use
it, so a stat added to the table gets its icon on every tab at once.

**Proof:** `npm run checks -- --only check-leaguebot-20-icons` (offline: the table, the hosts and folders, the SPEC's
table by hand, the word-stays behaviour); `node scripts/drive-leaguebot-20.cjs --serve` (a real browser on mock data:
icons drawn on all four tabs, the icon folders refused and nothing moves, bright and dark looks, 1366 and 1920, 390
wide); once before a push and never in the suite, `node scripts/drive-leaguebot-20.cjs --icons-live --sheet` (asks every
address for real and draws them all on one sheet for a look by eye).

## The pushes
Smaller pushes are fine; a push too big for one review is split. Twenty features in all.

| Push | Features | State |
|---|---|---|
| 0 ICONS | Riot's icons on the stats | built (f1ffcae9) |
| 1 THE WHOLE GAME (REVIEW) | 1 ALL TEN, MINUTE BY MINUTE · 2 YOUR DEATHS, ONE BY ONE · 3 WARDS · 4 FIGHTS & DAMAGE | built |
| 2 BUILD (new tab) | 5 BUILD PLANNER · 6 SPIKES BY MINUTE · 7 TWO BUILDS SIDE BY SIDE · 8 WHAT AN ITEM IS WORTH | built (the champion's usual curve for SPIKES came with 12, 2026-12-05) |
| 3a COMPARE | 9 LANE RACE · 10 WINS AGAINST LOSSES · 11 ANY TWO SPANS | built |
| 3b COMPARE | 12 THE CHAMPION'S USUAL (a new route) | built (2026-12-05): TIME, REVIEW and BUILD's SPIKES; OP.GG's per-game damage split on REVIEW (12b, R1205-14) |
| 4 OPPONENTS | 13 MATCHUP NOTEBOOK · 14 YOU HAVE MET BEFORE · 15 HOW THEY PLAY THE FIRST 15 · 16 TWO PLAYERS SIDE BY SIDE | 13 and 14 built (push 4a) · 16 built, on STATS (COMPARE WITH ANOTHER PLAYER) · 15 built, on LIVE (2026-12-05) |
| 5 IMPROVE (new tab) | 17 HABITS · 18 GOALS · 19 ONE THING FOR THE NEXT GAME · 20 TODAY, AND PERSONAL BESTS | built (the panels by the gaming PC session, the tab on SERVER) |

### Push 1 · THE WHOLE GAME (REVIEW)
Four new sections under an opened game on REVIEW, each one sentence first and the rest behind its fold, with the
game's own TIMELINE now saying which dragon and which tower ("DRAGON (HEXTECH) TAKEN BY THEIR TEAM", "TOWER (OUTER, TOP
LANE) ...") and the TEAMS line counting inhibitors.
1. **ALL TEN, MINUTE BY MINUTE.** A scale (the browser's own slider: arrows step a minute, Home and End go to the start
   and the end) with keys for minutes 5, 10, 15 ... and the end. All ten players line up at that minute with level,
   gold, XP, CS, all damage and damage taken; five keys put them in order of any of those. The sentence says who had
   the most and where you stood ("You were 7th of ten with 5,223"), or who was level when nobody had the most (at 0:00
   everyone has the same gold: "all ten were level on gold: 500 each"). It opens at minute 15, most gold first. The
   sentence's box is always as tall as the longest sentences this game can say (they lie unseen in the same box), at
   any width and text size, so the scale never moves while you move it. The last row is the end of the game: its
   numbers are the scoreboards', and a kill in the part-minute after the last whole minute counts in it.
2. **YOUR DEATHS, ONE BY ONE.** Each death: the time, the place in words ("the river, top side", from
   `zones.ts`), who killed you and who helped, your level and gold against the killer's at the minute mark before,
   about how much gold you had not yet spent, about how many teammates were near, and OUTNUMBERED when more of theirs
   took part than you had near. The sentence counts the outnumbered ones.
3. **WARDS.** Yours by kind (trinket, sight, control), wards you cleared, and how many in each phase (0 to 10, 10 to
   20, after 20), beside your lane opponent's. Says plainly that U.GG gives no ward places.
4. **FIGHTS & DAMAGE.** The damage you took in each minute as a chart, your damage to champions and your share of your
   team's, and your fights: the minutes you took the most, got a kill, helped with one or died.

**What "about" means, said on the page:** U.GG samples each player once a minute. Who was near comes from where each
player stood at the nearest minute mark (`NEAR` in `whole-game.ts`). Unspent gold is what you had earned at the minute
mark before, less what your items had cost by the death itself; selling is not in the data, so it runs a little low,
never high.

**Found while building (2026-12-01):** U.GG's per-minute "damage to champions" is in fact ALL damage (minions and
monsters too): its last row is several times the scoreboard's number for the same player. So the page calls it ALL
DAMAGE, and damage to champions alone stays where it is exact, on the scoreboards. Gold, level, CS and damage taken at
the last row equal the scoreboards for all ten players (the check proves it on the recorded game, which is also what
proves each minute row was matched to the right player).

**Not built: the damage split** (physical, magic, true; damage to towers and objectives) from OP.GG's row for the same
game. OP.GG's game ids are not Riot's, so the row has to be matched by start time and champion; it is put off to push
3, where OP.GG's rows are read anyway. (Built 2026-12-05 as 12b: see feature 12's "As built, 12b".)

**Two asks, not one.** TIME opens ten games at a time through the same look-up and needs none of this, and so do the
top players' games: they keep the light ask, word for word as it was (`REVIEW_QUERY`). REVIEW alone sends the wide one
(`WHOLE_REVIEW_QUERY`, `/api/leaguebot/match?...&whole=1`, mapped by `sources/review-whole.ts`). U.GG's own score of a
player (`performanceScore`, `carryPercentage`) is never asked for and never comes out, even from an answer that
carries it.

**A second opening asks nobody** (the coordinator's condition 4). A finished game never changes. The last
`REVIEWS_KEPT` (6) games opened on REVIEW are kept in the visitor's own browser (`review-store.ts`, key
`debaser.leaguebot.reviews.v1`), with no end date; the oldest goes when a seventh comes in, and a browser with no room
keeps fewer or none and still shows the game. Only an answer that carries the whole game is kept, so a thin one (U.GG
left a part out) is asked for again next time. Opening a kept game asks neither LEAGUEBOT's server nor U.GG. Apart from
that, the server keeps a game it has read for 24 hours in memory (`KEEP.match` in `cache.ts`, gone at each rebuild)
under its own key, so two visitors opening the same game cost U.GG one ask. Nothing is written to SERVER's disk or the
database.

**The mock game** is one recorded wide answer (`fixtures/ugg-match-whole.json`) with all ten players renamed and the
match id replaced, and that answer through the mapper (`fixtures/match-review-whole.json`). The maker refuses to write
while any original name or the match id is left ("originals checked 11, left 0"); the check proves every name anywhere
in the recorded answer is one of the ten made-up ones.

**Proof:** `npm run checks -- --only check-leaguebot-20-whole` (the two asks; the recorded game's numbers against its
own scoreboards; a small made-up game worked by hand; places in words; the light answer unchanged; the store; the four
sections on screen); `node scripts/drive-leaguebot-20.cjs --serve` steps 2b and 2c (a real browser on mock data, by
keyboard: Tab reaches the scale, arrows, Home, End, the minute keys and the order keys work, the scale never moves, and
a second opening shows the kept copy).

### Push 2 · BUILD (a new tab)
A fifth tab, BUILD, after TIME. One sentence first ("Ahri at level 11 with 3 items: 7,150 gold."), then four folded
sections; the planner is the one open. Everything it remembers is in the visitor's own browser.
5. **BUILD PLANNER.** A champion (the ones this player has played most as keys, or type part of any name), a level
   (the browser's own slider, 1 to 18: arrows step, Home and End jump), and up to six items. The six places are always
   drawn, EMPTY or full, so adding an item moves nothing under it. An item is found by typed words or by the stat it
   gives (GIVES: cheapest first), with Riot's icon, its price, [ WORTH ] and [ ADD ]; the list is what anyone can buy on
   Summoner's Rift (`ItemEntry.shop`: no other mode's copy, nothing tied to one champion or an ally, nothing hidden or
   not for sale), one entry a name. A refusal says why in words ("Long Sword is already in the build.", a second pair
   of boots, a seventh item, an item that is not in the shop, the same item under Riot's other number for it), and
   START FROM goes through the same door, so it can never lay down what the finder would not offer. Each item in the build can move earlier or later (the keyboard follows it), show its
   WORTH, or be taken out (the keyboard goes to the next item, never nowhere). The stat panel (the same stats and icons
   as TIME's) and the gold follow every change. START FROM: [ YOUR USUAL ] (what you built most on that champion in the
   games already read; offered only when there are some), [ WHAT TOP PLAYERS BUILD ] (one ask on a press: what this
   server's top players of the champion finished most, in the order they finished them, or OP.GG's usual build when
   their games cannot be read), [ EMPTY ]. An answer that comes back after you have changed the build is laid on the
   build as it is now, and is dropped if you have changed champion meanwhile. KEEP: a name and [ SAVE ] (12 builds at most, by name; the same name saves
   over), [ COPY AS TEXT ] (the text is also shown, for a browser that will not copy by itself), and each saved build
   with [ LOAD ] and a [ DELETE ] that takes two presses of the same key.
6. **SPIKES BY MINUTE.** On a press, [ YOUR USUAL GOLD ON <champion> ] reads your last games on that champion minute
   by minute (the same look-up TIME uses, nothing kept) and says at about which minute each item of the build would be
   finished, in order, on your usual gold. Changing the build afterwards re-works the minutes without asking again.
   NOT built yet: the champion's usual curve (it needs push 3's `/api/leaguebot/champion-minutes`) and a single kept
   REVIEW game as the curve.
7. **TWO BUILDS SIDE BY SIDE.** Any two of: the build on screen and the saved ones. Stat by stat, with ▲ MORE, ▼ LESS
   or = SAME as a sign and a word (never colour alone), each side at its own champion and level, and the gold
   difference in the sentence. Magic pen is flat, per cent or both, and the two are never added: flat is set against
   flat and per cent against per cent ("▲ 10 + 5% MORE"), and when one is more and the other less the row says so
   ("≠ 8 MORE, 5% LESS") and the sentence counts it as "more one way and less the other". The sentence names only
   what there is (never "less of 0 stats").
8. **WHAT AN ITEM IS WORTH.** Opened from any [ WORTH ] key: the item's price against what its stats alone would cost,
   each stat priced from the cheapest basic item that gives only that stat (named: "PRICED FROM LONG SWORD"), what it
   builds from with prices, and the percentage in the sentence. Says plainly that it prices raw stats only: what an
   item does (passives and actives), and life steal, regeneration and tenacity, are not priced.

**Kept in this browser only** (FOR LUKE 4's default): the saved builds under `debaser.leaguebot.builds.v1`
(`build-store.ts`, `BUILDS_KEPT` 12) and the build on screen under `debaser.leaguebot.build.draft.v1`, so a reload or a
change of tab loses nothing. A build read back is whole or nothing: an item Riot has since removed drops out of the
build on screen and of every saved one (`knownBuild`), a broken entry is ignored. No table, no account, nothing on SERVER.

**Nothing moves unasked:** six fixed places, an EMPTY one exactly as tall as a full one (it holds a full place's icon
and keys unseen); the line that says what just happened (`role="status"`) has its two lines
of room reserved; the champion field stands before its keys; DELETE is one key whose words change.

**No new route, host, library or download.** START FROM and SPIKES use look-ups LEAGUEBOT already had
(`lookUpTopPlayers`, `lookUpTimeGames`), each on a press, mock and real both.

**Proof:** `npm run checks -- --only check-leaguebot-20-build` (the shop; a build read back; refusals; gold and the stat
panel at a level by hand; the text; spikes on a made-up curve; two builds; an item's worth; the store; the screen with a
kept build); `node scripts/drive-leaguebot-20.cjs --serve` step 4b (a real browser on mock data, by keyboard alone:
level, find, add, the refusal, GIVES, SAVE, COPY, a reload, WORTH, SIDE BY SIDE, TAKE OUT, LOAD, SPIKES, START FROM, a
move, the two-press DELETE; nothing below the build moves when an item is added).

### Push 3 · COMPARE (two pushes: 3a reads only what the tab already holds; 3b brings the new route)
**3a (built): features 9, 10 and 11.** Nothing new is asked of anyone: all three are worked out from the games STATS
and REVIEW have already read. No new route, host, library or download, and nothing kept.
9. **LANE RACE.** In REVIEW, a folded section above the whole game, for any game with a known lane opponent. One
   sentence first, about the gold lead ("The gold lead changed hands 4 times: you held it at 12 of the game's 29 minute
   marks, and you had it from 24:00 (you were 1,401 ahead at the end)."). Then a scale through the game (the browser's
   own slider, opening at minute 10: arrows step, Home and End jump) with gold, CS, XP and level for you and for the
   opponent's champion at that minute, and who is ahead in a sign and a word (▲ 24 AHEAD, ▼ 95 BEHIND, = LEVEL), never
   colour alone. Then [GOLD] [CS] [XP] pick whose lead to follow: every minute the lead went to one of you, with what
   happened in the minute before it (your deaths and kills, the opponent's kills and deaths away from you when the whole
   game was read, a tower taken, and a trip back to base, known from your buys) or, when nothing did, a line saying it
   came from the lane itself; each has a [ SEE MINUTE n ] key that moves the scale there. A lead counts from 100 gold,
   3 CS or 100 XP apart (`RACE_FLOOR`): closer than that is nobody's lead, so two players a few gold apart do not
   "change hands" every minute. Said on the page: there is one reading a minute, so a lead that came and went inside a
   minute is not seen, and the opponent's trips to base are not known. The opponent is named by champion, never by
   name.
10. **WINS AGAINST LOSSES.** On STATS, a folded section: your own games split by result, ten numbers side by side (KDA,
    kills, deaths and assists a game, CS, gold, damage and vision a minute, kill participation, minutes a game), each
    row saying ▲ MORE, ▼ LESS or = SAME (never BETTER or WORSE: it shows what is different in the games you win). The
    sentence names the widest gap for its size ("Your 58 wins against 40 losses: the widest gap is KDA, 4.00 in wins
    and 1.45 in losses."). A number that rests on fewer than five games on either side (`FEW_GAMES`) is shown, with
    both counts, but not compared: its row says FEW GAMES (3 AND 12).
11. **ANY TWO SPANS** (on the page: YOU AGAINST YOURSELF). On STATS, a folded section: any two parts of your own games,
    number by number. It opens on the last 10 against the 10 before. One key for each ready-made pair that the games
    hold both halves of (LAST 10 AGAINST THE 10 BEFORE, THIS PATCH AGAINST LAST, your two most played champions, your
    two most played lanes), and two pickers, FIRST and SECOND, listing every part: by recency, by patch, your eight
    most played champions, each lane. Eleven rows (the ten above and win rate), each ▲ BETTER, ▼ WORSE or = SAME with
    the size of the difference (fewer deaths is better; the length of a game is only MORE or LESS), or FEW GAMES. The
    difference is of the two numbers as printed, so a row never says 0.1 between two numbers that read the same. The
    sentence counts them ("THE LAST 10 (10 games) against THE 10 BEFORE (10 games): better in 9 of 11 numbers, worse
    in 0."). Games under five minutes (remakes) are left out, as everywhere on STATS. The pair picked is not
    remembered: it is back on the first pair after a reload or a change of tab.

**Nothing moves unasked:** each table always has the same rows (ten, eleven, four); the column heads are fixed words
(FIRST, SECOND), never a part's own name, which could wrap and push the rows down; each sentence's box already holds
its longest form unseen. The race's list of lead changes, the one thing that changes length, comes last in its section.

**Proof:** `npm run checks -- --only check-leaguebot-20-compare` (hand-worked numbers on made-up games: the race at a
minute, the floor, each kind of "what had just happened", every span and ready-made pair, FEW GAMES, the rounding, the
remake left out, both sentences, and the two sections and the race drawn); `node scripts/drive-leaguebot-20.cjs --serve`
steps 1b and 2d (a real browser on mock data, by keyboard alone: the pair keys, the SECOND picker down to a part with
two games, the race's scale through every minute, the lead keys, a SEE MINUTE key; no table moves inside its section).

**3b (planned): feature 12 and the route.**
12. **THE CHAMPION'S USUAL.** On TIME and REVIEW: a third column beside your numbers at a minute, what players of that
    champion, lane and rank usually have. Pick the rank. A new route, `/api/leaguebot/champion-minutes` (mock and real),
    kept per patch. With it: the champion's usual curve for BUILD's SPIKES, and OP.GG's damage split for REVIEW.

### Push 4 · OPPONENTS
13. **MATCHUP NOTEBOOK.** Write a short note of your own against any enemy champion. It comes back by itself on LIVE
    when you meet that champion and on REVIEW for that game. Copy all as text.
14. **YOU HAVE MET BEFORE.** On LIVE and REVIEW: your record against each enemy champion from your own history, and a
    quiet line when a player in the game was in one of your recent games.
15. **HOW THEY PLAY THE FIRST 15.** On LIVE, on a press, one enemy at a time: from their last few games on that
    champion, when they usually first go back, their gold and CS at 10, where their early kills and deaths happen (in
    words).
16. **TWO PLAYERS SIDE BY SIDE.** Type a second Riot ID: both players' numbers side by side. A comparison, not a
    ranking.

**As built, push 4a (2026-12-01): 13 and 14 are on the page; 15 and 16 are not.** The panels are the gaming PC
session's; where they sit is SERVER's. 13: MATCHUP NOTEBOOK is the last section of STATS (closed to begin with;
every note, a champion picker, COPY ALL AS TEXT), and one note sits under YOUR LANE on LIVE and at the end of AGAINST
YOUR LANE OPPONENT in an opened REVIEW game, for that game's lane opponent. `[ WRITE A NOTE ]` puts the keyboard in
the box; SAVE, CANCEL and the second DELETE give it back to the note's key. The notebook's list holds still while it
is open: a saved note stays where it was written, a deleted one keeps its place saying NONE YET (the list is put in
order, newest first, the next time it is drawn). A browser that refuses storage shows the notes as NONE YET and says
"THIS BROWSER WOULDN'T SAVE IT." 14: MET BEFORE is a section on LIVE (only once there is a game and a history) and in
an opened REVIEW game (that game left out of "before"), drawn by `app/components/LeagueMet.tsx` from the match
history the window already holds: nobody is asked, nothing is kept. 16's panel and library wait on the branch
`leaguebot-20-mount2` until STATS has a second look-up for it. **Proof:** `check-leaguebot-20-mount` (MET BEFORE
where it sits), `check-leaguebot-render` (the notebook's place on STATS), `check-leaguebot-20-self*` and `-pair*`
(the panels), and step 4d of `scripts/drive-leaguebot-20.cjs` for the keys.

**As built, 12 (2026-12-05): THE CHAMPION'S USUAL is on TIME, REVIEW and BUILD's SPIKES.** The source, proved by real
keyless asks on 2026-12-05: U.GG's `getMinuteByMinuteTierData` (champion, queue `ranked_solo_5x5`, lane in U.GG's words
top/jungle/mid/adc/supp, rank iron to challenger or a `*_plus`) gives minutes 0 to 50 of gold, CS, XP, kills, deaths
and wards (averages over the games still going, so a column can dip late), and `getChampionDamageBreakdown` (lane as a
number) the champion's usual physical/magic/true damage; both come in one ask of about 3 KB
(`app/lib/leaguebot/sources/champion-minutes.ts`). The route `/api/leaguebot/champion-minutes?champion&lane&rank`
names nobody and holds to the coordinator's three conditions (2026-12-05), decided in `decideChampionMinutes`
(`app/lib/leaguebot/champion-minutes.ts`, checked in `Temp/check-leaguebot-20-usual.cjs` F, each case red first): the
patch is the server's own (Data Dragon's newest, read with its champion list by `readChampionBook` and kept six hours),
never one the browser sends; the champion is checked against that list, the lane against the five and the rank against
the eleven, and anything else is a 400 before any ask; a fresh ask counts against the visitor's look-ups a minute and a
site-wide ceiling of `CHAMPION_MINUTES_ASKS_PER_HOUR` (300 an hour), and a kept answer against neither. The answer is kept
in memory for the patch (`KEEP.match`), and `none` (not kept) when U.GG has no table (Ambessa, on the day). The rank is one choice for all three
tabs (`COMPARE WITH`, a list; EMERALD AND ABOVE to begin with, kept in this browser under
`debaser.leaguebot.usual-rank.v1`). The player's own rank was meant to be the start, but it lives in the window above
the tabs (`LeagueBot.tsx`, which ANDROID's phone step waits on), so it is left for a later small step.
- **TIME:** one line under the scale's headline says whose usual it is ("THE CHAMPION'S USUAL: LEE SIN, JUNGLE, EMERALD
  AND ABOVE (U.GG, RANKED SOLO)", or that it is reading, or none), with the rank list beside it; each of the four big
  numbers gains a line CHAMPION'S USUAL with the number at the scale's minute (the level from Riot's XP table). The lines
  are always drawn (a dash until the numbers come), so nothing moves.
- **REVIEW:** inside AGAINST YOUR LANE OPPONENT, under the gold chart: the same line and rank list, a small table VS USUAL
  AT 10:00 / 15:00 / 20:00 with this game's gold, CS and XP minus the usual, and the champion's usual damage split. A game
  whose lane isn't known says so instead.
- **BUILD, SPIKES BY MINUTE:** a second key, THE USUAL GOLD FOR <CHAMPION>, beside the rank list: the build is laid
  against that champion's usual gold in the lane the player plays it ("On the usual gold of Lee Sin players (jungle,
  iron), ...").
- **Mock site:** one recorded table (Lee Sin, jungle, Emerald and above; numbers only) answers every champion, lane and
  rank, scaled a little by rank so the list visibly changes it; Ambessa answers none.
- **As built, 12b (2026-12-05, board R1205-14, plan `I:\DEBASER\sessions\handovers\leaguebot-20-12b-plan.md`, the
  coordinator's word): THE DAMAGE SPLIT** is the last thing in REVIEW's FIGHTS & DAMAGE, a fold closed to begin with
  (`app/components/LeagueDamageSplit.tsx`). Pressed open, the visitor's own browser reads the game from OP.GG's site API
  (`lol-api-summoner.op.gg`, the door the browser fallback already used; nothing from SERVER's address, no route, nothing
  stored): the summoner look-up and ONE page of games whose `ended_at` is just after the game's start, two reads at most,
  kept in memory for the window's life (`lookUpDamageSplit`, `browserOpggDamageSplit`). Found by keyless probes the same
  day: OP.GG's app server has no per-game split (a closed field list); the site's rows have it for all ten players
  (`physical_damage_dealt_to_champions`, `magic_damage_dealt_player`, `total_damage_dealt_to_champions`, towers,
  objectives, taken, mitigated), true being what is left (never below 0 over 200 rows; median 6%). The game is found by
  the player's champion, a start within 5 minutes of U.GG's and a length within 30 seconds (`findSplitGame`; U.GG's
  `matchCreationTime` and OP.GG's `created_at` were not compared on a real game, so the start's slack is wide and the length
  does the narrowing); the players by champion, so no name is read. Shown: each side's headline in words and numbers
  ("MOSTLY MAGIC: 71% MAGIC, 22% PHYSICAL, 7% TRUE"), a bar in three parts with the words written in them, the numbers,
  one line against the champion's usual split (feature 12's rank), and a table of towers, objectives, taken and mitigated.
  OP.GG without the game: "OP.GG HASN'T GOT THIS GAME YET: IT UPDATES A PLAYER WHEN SOMEONE PRESSES RENEW ON THEIR OP.GG
  PAGE." in plain words. Mock site: a page built round the opened game (made-up players), a name starting `nosplit` gets
  the miss. Proof: `Temp/check-leaguebot-20-split.cjs` (7 parts, the match's refusals red first), drive step 2e.
  Unofficial source, said once: OP.GG's site API can change; then the fold says so and nothing else breaks.
- **Proof:** `Temp/check-leaguebot-20-usual.cjs` (5 parts), red first on two broken behaviours (the bottom lane's word, the
  null-table guard); drive steps 2 (REVIEW's part), 3c (TIME, rank by keyboard, the scale) and 4b (SPIKES' key, the rank
  shared).

**As built, 15 (2026-12-05): HOW THEY PLAY THE FIRST 15 is a part of LIVE's champion panel, for an enemy only** (not
for you or an ally), after THEIR BUILD. Until the game has started it says so and offers nothing; then one key,
`[ READ THEIR FIRST 15 ]`, and nothing is read before it is pressed. Four lines come back: FIRST BACK (the usual
minute of their first trip back before 15:00, TIME's own rule, and in how many games one was seen), AT 10:00 (the
middle of their gold and CS), and DEATHS and KILLS BEFORE 15:00 (how many in how many games, and the place named most
often, in words from their own side: "bottom lane, their own side", "the other team's top-side jungle"; one place
each says EACH IN A DIFFERENT PLACE). From their last 4 games on that champion, each opened whole from U.GG (the kills
carry their places), one at a time with a gap. The route, `/api/leaguebot/first-fifteen?region&name&tag&player`,
takes the player LIVE looked up and the enemy's place among the ten: the enemy is read from the live game itself
(LIVE's kept answer, read again the same way when it has lapsed), so no name sent by a browser is ever read, nobody
during the loading screen and never an ally. The answer is numbers and places, no names, kept six hours in the
server's memory and in the asking page's memory (picked again, it is there at once; nothing is written to storage).
Decision and summary: `app/lib/leaguebot/first-fifteen.ts` (pure); reading: `sources/first-fifteen.ts`; panel:
`FirstFifteenBody` in `LeagueChampion.tsx`; mock: `mockFirstFifteen` (the recorded whole game read as four players).
**Proof:** `npm run checks -- --only check-leaguebot-20-first15` (places in words, the recorded game's numbers, the
place named most often, games without places, no games, and the decision: no game, the loading screen, an ally, a
stranger asking, the visitor's limit, the ceiling, a kept answer, a failure; red first with the loading-screen rule
taken out), and step 4a3 of `scripts/drive-leaguebot-20.cjs` (keyboard: no part for you or an ally, one key for an
enemy, Enter reads the four lines, picked again they come back with nothing asked).

**As built, 16 (2026-12-01): COMPARE WITH ANOTHER PLAYER is a section of STATS, just before the notebook, closed to
begin with.** Inside: a box for the other player's Riot ID, one `[ COMPARE ]` key and one line that says where things
stand (`app/components/LeagueDuo.tsx`). Nothing is asked before the press. On the press (or Enter in the box) what
was typed is read first: nothing typed, not a Riot ID, and the player already here are each refused in words and
nobody is asked. Then ONE look-up, the same one the search box makes (`lookUpPlayer`, so inside its ceilings; the
game list is filled out from the browser only when that look-up says it is short), on the SAME server as the player
already here. Nobody found, no ranked solo games, the look-up's own refusal and anything unexpected each end in
words, never a table (`app/lib/leaguebot/compare/duo-ask.ts`). When the games come, the gaming PC session's panel
(`LeagueTwoPlayers.tsx`) is drawn under the line: one sentence first, one table at a time picked from a list (all
games, each champion both play, each lane both play), `[ SWAP ]`, and the words that it is not a ranking. The other
player's games are held while the section is on the page and kept nowhere: not in the browser's storage, not in the
list of players looked up, and gone on a reload. **Proof:** `check-leaguebot-20-mount` (the reading, the asking with
a pretend look-up, the form before a press), `check-leaguebot-render` (its place on STATS, and that it is offered
only when the window names a player and a server), `check-leaguebot-20-pair*` (the table), and step 4e of the drive
for the keys. That the window hands STATS the player and the server is seen only by the drive.

### Push 5 · IMPROVE (a new tab)
17. **HABITS.** From your last games (read on one press, with a count as it goes): when in a game you die most, where
    (in words), your usual first back, first ward, CS at 10, how often you die with over 1,000 gold unspent. Headline:
    the one habit that stands out most.
18. **GOALS.** Up to three ("under 5 deaths", "7 CS a minute"). Each new game ticks or misses them; a run of ticks is
    shown in words and a text bar. Nothing moves by itself.
19. **ONE THING FOR THE NEXT GAME.** One sentence picked from your habits and goals, and after that game, whether it
    happened.
20. **TODAY, AND PERSONAL BESTS.** Today's games in one line each with the LP change, and your own records per champion
    with a NEW BEST word when a game sets one. Your own records only: not a ladder.

**As built (2026-12-01).** A sixth tab, IMPROVE, after BUILD (`app/components/LeagueImprove.tsx` places the four
panels; the panels and their arithmetic were built by the gaming PC session under `app/lib/leaguebot/improve/` and
`app/components/LeagueHabits.tsx`, `LeagueGoals.tsx`, `LeagueOneThing.tsx`, `LeagueBests.tsx`). One sentence first:
how many games it rests on and how many of them were opened in REVIEW. Then ONE THING FOR THE NEXT GAME when the
numbers give one, then three sections that fold: GOALS (open to begin with), TODAY AND PERSONAL BESTS, HABITS.
- **17 HABITS, as built, asks nobody.** It reads the games the visitor has already opened in REVIEW, which this browser
  keeps (the last 6, push 1): no press-to-read, no new look-up, nothing new kept. Six rows: when he dies most
  (five-minute bands), where (the place words of push 1), deaths with over 1,000 gold unspent (about: once-a-minute
  samples), his usual first ward and first trip back (medians), CS at 10 (average); each with what it rests on. The
  newest opened game against the usual with a sign AND a word. Under five opened games with the whole game: FEW GAMES
  on every row, no sign, nothing stands out. The one that stands out is picked by a fixed rule: of the three counts
  (unspent, when, where) the largest share with at least 5 deaths and 30% of them (a tie: unspent, then when, then
  where); with none, a usual first ward later than 3:00; else "Nothing stands out". Without item prices the unspent
  row says NO ITEM PRICES YET.
- **18 GOALS, as built.** Five kinds (deaths, CS a minute, vision, kill participation, KDA), up to three at once, kept
  in this browser, each player's under their own key (`debaser.leaguebot.goals.v1:<region:name#tag>`): a second
  player looked up in the same browser sees none of the first one's goals. Only games played after a goal was set
  count. REMOVE takes two presses, and the keyboard then moves to the goal picker. A browser that refuses storage
  still draws the tab: nothing is kept, and SET THIS GOAL says so.
- **19 ONE THING, as built.** ONE sentence with the numbers it rests on, picked by a fixed rule, never by a model:
  first a goal he set himself with at least three counted games since it was set, not ticked last game and ticked in
  under half; else the habit that stands out; else nothing is drawn at all. One key, I'LL TRY THIS NEXT GAME: only then
  is it kept, in this browser, for that player (`debaser.leaguebot.onething.v1`: one place, so keeping one for a
  second player lets the first one's go; it is never shown to the wrong player). The line it answers on is on the
  page from the start, blank, so pressing the key moves nothing below it. After the next real game the same
  place says "# IT HAPPENED: ..." or "- NOT THIS GAME: ..." with that game's number; a habit needs that game opened in
  REVIEW first. A goal set while the tab is open is taken up the next time the tab is opened: nothing moves by itself.
- **20 TODAY, AND PERSONAL BESTS, as built.** "Today" is worked out once when the tab opens. No score of ours.

**Proof:** `npm run checks -- --only check-leaguebot-20-improve` (the tab), `check-leaguebot-20-self` and
`check-leaguebot-20-next` with their `-render` twins (the panels), and `scripts/drive-leaguebot-20.cjs` step 4c (the
keys, by keyboard alone, on the mock site).

## Other people's games (features 14, 15, 16; HABITS reads your own)
What is read about another player is shown to the visitor who asked and kept nowhere but that visitor's own browser
cache. Nothing about a third player is written to the database, a log or a file on SERVER. Every look-up is on a press,
inside a ceiling, and never before a game has started. Where each ceiling lives (the push that builds a feature confirms
the name in its lines and here):

| Feature | What it asks | Its ceiling |
|---|---|---|
| 14 YOU HAVE MET BEFORE | nothing new: it reads the visitor's own game list, already in the tab | none needed |
| 15 HOW THEY PLAY THE FIRST 15 | a few of one enemy's games, on a press, only while LIVE shows a game that has started | a per-hour count across the whole site, made with `createCeiling` as `TOP_PLAYER_CHAMPIONS_PER_HOUR` is (`app/lib/leaguebot/sources/top-players.ts`), in the feature's own source file; inside `LOOKUPS_PER_MINUTE` (`app/lib/leaguebot/cache.ts`). As built: `FIRST_FIFTEEN_PLAYERS_PER_HOUR` = 30 fresh enemies an hour (`app/lib/leaguebot/sources/first-fifteen.ts`, about five requests to U.GG each) |
| 12 THE CHAMPION'S USUAL | one champion-wide table (a champion, lane and rank: nobody named), read when TIME opens on a champion, when REVIEW's lane section opens, or on SPIKES' key | `LOOKUPS_PER_MINUTE` a visitor and `CHAMPION_MINUTES_ASKS_PER_HOUR` = 300 fresh asks an hour across the site (`app/lib/leaguebot/champion-minutes.ts`; kept answers count against neither): one small ask (about 3 KB), kept for the server's patch (a browser can't pick one), champion, lane and rank checked against fixed lists first; about 170 champions x 5 lanes x 11 ranks in all |
| 16 TWO PLAYERS SIDE BY SIDE | one more profile, on a press, the same ask the search box makes | `LOOKUPS_PER_MINUTE` (`app/lib/leaguebot/cache.ts`), the visitor's 60 a minute (20 until R1201-28) |
| 17 HABITS | nothing new (as built): the visitor's own games already opened in REVIEW, read back from this browser | none needed |

## The look-up limits (R1201-28, 2026-12-01)
LUKE, 2026-12-01, to the coordinator: "increase leaguebots site limit look up". The coordinator's reading (its default,
not his words): each ceiling about three times higher, and a backoff when a source says "slow down".

| Limit | Where | Was | Is | What a person sees when it is hit |
|---|---|---|---|---|
| Fresh look-ups one visitor may cause in a minute | `LOOKUPS_PER_MINUTE`, `app/lib/leaguebot/cache.ts` | 20 | 60 | "Too many look-ups in a minute. Wait a moment and try again." |
| One Riot ID's [ REFRESH ] | `REFRESH_EVERY_MS`, the same file | every 2 minutes | every minute | the answer already kept, with "Refreshed less than a minute ago: showing that answer." |
| Champions whose top players' games are read in an hour, across the whole site | `TOP_PLAYER_CHAMPIONS_PER_HOUR`, `app/lib/leaguebot/sources/top-players.ts` | 6 | 18 | OP.GG's usual build instead, with "LEAGUEBOT reads top players' games for 18 champions an hour across the whole site, and that's used up. Try again later." |
| Answers kept in the server's memory | `MAX_ENTRIES`, `cache.ts` | 400 | 800 | nothing: the oldest kept answer is simply asked for again |

Unchanged: how long each answer is kept (`KEEP`: a profile 10 minutes, a live check 60 seconds, a finished game a day,
a guide 6 hours) and how deep one look-up reads (100 games on STATS, 20 for a champion, 10 on TIME, 5 top players with 2
games each).

**Backing off (new with this card; there was none before).** When U.GG, OP.GG's app server or OP.GG's site answers
LEAGUEBOT's server "too many asks" (HTTP 429) or refuses it (403), that source is not asked again for 2 minutes; if it
refuses again once the wait is over the wait doubles (4, 8, 16) up to 30 minutes, and one good answer clears it
(`app/lib/leaguebot/backoff.ts`, used by the three readers every route goes through). A good answer to an ask that was
already in the air when the source refused another clears nothing: asks sent just before a limit trips still come back
good, and would otherwise wipe out the wait at once. Meanwhile the other source answers
with the same lines as when a source is down today ("Only your last 20 games: U.GG isn't answering LEAGUEBOT's server
right now."), and the window's own browser still fills the list from OP.GG. Kept in memory only: a restart forgets it.

**Memory, measured (2026-12-01, on the mock answers, which have the real shapes):** a player's answer (100 games of ten
players) is about 165 KB once held, a whole game for REVIEW about 60 KB, a top-players sample about 55 KB. 800 of the
largest is about 130 MB at the very most, and only if 800 different players were looked up before any was dropped.

**The risk, said once:** U.GG and OP.GG are unofficial and asked without a key, all from SERVER's one address. Three
times the asks is three times the chance one of them turns that address away for a while; the backoff is what keeps a
refusal from becoming a hammering. The way back is one constant each.

## Luke's answers for the runes cards (R1201-35 to -38; the question box through the coordinator, 2026-12-01 ~22:44Z)
Word for word, then what each means for the build:
- LUKE, 2026-12-01, IMPROVE "much more user friendly", which change: **"Keys, not typing (Recommended),One card
  first,Three numbered steps"** (all three). Means (R1201-35): one card on top saying the next thing to do; the tab's
  sections set out as three numbered steps in that order; ready-made keys wherever IMPROVE asks for typing today.
  The coordinator's ruling: where the three pull against each other, say where in the push lines, never choose
  silently.
- LUKE, 2026-12-01, what a saved item set is: **"Both"**. Means (R1201-37): the game's shape (named blocks such as
  STARTING, CORE, SITUATIONAL, free of any champion; APPLY TO a champion fills the planner's six places from the
  ticked blocks) AND plain named six-item sets for any champion.
- LUKE, 2026-12-01, where a set is applied from: **"Also from LIVE"**. Means (R1201-37): from BUILD's planner and from
  LIVE.
- LUKE, 2026-12-01, which runes get numbers first: **"Every rune that can be a number, about 45"**. Means (R1201-38),
  with the coordinator's ruling: one hand-kept table in one file, every number with the patch written on it, a check
  that FAILS when Data Dragon's patch is newer than the table's (staleness seen, not silent), NOT COUNTED where a rune
  has no number. This is the upkeep risk Luke chose: each patch may move a few of the 45.
- LUKE, 2026-12-01, a varying rune's hand control: **"Steps in its own words (Recommended)"**. Means (R1201-38): e.g.
  CONQUEROR STACKS 6 OF 12 [ - ] [ + ] [ NONE ] [ FULL ].
- LUKE, 2026-12-01, Gathering Storm in the planner: **"A game minute control (Recommended)"**. Means (R1201-38): a
  GAME MINUTE control from 0 to 60 in steps of 5 that every time-based rune follows, with a small table at minutes
  10, 20, 30 and 40 beside it. CHANGED 2026-12-02 (R1202-01, the coordinator's OK): steps of 1, not 5. The same
  control now also picks the minute YOUR USUAL fills from (Luke: "c for leaguebot"), and items change minute by
  minute, so 5-minute steps would skip what he held between them. The runes' table at 10/20/30/40 is unchanged.
- LUKE, 2026-12-02, R1202-01: "make "your usual" account for the level/ time / gold  when listing items"; to how:
  **"c for leaguebot"** (a GAME MINUTE control, YOUR USUAL matched by minute); to how GAME MINUTE and LEVEL go
  together: **"Each sets the other"**. Built in `usual-minute.ts`: YOUR USUAL fills what he held at that minute in at
  least half his games still going, in the order bought, within his usual gold by then. The control moved keeps its
  value and the other is set once from it (a median, rounded to a whole minute or level), never back, so no loop.
  Fewer than 3 games: the other control holds and a line says so; before his games are read the two are apart.
- From the measure (2026-12-01 22:20Z, one live game, shape only): in LIVE, U.GG gives every player the keystone and
  both paths: REAL; the other five runes and the three shards are ASSUMED and marked with their source. An opened
  game carries the looked-up player's three shards: REAL in REVIEW and TIME games; the 100-game list: shards unknown.
- None of these answers is an OK for a database change, a route, a host or a package.

## Rune pages (R1201-36; built: the rules, the saving and the RUNE PAGES section on BUILD)
LUKE, 2026-12-01: "under build now include a rune page, where you can set rune pages that are saveable and nameable
like in the game". The brief: `I:\DEBASER\sessions\briefs\leaguebot-runes-brief.md`; the scout and the six questions
that wait on him: `I:\DEBASER\sessions\handovers\leaguebot-runes-scout.md`. Nothing below depends on an answer.

- **The paths are Riot's own.** `static-data.ts` now keeps Data Dragon's `runesReforged.json` in its shape
  (`StaticData.runePaths`: a path, its keystones, three rows below them), beside the id-to-name map it always kept. A
  path that is not whole (a row missing or empty) is not offered. No new host: that file was already read.
- **The rules are the game's** (`app/lib/leaguebot/runes/rune-page.ts`, pure): one keystone and one rune from each of
  the three rows of a first path; two runes from two different rows of a second, different path; three stat shards,
  one a row. Choosing a rune puts it in the one place the game has for it; in the second path a rune in a used row
  takes that row's place and a third choice takes the earlier one's place. A page that breaks a rule cannot be saved,
  and every reason is a sentence (`pageProblems`), in the order the page is filled.
- **The stat shards are ten hand-kept lines** (the coordinator's ruling, 2026-12-01: no new host): the patch they were
  last set out in (`SHARDS_PATCH`, 14.10) and nine places. Names only; what a shard gives in numbers is R1201-38's.
  **Not checked against today's game in this session** (no source that is read today lists them): if Riot has moved a
  shard since, those ten lines are the whole change.
- **Saved in this browser only** (`runes/rune-store.ts`, key `debaser.leaguebot.runepages.v1`; the mock site has its
  own key): up to 20 pages, each with a place of its own, so a page can be renamed, copied (`NAME (2)`) and removed.
  What comes back from storage is a whole page or nothing; a page kept from an older patch is read by the same
  rules, so a rune Riot has since moved or removed is said in words, never drawn as a number.
- **On the page** (`app/components/LeagueRunePages.tsx`): RUNE PAGES is the last section of BUILD, folded like the
  rest. Saved pages first (OPEN, COPY, REMOVE; REMOVE asks once more, anything else keeps the page), then NEW PAGE and
  the page being made: its name, the first path and its four rows, the second path and its three rows, the three shard
  rows (words only), then what is left before it can be saved, in sentences, and SAVE. Every rune is a key with Riot's
  own picture beside its name (decorative; the name is the meaning); what a press did is said in a two-line status
  box a screen reader hears. Until Riot's rune list has loaded, the section says so and offers no key.
- **Proof:** `Temp/check-leaguebot-20-runes.cjs` (28 parts, incl. the section on screen),
  `Temp/check-leaguebot-20-build.cjs` (BUILD's five sections in order), red first on 19 broken behaviours; drive step
  4f makes, refuses, completes, saves, reloads, copies and removes a page by keyboard alone.
- **Defaults taken (mine):** 20 pages; no two pages of one name (the list stays unambiguous for a keyboard and a
  screen reader; the game itself allows it); choosing a first path that is the second one empties the second path;
  RUNE PAGES sits last on BUILD, below what the planner already showed.
- **Left:** nothing for R1201-36.

## Item sets (R1201-37; built)
LUKE, 2026-12-01: "allow the same for saving item sets and applying them to characters". His answers: "Both" (the
game's shape and plain six-item sets) and "Also from LIVE".
- **Two shapes, one shelf** (`app/lib/leaguebot/items/item-sets.ts`, pure). A SET OF BLOCKS is the game's own shape:
  it starts with STARTING, CORE and SITUATIONAL, free of any champion; blocks can be renamed, added (six at most) and
  removed (one always stays); a block holds ten items, each once, only from the Summoner's Rift shop. A SIX-ITEM SET
  is the planner's items as they stand, with a name. Every refusal and everything that stops a save is a sentence.
- **Applying** keeps the planner's champion and level and makes its items as many of the set's as the build's rules
  take, in order: from the ticked blocks only, six places, one pair of boots, nothing twice, nothing the patch no
  longer sells. What did not fit is said in numbers ("3 more did not fit").
- **Where:** ITEM SETS is the last section of BUILD (`LeagueItemSets.tsx`): the shelf with APPLY TO <the planner's
  champion>, EDIT, COPY, REMOVE (two presses) and a tick box for each block; NEW SET OF BLOCKS; NEW SIX-ITEM SET FROM
  THE PLANNER; the set being made, with a finder that puts items in the block chosen by ADD ITEMS HERE, or the
  planner's items at one press. On LIVE, ITEM SETS (`LeagueLiveSets.tsx`, shown when you are in the game) lists the
  same sets with APPLY TO <your champion in the game>, which writes the planner's build, and a key to open it.
- **Kept in this browser only** (key `debaser.leaguebot.itemsets.v1`; the mock site its own): up to 20 sets, each with
  its own place; a tick is kept, so LIVE applies the blocks last ticked on BUILD. What comes back from storage is a
  whole set or nothing.
- **Proof:** `Temp/check-leaguebot-20-sets.cjs` (12 parts), red first on 16 broken behaviours; drive step 4g makes,
  refuses, saves and applies a set on BUILD and applies it from LIVE, by keyboard alone.
- **Defaults taken (mine):** 20 sets; six blocks of ten items; no two sets or two blocks of one name; a new block is
  `BLOCK n`; ITEM SETS sits last on BUILD and below MET BEFORE on LIVE; applying from LIVE does not leave LIVE until
  the key to open the planner is pressed.

## IMPROVE made friendlier (R1201-35; built)
LUKE, 2026-12-01: "make the improve ui much more user friendly with more ability to interact clearly". His answer, all
three ticked: "Keys, not typing (Recommended),One card first,Three numbered steps".
- **Keys, not typing.** GOALS: a key for each kind of goal (the one chosen is pressed) and `[ - ]` HOW MANY `[ + ]`,
  one step a press, saying "N IS THE MOST." at an end instead of going past it. PERSONAL BESTS: a key for each champion
  played, in place of the drop-down. Nothing on IMPROVE is a field or a list now.
- **One card first.** Under the tab's sentence, ONE THING FOR THE NEXT GAME when it has a sentence, and directly under
  it, always, the card naming the next step ("Start with step 1: pick one goal for your next games.") with
  `[ GO TO STEP n ]`, which opens that step and puts the keyboard on it. It moves on as the steps are done (a goal set
  and games opened in REVIEW: "Step 3: see how today went, against your own records.").
- **Three numbered steps.** The sections are in the order they are used: STEP 1 · GOALS (open to begin with), STEP 2 ·
  HABITS (play, then open the game in REVIEW), STEP 3 · TODAY AND PERSONAL BESTS. TODAY used to come before HABITS.
- **Where the three meet:** "One card first" and ONE THING both wanted the place on top. First built with the step card
  only when ONE THING had nothing, so it was never seen on the mock site. The coordinator's ruling (2026-12-01, Luke
  judges by looking and ticked both): ONE THING keeps the top place, the step card is always seen directly under it,
  and the three steps follow. So with ONE THING there are two cards on top, ONE THING first.
- **Proof:** `Temp/check-leaguebot-20-improve.cjs` (15 parts) and `Temp/check-leaguebot-20-self-render.cjs` (7),
  red first on 10 broken behaviours; drive step 4c sees the step card under ONE THING and presses its key, sets a goal
  with keys (`[ + ]` one step), sees the card move on to step 3, opens the steps in order and shows another
  champion's records by its key, by keyboard alone.

## Runes in the stats (R1201-38; parts A, BUILD, B, TIME, and C, LIVE, built)
LUKE, 2026-12-01: "find a way to in another step, have assumed runes for enemy combatants in live games, and to be able
to consider runes in the timeline, own runes and the runes of other players champ timelines, find a way to get real
rune selection data, and properly incorporate runes into the stats in the timeline and in the build planner, with it
clearly marked and switchable, and with runes that vary in what they give, hand controls for stats etc, for gathering
storm for example a timeline is needed in the build planner." His three answers for it are quoted above. REUSE CARD:
`docs/catalogue/cards/R1201-38.md` (no new package, host or route; the stat sum, the rune page store and the keys are
reused).

**What Luke will see**
- **BUILD PLANNER:** under the stat panel, RUNES IN THE STATS: a key for each saved rune page (the one counted is
  pressed; NO PAGE to begin with) and `[ RUNES COUNTED: ON ]` / `[ RUNES COUNTED: OFF ]`. With runes counted, the
  stat panel gets a FROM RUNES column: each amount with the rune's name in words beside it ("+18 AD · CONQUEROR"), and
  the total includes it; OFF hides the column and the totals go back to level and items only. Never mixed in unmarked.
- **Runes that vary, in their own words** (his "Steps in its own words"): a line per such rune on the page counted,
  for example `CONQUEROR STACKS 6 OF 12 [ - ] [ + ] [ NONE ] [ FULL ]`. Each starts at NONE, so a number is never
  shown that the visitor did not ask for. Level-based amounts (the shards, for one) follow the planner's level.
- **Game minute** (his "A game minute control"): the planner's GAME MINUTE slider (built by R1202-01, under LEVEL), 0
  to 60 in steps of 1 (was 5; see Luke's answers above), starting at 20;
  every time-based rune (Gathering Storm and its like) follows it, with a small table beside it of what each gives at
  minutes 10, 20, 30 and 40.
- **NOT COUNTED:** a rune with no line in the table says NOT COUNTED in words where its amount would be. A rune that
  deals damage or heals rather than giving a stat is listed under the panel with its number for the planner's level
  (for example, damage at level 11), not added to a stat.
- **TIME (the champion timelines):** your own runes from the opened games are REAL (all nine, shards included).
  Corrected 2026-12-04 while building part B: an earlier line here said the other players' pages in an opened game are
  REAL as well. They are not: U.GG's record of a game holds the whole page only for the player looked up; the other nine
  carry their keystone and second path alone, so no page is made for them on TIME. Time-based runes follow the
  timeline's minute; stack runes use the same steps keys, starting at NONE. The same ON/OFF key.
- **LIVE:** every player's keystone and both paths are REAL (the live answer carries them: the U.GG measure); their
  other runes and the shards are ASSUMED, each marked with where the guess comes from. The guess is the champion's
  most-picked page, asked on a press (the coordinator's ruling, 2026-12-01, on four conditions): (a) only from a host
  already in use (OP.GG or U.GG; a new host goes back to the coordinator); (b) inside the existing look-up budget, one
  ask per enemy on a press, kept per champion + lane + patch so a second press asks nothing; (c) everything from it is
  marked ASSUMED, as today; (d) when the ask fails or is refused, the hand-kept common choice for that keystone and
  path in the table file is used instead, so both are built.

**How it is built**
- `app/lib/leaguebot/runes/rune-numbers.ts`: ONE hand-kept table, about 45 runes (Luke's "Every rune that can be a
  number, about 45"), each line: the rune's id, what it gives (flat, by level, by step or by game minute), its steps
  where it has them, and the patch the number was read on. The shards' amounts join the ten shard lines that are kept
  already (`SHARDS_PATCH`).
- `app/lib/leaguebot/runes/rune-stats.ts` (pure): a rune page + the steps + the game minute + the level -> marked
  rows (amount, stat, which rune), plus the NOT COUNTED and damage lines. `champion-stats.ts` gains the FROM RUNES
  layer beside its sum; `PANEL_NOTE` changes only where runes are counted.
- The steps and the game minute are kept in this browser with the planner's draft; the ON/OFF key per tab likewise.
- A check FAILS when Data Dragon's patch is newer than the table's (the coordinator's ruling): staleness is seen, not
  silent. Its message names the patch to read the numbers again on.
- Proof: a check of the table and the layer (every rune on Data Dragon's list either has a line or is NOT COUNTED;
  the steps never pass their ends; the minute table at 10/20/30/40; OFF gives exactly the stats without runes), red
  first; a drive step on BUILD by keyboard alone (count a page, raise a stack, move the minute, switch OFF); TIME and
  LIVE marked REAL / ASSUMED in their checks.

**Defaults taken (mine, each a small switch)** GAME MINUTE starts at 20; stack runes start at NONE; RUNES COUNTED is
ON once a page is picked; damage and healing runes are listed, not summed.

**Settled by the coordinator (2026-12-01, not Luke):** the per-champion "most picked page" ask for LIVE's guesses, on
the four conditions above, with the hand-kept common choice as its fallback.

**Built, part A (BUILD), 2026-12-02**
- The table (`runes/rune-numbers.ts`, `RUNE_NUMBERS_PATCH` 16.23.1) has a line for all 62 runes on Data Dragon's list,
  read from Riot's own rune text for that patch: 47 give a number (flat, by level, by step, by a level reached or by
  game minute), the rest are listed (damage, healing, gold) or NOT COUNTED with the reason ("Riot's text gives no
  number this patch" for two). A rune on a saved page that the table lacks says "not in the table yet"; one Riot has
  removed says "no longer in the game this patch".
- The shards' numbers (`SHARD_NUMBERS`): Data Dragon does not list shards, and Community Dragon stays unread as data.
  Part A shipped them as set out in 14.10; on 2026-12-04 (the coordinator's ruling, taking the recommended default)
  they were brought to the table's patch by reading Riot's official patch notes 14.11 to 26.23 by hand. The only
  Summoner's Rift shard changes: 25.22, Movement Speed 2% to 2.5% and Tenacity and Slow Resist 10% to 15% (Arena's
  stat anvils, skin shards and the shard transfer service are other things). The page now says "SHARD NUMBERS FROM
  RIOT'S PATCH NOTES UP TO THE SAME PATCH", `SHARD_NUMBERS_PATCH` is the table's patch, so the staleness script
  covers the shards too: when it fails, read that patch's notes for the shards as well.
- What it looks like is as written above, with one change: the amounts are not a column in the panel but a marked list
  right under it ("+22.3 AD · CONQUEROR"), and each stat the runes moved carries `*` in the panel. Adaptive Force goes
  to AP (1 each) or AD (0.6 each) by the items, a tie going to the champion's lean. Percent health, armour and magic
  resist are of the whole, runes and items included.
- Kept in the planner's draft: the page counted, ON/OFF and every step (`build.ts`: `runePage`, `runesOn`,
  `runeSteps`). Picking a page sets ON; the varying runes start at NONE; time-based runes follow GAME MINUTE.
- Proof: `Temp/check-leaguebot-20-rune-stats.cjs` (7 sections; red first on five breaks: OFF still counting, a step
  past its end, Gathering Storm a step early, the panel dropping the rune AD, the 3% of the base only); drive step 4h
  on BUILD by keyboard alone; `Temp/leaguebot-20-rune-patch-live.cjs`, its own script and never in the suite (it asks
  Data Dragon), FAILS when Data Dragon's patch is past the table's or a rune has no line (proven with an older copy).

**Built, part B (TIME), 2026-12-04**
- Under TIME's stat panel, RUNES IN THE STATS: YOUR OWN PAGES FROM THESE GAMES (REAL): `[ NO PAGE ]` and one key per
  page really taken in the games read, the most taken first with how often (`[ ELECTROCUTE · 7 OF 10 ]`), two pages on
  one keystone told apart by a number ("ELECTROCUTE 2"). No page is counted until one is pressed; picking one sets
  `[ RUNES COUNTED: ON ]`. The amounts are the same marked list as BUILD's (one shared piece, `LeagueRuneLayer.tsx`),
  titled with where the page comes from ("REAL: TAKEN IN 3 OF THESE 10 GAMES"); the panel marks `*` on the rows the
  runes moved and its note says so. Time-based runes follow the timeline's minute (the slider), stack runes start at
  NONE. Kept in TIME's own memory in this browser: the page, ON/OFF, the steps.
- Where the pages come from: each game's own record (U.GG's `runes`, `primaryStyle`, `subStyle`), plus `statShards`,
  one field added to the light ask TIME already makes (no new ask, host or route). A game read before the shards were
  asked for has none: its page says its shards are not known and counts none.
- Files: `runes/game-pages.ts` (pure: a game's page, the pages of a sample), `LeagueRuneLayer.tsx` (BUILD's list moved
  here so TIME uses the same), `LeagueTime.tsx`, `review-types.ts` + `sources/review.ts` (`shards`), the mock's ten games
  now hold two pages (7 and 3) so TIME can be driven locally.
- Proof: `Temp/check-leaguebot-20-time-runes.cjs` (4 sections; red first: the first path's three read wrongly) and the
  whole-game check's new block (red first: the shards dropped by the mapper); drive step 3b on TIME by keyboard alone
  (pick a page by Enter, Gathering Storm at 5, 10 and 20 minutes, Manaflow Band FULL, OFF gives exactly the panel before
  any page, and the memory kept).

**Built, part C (LIVE), 2026-12-04**
- In LIVE's champion panel (pick any of the ten), THEIR RUNES (YOUR RUNES for your own): a REAL line (the keystone
  with its picture, both paths in words: "PRECISION FIRST, INSPIRATION SECOND"), then the rest ASSUMED, each line
  saying where from: "OP.GG'S MOST-PLAYED PAGE FOR LEE SIN (JUNGLE) AGAINST AMBESSA" or "THE USUAL CHOICE WITH ARCANE
  COMET, KEPT BY HAND (PATCH 16.23)". Shards keep their words (no Riot picture). A place nothing fits is counted as
  NOT KNOWN in words; a player whose paths the game did not give gets nothing guessed.
- The four conditions: (a) OP.GG only, through the matchup guide the panel already asked for when a champion is picked
  (`/api/leaguebot/matchup`, no new route, host or ask); (b) the pick is the press, one guide per pick, kept on the
  server (six hours, per lane and both champions: finer than champion + lane + patch, so a second pick asks nothing);
  (c) everything not from the game is marked ASSUMED in words; (d) no guide, or one that does not fit: the usual
  choice kept by hand (`KEPT_MINORS` for each of the 17 keystones, `KEPT_SECOND` for the 5 paths, `KEPT_SHARDS`).
- Fitting: OP.GG's first-path runes and shards only when its keystone is the real one; its second-path runes only when
  its second path is the real one; every guessed rune checked against Riot's rows for the patch, never shown in a row
  it is not in.
- Files: `runes/live-pages.ts` (pure), `LeagueLiveRunes.tsx`, `LeagueChampion.tsx` (the part, and a "guide done" flag so
  a failed guide falls back instead of waiting), the mock live game's keystones (`fixtures/live-game.json`).
- Proof: `Temp/check-leaguebot-20-live-runes.cjs` (9 sections; red first: OP.GG's first-path runes taken on another
  keystone); `Temp/leaguebot-20-rune-patch-live.cjs` now also fails when a kept choice is not in Riot's row or a
  keystone has none (it caught two wrong Inspiration rows on 16.23.1, corrected); drive step 4a2 by keyboard (the
  enemy jungler from OP.GG, the enemy mid laner kept by hand, the pictures drawn).

## Defaults taken (the building session's, 2026-12-01; not Luke's words; each is a small change to switch)
- **Two new tabs, BUILD and IMPROVE** (six in all), rather than everything folded into STATS: one headline per tab is
  calmer than twelve sections on one.
- **Lanes stay words.** Riot has lane icons, but a lane is not a stat. One line in `stat-icons.ts` to change.
- **Places in words, no map picture.** Riot's map is artwork outside today's exception (For Luke 3).
- **Remembered in this browser only** (notes, builds, goals), with copy-as-text to carry them to another device (For
  Luke 4).
- **No score, grade or tag of ours or theirs** shown anywhere, as in the first SPEC.
- **HABITS speaks from the games already opened in REVIEW** (the last 6 this browser keeps), not from a fresh read of
  the last games: it asks nobody. It says FEW GAMES under five. "Unspent" is 1,000 gold or more in the pocket at a
  death (`UNSPENT_GOLD`, `app/lib/leaguebot/improve/habits.ts`).
- **ONE THING is kept only on a press**, one at a time in this browser; nothing is kept by looking.
- **The second player of COMPARE is looked up on the same server as the first** (16): one box, no second server
  list. A player on another server is not found, and the line says which server was asked.
- **REVIEW asks U.GG in full; TIME keeps its light ask.**
- **Feature 19's sentence is picked by a fixed rule, not a model**: the same games always give the same advice.

## For Luke (carried by the coordinator; none blocks the work; the default is in force until he says otherwise)
1. **A Riot API key for LEAGUEBOT?** It would add the true stat panel each minute, exact buy, sell and undo, and about
   120 more numbers a game. Only he can create it. Default: **not now**.
2. **A small helper program on the gaming PC that reads his own live game?** A web page cannot read the game's local
   feed. Default: **not now**; LIVE stays as it is.
3. **Riot's map picture for deaths and wards?** Default: **words only**.
4. **Notes, builds and goals on every device?** That needs a new private table (his typed OK and a migration). Default:
   **this browser only**, with copy-as-text.

## Files
`app/lib/leaguebot/**`, `app/components/League*.tsx`, `app/leaguebot/**`, `app/api/leaguebot/**`, this SPEC,
`Temp/check-leaguebot-20-*.cjs`, `scripts/drive-leaguebot-20.cjs`, `docs/catalogue/cards/R1201-20.md`, one line in
`.claude/rules/art.md`.
