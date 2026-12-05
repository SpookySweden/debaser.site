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

## Pushes still to come
- 6b: TIME, BUILD.
- 6c: LIVE and its champion panel.
