# SPEC: LEAGUEBOT RESTYLE (as built)
Card R1205-15. The restyle pushes 6a, 6b and 6c of `SPEC-leaguebot-builds.md` ("The Deadlock-inspired restyle of all
LEAGUEBOT", rules 1-13, and "The pushes, in order", item 6). That SPEC holds Luke's words and the rules; this one is the
as-built record of the restyle lane (LEAGUEBOT-RESTYLE), so the builds SPEC stays the data lane's.

The data never changes in these pushes: only how each tab's numbers, stat lines and item rows look.

## Shared pieces (from BUILDS push 1, plus these)
- `app/lib/leaguebot/display/champion-family.ts`: a champion's main family for rule 11's one accent. MAGIC when Riot's own
  rating leans to magic over attack (`leansAp` in static-data.ts), ATTACK otherwise. On screen it is worded as Riot's
  rating, `LEANS TO MAGIC` / `LEANS TO ATTACK`, so a tank is never called an attack champion. DEFENCE and UTILITY
  (tanks, enchanters) would need Riot's champion tags, which static-data.ts does not keep yet (a line to the data lane
  if Luke wants them).
- `app/components/LeagueNumber.tsx`: rule 4's compact number with the full one on pointing (`17.1K`, title
  `17,072 damage`) and said in full to a screen reader, tabular. A phone or keyboard reader sees the short form only.
- `LeagueItemCard` takes an optional `when` (the game clock it was bought at) for a played game. Additive: FIND A BUILD's
  card is unchanged.

## As built, push 6a (STATS, REVIEW, IMPROVE; 2026-12-05)
- **The big numbers** (`Figures` in LeagueChunks.tsx, shared by STATS, REVIEW, TIME and LIVE): the change sits in the
  value's own line, sign, arrow and word (`50%  -12% ▼ WORSE`, rule 6); what it is set against follows in the quiet ink.
  TIME's and LIVE's top numbers take the same look in this push because the box is shared.
- **STATS · LATELY:** the CHANGE column gives the signed difference (`+0.22 ▲ BETTER`, `-39 ▼ WORSE`, `SAME`).
- **STATS · CHAMPIONS:** each row's champion cell wears a thin left edge in its family ink (rule 11), the family said for
  screen readers (`LEANS TO MAGIC`), and one visible line under the table says what the edge means, each phrase in its
  own ink (`THE EDGE IS RIOT'S RATING: LEANS TO MAGIC, LEANS TO ATTACK`), so the edge is never colour alone.
- **REVIEW, an opened game:** the header wears the champion's family edge and the visible line
  `LEANS TO MAGIC (RIOT'S RATING)`. YOUR BUILD is in phases (rules 8, 9): `START` (icons), `FINISHED ITEMS` (item cards
  in the order finished, each with the minute, name, cost and stat lines in their family ink, edged in the item's family;
  upgraded boots count, the plain 300-gold Boots do not), `PARTS ON THE WAY` (small icons with their minute, as before),
  `SKILLS`. Before Riot's data loads, every buy shows under `BOUGHT` as before. The scoreboard's DAMAGE is compact with the
  full number on pointing.
- **REVIEW · DAMAGE SPLIT:** PHYSICAL's number in the ATTACK ink and MAGIC's in the MAGIC ink, each word beside it (rules
  1, 2). The bar stays as it was (a chart, not a panel).
- **IMPROVE:** a hairline between the personal-record rows (rule 11). The rest of IMPROVE is sentences and keys: nothing
  else to restyle.
- **Left on purpose:** ALL TEN, MINUTE BY MINUTE keeps whole numbers: it ranks ten players, and 100-gold gaps between them
  matter more than short numbers. Rule 7 (conditional numbers quieter) and rule 12 (notes lines) have no place in these
  tabs.
- **Proof:** `Temp/check-leaguebot-restyle.cjs` (seen red first: 13 of 20 failed on the old look), the mock drive
  `scripts/drive-leaguebot-restyle.cjs --serve --shots` (both looks at 1366, edges measured equal to their family ink,
  keyboard OPEN ALL, the title on the compact damage, no sideways scroll at 390, no console errors), verify,
  checks:changed, code-reviewer, ui-ux-auditor (its two points that were 6a's own are fixed: the visible legend, the
  screen-reader number), `Temp/contrast-leaguebot-restyle.cjs` (contrast in every constitution on /leaguebot, mock), and
  the pictures to the coordinator before the push.
- **Asked, not changed:** the DAMAGE SPLIT bar's fills are older colours (PHYSICAL orange, MAGIC brown) beside numbers
  in the family inks; a question for Luke (neutral fills, family fills, or as is).

## As built, push 6b (TIME, BUILD; 2026-12-05)
- **Shared:** `app/lib/leaguebot/display/panel-family.ts` puts each champion stat-panel row in its family (attack damage,
  attack speed, crit, lethality, armour pen: ATTACK; ability power, mana, magic pen: MAGIC; health, armour, magic resist:
  DEFENCE; move speed, ability haste: UTILITY). `LeagueItemCard` takes an optional quiet `note` line (additive).
