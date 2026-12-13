STATE: done

# API-GL6-WORDS: the universe's width in words

Branch `claude/api1213-widthwords` (cut from claude/cyclical-omega fc7778d7). New files only:
`app/lib/backdrops/cyclical/width-words.ts`, `Temp/check-cyclical-width-words.cjs`, `Temp/cyclical/mutate-width-words.cjs`, this report.

## The API and where to wire it
```ts
import { widthLine, widthWord, widthLy, UNIVERSE_LY as POINT_B_LY } from './width-words';
widthLine(f)  // 'WIDTH 61 BILLION LIGHT-YEARS · SPREADING OUT'
widthWord(f)  // 'THE SPREAD' | 'SPREADING OUT' | 'AT ITS WIDEST' | 'DRAWING IN' | 'POINT B' | 'THE SHRINK'
widthLy(f)    // 31e9 * widthAt(f), light-years
```
Proposed call site: in readout.ts, where the status/age line is built, add `width: widthLine(f)` to `ReadoutLines` and show it
as one more line (or append to `age`), with `f` the main pane's share of the cycle. I did not touch readout.ts (shared file).

Words: THE SPREAD f < 0.08 (SPREAD_TO) · SPREADING OUT 0.08 to < 0.58 · AT ITS WIDEST 0.58 to 0.62 (both ends in) ·
DRAWING IN > 0.62 to < 0.85 (STILL_FROM) · POINT B 0.85 to < 0.92 (RESCALE_FROM) · THE SHRINK 0.92 to 1.
Numbers: whole billions from 10 up, one decimal under (the spread starts at 1.9 billion, 31/16).

## Check output (word for word)
`node Temp/check-cyclical-width-words.cjs` (run through heavy-step, light lane, inside the mutate script):
```
unplanted: green. ok: claims 61/79/93/31 billion, words change at 0, 0.08, 0.58, 0.6205, 0.85, 0.92, no NaN over 2001 points, monotone, widest at 0.6
```
(0.6205 is the first sweep point past 0.62; the exact edge, 0.62 + 1e-9, is also asserted.)

## Plants (all 15 red; unplanted green) , `node Temp/cyclical/mutate-width-words.cjs`
1 widest at 0.5 (window moved) red · 2 LY from the comoving value (width ignored) red · 3 LY width capped at 2 red · 4 words switch at wrong f (0.1) red ·
5 POINT B begins 0.9 red · 6 NaN at f 0 red · 7 NaN at f 1 red · 8 NaN input passed through red (first run STAYED GREEN: widthAt(NaN) is 1, so
no NaN shows, but the word fell through to THE SHRINK; I pinned "not a number reads as the start of the cycle" in the check, then red) ·
9 AT ITS WIDEST open at 0.62 red · 10 window +-0.03 red · 11 THE SHRINK never reached red · 12 millions not billions red · 13 line drops the word red ·
14 POINT B size 93e9 (the box number) red · 15 reads a clock red.
No mutant dropped as equivalent.

## Typecheck and lint
UPDATE: tsc DID run afterwards, on the gaming PC, with the new files sent over: `npx tsc --noEmit -p .` exit 0 (55 s). eslint on width-words.ts: no result seen, not proved.

Earlier note: `npx tsc --noEmit -p .` and eslint were asked through heavy-step but were still queued when this run ended (the
turn was held by other lanes). The end-of-turn hook's own typecheck failed only because this worktree has no node_modules
(`Cannot find module ...node_modules\typescript\bin\tsc`; the brief forbids npm install here): an environment fault, not a
code error. The file's types are plain (numbers, strings, a string-literal union; imports `RESCALE_FROM, SPREAD_TO, STILL_FROM`
from cycle.ts and `WIDTH, widthAt` from cosmology.ts, all exported there), and the check transpiled it. Whoever wires it in
should run tsc once.

## Choices beyond the head, and where code and document differ
- Wording of the line: `WIDTH 61 BILLION LIGHT-YEARS · SPREADING OUT` (matches the readout's `AGE 9.0 BILLION YEARS` style). Easy to change in `widthLine`.
- `UNIVERSE_LY` in my file is 31e9 (the width AT POINT B). `sim.ts` already exports a different `UNIVERSE_LY = 93e9` (the box = the widest). The code
  keeps both; mine is local to width-words.ts. Do not import both under one name. Question for CYCLICAL: should sim.ts's be renamed later? (not done).
- A share that is not a finite number reads as f 0 (THE SPREAD); out of range is clamped to 0..1. `widthAt(NaN)` itself returns 1.
- At f 0 and f 1 the width is 31/16 = 1.9 billion (widthAt's scaleAt zoom), so the readout shows the zoom's tiny size there, not 31.
  That is how widthAt reads today; the document's picture of the zoom is the code's.
- AT ITS WIDEST includes both ends (0.58 and 0.62) as "within +-0.02".

## Not proved
- Not wired in or looked at on screen; no browser, no site. Typecheck/lint status below.
