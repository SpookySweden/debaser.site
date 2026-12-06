# CARDBOT fixtures

`cards-sample.json`: 66 Hearthstone cards. These are the cards of the three test decks in deckstrings' own tests
(the hunter deck, the Classic deck and the sideboard deck), plus the token `CS2_101t`. They are trimmed to the fields
CARDBOT keeps (`card-facts.ts`).

- **Source:** HearthstoneJSON, `https://api.hearthstonejson.com/v1/latest/enUS/cards.json`, read 2026-12-06 (ETag
  `"4ad12fb99738cf69eb8353617b337db7-2"`, Last-Modified 2026-12-01).
- **Whose:** the card names and text are Blizzard Entertainment's. ©2014 Blizzard Entertainment, Inc. All rights
  reserved. Hearthstone is a registered trademark of Blizzard Entertainment, Inc. They are here so the mock site and
  the checks work without the network (SPEC-cardbot.md). No pictures are kept here or anywhere in the repo: the art
  exception (art.md, the sixth) allows only pictures loaded straight from `art.hearthstonejson.com`.
- **Used by:** `loadCards()` in mock mode, and `Temp/check-cardbot-deck.cjs`.

`186852_hearthstone_access_eoe.power.log`: one whole ranked Wild match as Power.log writes it (3,664 lines, from
`CREATE_GAME` to `STATE value=COMPLETE`), 445,634 bytes with Windows line ends and no line end after the last line.

- **Source:** HearthSim `hsreplay-test-data`, `hslog-tests/186852_hearthstone_access_eoe.power.log`, branch `master`,
  read 2026-12-06 from `https://raw.githubusercontent.com/HearthSim/hsreplay-test-data/master/hslog-tests/186852_hearthstone_access_eoe.power.log`.
- **Licence:** CC0-1.0 (the repository's licence: public domain dedication, no notice required; named here anyway).
- **SHA-256:** `9cce94df4b9acdf10f9cd19fff9717e791b661edcf77dbfaf2c1fe1e90d1376d` of the file with CR LF line ends, as
  published. Git may store and check it out with LF; `Temp/check-cardbot-follower.cjs` counts it with CR LF before hashing.
- **Used by:** `Temp/check-cardbot-follower.cjs` (the follower, the match edges) and the LIVE drive
  (`scripts/drive-cardbot-live.cjs`), which writes it into a test folder in the browser's private file system.
- Card names in it are Blizzard's (above). It is public test data; Luke's own logs (his and opponents' BattleTags) never
  come into the repo.