- **TIME · the big numbers:** pinned at a minute, each change sits in its value's own line with its arrow
  (`+3,800 ▲ SINCE 10`). In a quarter-width box only `SINCE 10` drops below; the number and its arrow never leave the
  value's line (the first full drive caught GOLD's change wrapping whole). K / D has two changes and no arrow. The numbers stay whole: TIME sets them against the champion's
  usual, where hundreds matter.
- **TIME · ITEMS:** once Riot's data is in, the items held are item cards (cost, stat lines in their inks, a family edge)
  with `IN 4 OF 5 GAMES` and `+ NEW` in the card's quiet line. Before it loads, the old row.
- **TIME · STATS** and **BUILD · the planner's panel:** each number in its family's ink, its word beside it.
- **TIME · TIMINGS:** a hairline between rows.
- **BUILD · the planner's six places** and **FIND AN ITEM's results:** a thin edge in the item's main family. An empty
  place has a clear edge of the same width, so adding an item moves nothing. The gold sits quiet beside the name.
- **BUILD · SIDE BY SIDE:** hairlines, and A and B in the stat's ink; the change keeps its arrow and word.
- **BUILD · WORTH:** hairlines, each amount in its family's ink.
- **BUILD · SPIKES:** a hairline and the item's edge per row.
- **Left on purpose:** FIND A BUILD (LEAGUEBOT 20's) and its place on BUILD are untouched; RUNE PAGES and ITEM SETS are
  keys and names, with nothing to restyle.
- **Proof:** `Temp/check-leaguebot-restyle-6b.cjs` (seen red first: 12 failed on the old look), the mock drive's steps 5
  and 6 (inks measured against their own colours, the empty place's clear edge as wide as a full one, TIME and BUILD at
  390), verify, checks:changed, contrast.

## As built, push 6c (LIVE and its champion panel; 2026-12-05)
- **LIVE · YOUR TEAM and ENEMY TEAM:** each champion cell wears a thin left edge in its family ink (Riot's rating), the
  family said for screen readers, and one line under the two tables says what the edge means, each phrase in its own ink
  (`THE EDGE BY EACH CHAMPION IS RIOT'S RATING: LEANS TO MAGIC, LEANS TO ATTACK`). ON THIS CHAMPION names WIN beside its
  percent, the games apart (`55% WIN · 20 GAMES`, rule 10).
- **LIVE · CORE** (the matchup guide's items): once Riot's data is in, a labelled row of item cards (cost, stat lines in
  their inks, a family edge). Before it loads, the old icon row.
- **The champion panel:** its head wears the champion's family edge and the visible line `LEANS TO MAGIC (RIOT'S RATING)`.
  THEIR BUILD's ITEMS are item cards with `IN 4 OF 5 GAMES` in each card's quiet line (the share is the same number as
  before, said in words); USUAL's cards say `MOST PLAYED IN THIS LANE, FROM OP.GG`.
- **Shared:** `ItemCardRow` in LeagueItemCard.tsx (6b) is the labelled card row; `Team` in LeagueLive.tsx is exported for
  the render check only.
- **Left on purpose:** the top numbers took the shared Figures look in 6a; BANS, the match clock, runes and spells are
  icons and names with nothing to restyle; the champion panel's THIS PLAYER numbers (FORM, KDA, CS, DAMAGE, VISION) are already tabular
  and belong to no stat family.
- **Proof:** `Temp/check-leaguebot-restyle-6c.cjs` (seen red first on the old look, 4 of 11 failed, through
  `Temp/red-leaguebot-restyle-6c.cjs`, which compiles the commit's components into the check's folder without touching the
  working files), the mock drive's step 7 (all ten edges measured against their inks, the legend, the panel head, every
  card row), LIVE at 390, verify, checks:changed, contrast.

## As built, follow-up R1206-01 (Luke's two answers, 2026-12-06)
- **Luke's words:** "a for leaguebot damage split" (neutral fills, the colour only on the numbers) and "a for leaguebot
  magic / attack" (a quiet word beside each champion).
- **DAMAGE SPLIT** (`LeagueDamageSplit.tsx`): the bar's three parts are one plain neutral fill (`bg-ink/15`: a faint tint of the plain
  ink, grey in both looks; not `bg-pointed`, the site's bright highlight), told apart by a thin line between them and the word and percent written in each; PHYSICAL's and MAGIC's numbers
  under the bar keep their family inks (rule 2). The old PHYSICAL orange and MAGIC blue-brown fills are gone.
- **MAGIC / ATTACK word** (`LeagueStats.tsx` CHAMPIONS rows, `LeagueLive.tsx` both teams): after the champion's name, the
  family's word at label size in the quiet ink (`SMALL_PRINT`), `aria-hidden` because the screen reader already has
  "LEANS TO ...". Only MAGIC and ATTACK exist as families here; DEFENCE and UTILITY would need Riot's champion tags (the
  data lane's). Nothing else on any tab changed.
- **Proof:** the two render checks (`Temp/check-leaguebot-restyle.cjs`, `-6c.cjs`) gained the bar's fills and the word
  per row; seen red on the old components (5 failed), green after (3/3); the mock drive measures the bar's fills equal
  and not a family ink, and each word inside its cell, in STATS and LIVE's ten champions.
