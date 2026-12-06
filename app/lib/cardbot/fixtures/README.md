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
