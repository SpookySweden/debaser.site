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
- Its answer file `186852_hearthstone_access_eoe.answer.json` is read by `Temp/check-cardbot-match.cjs` (check A5).

## The match reader's logs (push 3)

Twelve more logs from the same repository, kept gzipped (the coordinator's word, 2026-12-06: "committed as .log.gz.
The checks unzip them with Node's own zlib"). Together 6,854,618 bytes unzipped, **429,583 bytes** in the repo.

- **Source:** HearthSim `hsreplay-test-data`, pinned to commit `a8cb1ba24f0d275d653a7d987d2d9818fdc07302` (branch
  `master`), read 2026-12-06 from `https://raw.githubusercontent.com/HearthSim/hsreplay-test-data/<commit>/<path>`. Each
  download's size matched the GitHub API's figure before it was gzipped (gzip level 9; each unzipped again and compared).
- **Licence:** CC0-1.0, each of them (the repository's licence: public domain dedication, no notice required; named
  here anyway). Card names in them are Blizzard's (above). Player names in them are as published in that public test
  data; Luke's own logs never come into the repo.
- **SHA-256:** of the unzipped file, as published (line ends untouched).
- **Used by:** `Temp/check-cardbot-match.cjs` (check A5), each through its `<name>.answer.json` here. Every entry in an
  answer file names its source: hand-checked (by whom, when, the log's own line numbers, what those lines say) or one of
  hslog's own tests (`tests/test_logs.py` in `HearthSim/python-hslog`, MIT, read on GitHub and never copied; file and
  line named).
- The old `data/` logs hold only the `PowerTaskList` copy of each line and no `DebugPrintGame` lines, so their answers
  leave out mode, format and result. None of the twelve shows the opponent discarding, burning, milling, pulling into
  play, taking your card, copying it, or a joust: those kinds are proved by hand-made lines inside the check (marked as
  such there) until a real log shows them.

| File | GitHub path | Bytes | Gzipped | Lines | SHA-256 (unzipped) |
| --- | --- | ---: | ---: | ---: | --- |
| `176014_opponent_sideboard.power.log.gz` | `hslog-tests/176014_opponent_sideboard.power.log` | 1,266,367 | 66,780 | 9,324 | `15203dac9f3e1699a870b617940a22c0a6becbcb9d5a374a9d83a1517b9aebb3` |
| `23576_debugprintgame.power.log.gz` | `hslog-tests/23576_debugprintgame.power.log` | 770,958 | 47,103 | 7,423 | `db2f9c5cb12e04261b24e7cc5efdb9beb70d0d3cf49ee19c04274c16d42d403b` |
| `25770_inferrable_player.power.log.gz` | `hslog-tests/25770_inferrable_player.power.log` | 191,655 | 10,100 | 1,881 | `62602584b2d336bee3f5d2f4504884636021d8cb47558b10417b84cb68f98faa` |
| `54613_shuffle_deck.power.log.gz` | `hslog-tests/54613_shuffle_deck.power.log` | 1,254,220 | 69,101 | 9,167 | `459d52fb8fc8fdda81dd218c416c1cc87918d6a2ac086825004d6b2452bd2210` |
| `chromaggus-12574.log.gz` | `data/chromaggus-12574.log` | 146,318 | 8,781 | 1,420 | `cd7672a6c3e92eae43e0a2404d533e26b33a258953a54fa3c1ac55c06ccdcc1a` |
| `created_by.log.gz` | `data/created_by.log` | 388,480 | 28,323 | 3,216 | `be782fc9ad628e294e838e65a675239a3fb06623fa36c228efe07c0b8950b944` |
| `double_secret.log.gz` | `data/double_secret.log` | 179,562 | 13,823 | 1,589 | `3e3e76656ce78277c5799e07b45fc2757dc11af74603caf8bac60db8c6bb47fa` |
| `effigy.log.gz` | `data/effigy.log` | 336,891 | 26,011 | 2,840 | `32442d081e8a4ef062dcf0bfb36689505fc08123f0cfdcd9142a819a8e99e482` |
| `friendly_player_id_is_1.power.log.gz` | `hslog-tests/friendly_player_id_is_1.power.log` | 656,800 | 31,057 | 6,597 | `dd83bd20cda512f42a4446f019f767541d872d992939257b3a2d042fd48085e8` |
| `mirror_entity.log.gz` | `data/mirror_entity.log` | 655,648 | 48,665 | 5,408 | `55394a2889aa461c696b70c9c699993b578628b96d43991695b70ba559a1a9ae` |
| `mulligans-10357.log.gz` | `data/mulligans-10357.log` | 247,817 | 22,489 | 2,793 | `c7d049b6a44a5392a3b7211fc2627c94ac05132f0c03212bc5607fc504e4d098` |
| `secrets.log.gz` | `data/secrets.log` | 759,902 | 57,350 | 6,263 | `cef318b820885b2bf441ccbab0e6218221aebbd3208e63c96b513ef8075acde9` |

## counts-sample.json

A made-up table of counted games in the shape `scripts/cardbot-counts.mjs` writes (`counts/table.ts`), for the mock site
and the checks: one Hunter and two Priest decks that do not exist, with numbers nobody played. No real count is in the repo.
