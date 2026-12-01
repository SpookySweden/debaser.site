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
| 0 ICONS | Riot's icons on the stats | building |
| 1 THE WHOLE GAME (REVIEW) | 1 ALL TEN, MINUTE BY MINUTE · 2 DEATHS, ONE BY ONE · 3 WARDS · 4 DAMAGE & FIGHTS | next |
| 2 BUILD (new tab) | 5 BUILD PLANNER · 6 SPIKES BY MINUTE · 7 TWO BUILDS SIDE BY SIDE · 8 WHAT AN ITEM IS WORTH | planned |
| 3 COMPARE | 9 LANE RACE · 10 WINS AGAINST LOSSES · 11 ANY TWO SPANS · 12 THE CHAMPION'S USUAL | planned |
| 4 OPPONENTS | 13 MATCHUP NOTEBOOK · 14 YOU HAVE MET BEFORE · 15 HOW THEY PLAY THE FIRST 15 · 16 TWO PLAYERS SIDE BY SIDE | planned |
| 5 IMPROVE (new tab) | 17 HABITS · 18 GOALS · 19 ONE THING FOR THE NEXT GAME · 20 TODAY, AND PERSONAL BESTS | planned |

### Push 1 · THE WHOLE GAME (REVIEW)
The U.GG ask is widened for REVIEW only. A finished game never changes: a second opening of the same REVIEW does not ask
U.GG again (the push's lines say what keeps it and for how long; where nothing does today, it is kept in the visitor's
own browser, never on SERVER's disk).
1. **ALL TEN, MINUTE BY MINUTE.** A folded table. Pick a minute with the slider TIME uses; all ten players line up with
   gold, level, CS and damage at that minute; sort by GOLD, XP, CS, DAMAGE or DAMAGE TAKEN. Headline: who was furthest
   ahead at that minute.
2. **DEATHS, ONE BY ONE.** Each of your deaths as a line you can open: the minute, the place in words ("river, by the
   dragon pit"), who killed you and how many helped, your gold and level against the killer's, the gold in your pocket,
   and "about n of your team near" (about: positions come once a minute). Headline in words, such as how many of the
   deaths were outnumbered.
3. **WARDS.** Your wards by kind and by phase (before 10, 10 to 20, after 20), control wards, enemy wards you cleared,
   against your lane opponent. Says plainly that the source gives no ward places.
4. **DAMAGE & FIGHTS.** Damage dealt and taken minute by minute, your share of the team's, the minutes where it jumped,
   and, when OP.GG's row for the same game is found, the split (physical, magic, true) and damage to towers and
   objectives.

The mock game is one recorded full answer with made-up names and no real identifier of the game or its players left in
it (match id, player ids, any icon id that singles someone out are replaced).

### Push 2 · BUILD (a new tab)
5. **BUILD PLANNER.** Pick a champion, a level (slider) and up to six items from a searchable list with Riot's icons.
   The stat panel (the same thirteen stats, with their icons) and the build's total gold update as you go. Start from
   your own usual build on that champion, OP.GG's usual, or a top player's. Save builds by name; copy one as text.
6. **SPIKES BY MINUTE.** Under a build: the minute each item would be finished, laid against your own gold curve from a
   game you pick, or the champion's usual curve.
7. **TWO BUILDS SIDE BY SIDE.** Two saved builds (or yours against the usual), stat by stat, in ▲ / ▼ / = words, with
   the gold difference.
8. **WHAT AN ITEM IS WORTH.** Open any item: its stats priced in gold from Riot's basic items against its real price,
   and what it builds from. Find items by a stat, cheapest first. Says it prices raw stats only, not passives.

### Push 3 · COMPARE
9. **LANE RACE.** In REVIEW: you against your lane opponent at any minute, and the moments the lead changed hands with
   what had just happened (a death, a back, a tower).
10. **WINS AGAINST LOSSES.** On STATS: your own numbers split by result. Only stats with enough games on both sides;
    the rest say FEW GAMES.
11. **ANY TWO SPANS.** On STATS: you against yourself. The last 10 against the 10 before, this patch against last, one
    champion against another, one lane against another.
12. **THE CHAMPION'S USUAL.** On TIME and REVIEW: a third column beside your numbers at a minute, what players of that
    champion, lane and rank usually have. Pick the rank. A new route, `/api/leaguebot/champion-minutes` (mock and real),
    kept per patch.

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

## Other people's games (features 14, 15, 16; HABITS reads your own)
What is read about another player is shown to the visitor who asked and kept nowhere but that visitor's own browser
cache. Nothing about a third player is written to the database, a log or a file on SERVER. Every look-up is on a press,
inside a ceiling, and never before a game has started. Where each ceiling lives (the push that builds a feature confirms
the name in its lines and here):

| Feature | What it asks | Its ceiling |
|---|---|---|
| 14 YOU HAVE MET BEFORE | nothing new: it reads the visitor's own game list, already in the tab | none needed |
| 15 HOW THEY PLAY THE FIRST 15 | a few of one enemy's games, on a press, only while LIVE shows a game that has started | a per-hour count across the whole site, made with `createCeiling` as `TOP_PLAYER_CHAMPIONS_PER_HOUR` is (`app/lib/leaguebot/sources/top-players.ts`), in the feature's own source file; inside `LOOKUPS_PER_MINUTE` (`app/lib/leaguebot/cache.ts`) |
| 16 TWO PLAYERS SIDE BY SIDE | one more profile, on a press, the same ask the search box makes | `LOOKUPS_PER_MINUTE` (`app/lib/leaguebot/cache.ts`), the visitor's 20 a minute |
| 17 HABITS | the visitor's own last games minute by minute, on a press, three at a time | a named count beside `TIME_GAMES` (`app/lib/leaguebot/client.ts`); inside `LOOKUPS_PER_MINUTE` |

## Defaults taken (the building session's, 2026-12-01; not Luke's words; each is a small change to switch)
- **Two new tabs, BUILD and IMPROVE** (six in all), rather than everything folded into STATS: one headline per tab is
  calmer than twelve sections on one.
- **Lanes stay words.** Riot has lane icons, but a lane is not a stat. One line in `stat-icons.ts` to change.
- **Places in words, no map picture.** Riot's map is artwork outside today's exception (For Luke 3).
- **Remembered in this browser only** (notes, builds, goals), with copy-as-text to carry them to another device (For
  Luke 4).
- **No score, grade or tag of ours or theirs** shown anywhere, as in the first SPEC.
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
