# deckstrings, vendored (CARDBOT, SPEC-cardbot.md)

- What: Hearthstone deck codes ("deckstrings") in and out, sideboards included.
- From: `deckstrings` 3.1.2 (npm, published 2024-04-02), source at HearthSim/npm-deckstrings tag `v3.1.2`
  (`src/index.ts`, `src/buffer.ts`, `src/base64.ts`, `src/constants.ts`, and the package's `types.d.ts`), read in full
  on 2026-12-06 by the CARDBOT builder. Licence: ISC, Copyright (c) 2017-2018, Benedict Etzel (`LICENSE`, copied from the
  npm tarball unchanged).
- Why vendored and not installed: the package is dormant since 2024-04-02 and is four small files; a copy can't vanish or
  change under us (SPEC-cardbot.md, "Sources").
- What changed from upstream (behaviour kept byte for byte; `Temp/check-cardbot-deck.cjs` runs upstream's own test codes):
  - The `varint` package (bundled into upstream's build) is replaced by two small unsigned-LEB128 functions in `buffer.ts`.
  - base64 uses the platform's `atob`/`btoa` (browsers and Node 16+), not Node's `Buffer`.
  - Reading past the end of a code throws instead of reading `undefined` (a pasted code cut short gets a plain error).
    The one byte a code may lack, the sideboard flag of a code made before sideboards, is read only when present
    (`hasMore()`), so those codes still decode as upstream's do.
  - Upstream's typo `verifyDbfId(card), "card";` became `verifyDbfId(card, 'card')` (same check, the right word in its error).
  - House formatting (two spaces, single quotes); the `FormatType` type is `FormatTypeNumber` here.
