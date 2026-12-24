# A HAND ON A WORLD: report of the second session (2026-12-24, steps 5, 6 and 7)

**It stands, and it is off** (`HAND.on` in `terrain/hand/switch.ts`; nothing Luke sees has changed). No database, no table, no migration: memory and the browser's own store only.

**What he will see, new:** what he did to a world is there tomorrow, and in a second window, without a key touched there. `[ TAKE BACK LAST ]` and `[ TAKE BACK ALL MINE HERE ]`: the land heals as if it had never been. A white bar shows what is left to pour. From high up his lake first shows as a tint and then gathers; nothing is there and then gone. Raised rock is bare rock. The land never leaps under him.

Four stills for the coordinator, on today's ground: `2-1` from the ground, `2-2` from 1.02 radii, `2-3` from 1.05, `2-4` taken back. No film, as asked.

## 1. The hitch
Two causes. A view at rest takes a quarter of its samples a picture, and the hand made every picture whole while he poured: its land comes in only where a set of samples begins now. And a tile's arrays, replaced for the first time, threw away the drawing's compiled code. Here, 384 x 216, ms:

| | middle | worst of 360 |
|---|---|---|
| the first session's way | 14.0 | 47 |
| now, three runs | 11.2 to 13.4 | 25, 29, 30 |

At 600 x 323: middle 20 to 22, worst 38 to 40. **This is a cloud machine; the laptop has not run it.** `node Temp/hand/laptop.cjs` prints both ways; everything it needs is in this branch's `Temp/hand` and the site's code, and it fetches nothing.

## 2. Proved: `node Temp/check-omega-hand.cjs` (27 parts, a minute and a half), `--plants` (30 faults)
| Brief's claim | What came out | Fault seen red |
|---|---|---|
| 6 one land | two windows shaping one place at once, news 50, 300, 1,500 ms late, and a third that has it from the store in another order: the same number at rest and while it moves | strokes counted as they arrive |
| 7 alone | 100.00 places in 100 within a quarter of a sheet; **the middle one off by 2 of 1024, one in a hundred over 42, the worst 146** | waits left out. The brief's bound does not catch this on such gentle country, so the claim also asks for at most 4 in the middle (12 with the fault) |
| 8 the lake | closed and opened: 4,034 of 4,035 places in the first word | the kept land forgotten |
| 9 the well, taking back | a hand that never rests stops at empty; all taken back: 0 cells differ in both windows, nothing kept | no floor; one tile kept |
| the order of strokes | rain, four minutes, a dam: no water at first sight | amounts added up |
| one land at every height | a lake at 14 heights from 1.16 radii: a third of its strength at 1.07, there at every height below, in its place. Without the tint it came in whole at 1.018 | no tint |
| the land never leaps | at most 0.250 sheets a second, nothing within 16 places of him | all at once |
| fires | a cell taken back still answers a fire that began before | nothing written down |

Also: a stroke is whole numbers (86 bytes packed), nothing with a letter in it is read as one.

- **Two real windows** (`Temp/hand/two-windows.cjs`, development server, the browser's own store and threads): all seven hold. His rock stood in the other window about a second after he let go; all taken back in 8 s; both closed, the land was there on coming back.
- **Off is `main`:** `same-sky.cjs` against today's `main`, 27 scenes, 1,604 pictures, cell for cell.
- **Built with the switch on** (`switch-on.cjs`, in a copy): builds, starts, 30 pictures, no error, on the final code. That start does not open the hand; the hand itself was driven on the development server only.
- **A fresh reader** found two must-fix faults, both proved by it and mended, each with a claim and a fault now: a window whose timers come late took a few steps too many after all had come to rest, and another land grew from it after a long pause; and a first sight on a slow machine was shown half done. The mends have had no second reader.
- The browser drive found one more: the easing went by pictures and not by the clock, so on a slow machine land took minutes to heal.
- **In a fresh clone of the pushed branch:** all 27 parts and all 30 faults (one fault no longer found its line after a mend; the check said so, it finds it again and is caught); `npm run verify` passes (after `next typegen`, which a fresh machine needs first). `checks:changed`: 145 of 148. `check-floating-player` and `check-starfieldplus-descent` are red on the newest `main` in the same words. `check-starfieldplus` missed its speed limit once under load and is green alone, as `main` is. The whole suite was not run (it says FULL RUN DUE, as on any new machine).
- After that the newest `main` came in once more (no file of the hand's or the ground's): the claims, the build with the switch on and `same-sky.cjs` were run again on that.

## 3. Heights through one door, tried on grown land
In a throwaway copy of `claude/lands-together` with `GROWN.rain` on: the hand's ground is a tile baked beside it, **off by 0**; untouched it lies still under every law; a dam there gathered 37,000 places of lake, for that land has real valleys (today's: 1,500). It takes two lines in the hand's helper: `readGrownLand()`, then `landFirst.ready = landFor.country` (`ground.ts`; also `landFirst.name`, so that kept land is not mistaken).
**What is still to do there:** the helper makes the pieces itself, up to 1.2 s in one go at first, and pours nothing meanwhile; better handed over from the picture's helpers. The lines in `tiles.ts`, `globe.ts` and `bake-thread.ts` conflict with that branch and have to be laid in by hand: where a tile is taken in (`putIn` there) the hand's `came` belongs. Its land also comes in piece by piece, so the hand should open only when the finest is there. The picture was not tried on it.

## 4. Decided without asking
- The land is worked out for the whole world at once, ten seconds after the last stroke anywhere on it, not place by place.
- "Mine" is this browser. So the key that puts a world back is TAKE BACK ALL MINE HERE; a key for other people's strokes was not made.
- Taking back gives nothing back to the well.
- Groups of strokes are never laid down as amounts, long lists neither: they are lived through, up to twelve minutes after each stroke.
- Something under a tenth of a sheet waits till he looks away: after TAKE BACK ALL a few places may stand a hair off until then.
- Ground is held still 40 places round him, not 16: under his feet only coarse tiles are there, which are a mean of a wider stretch.

## 5. Not right yet, or not known
1. The laptop: not measured.
2. The helper's memory: two lands of 27 MB a world, two worlds at most, and up to four snapshots each (a few MB mostly, 16 at the worst). Reckoned, not measured.
3. Two windows pouring at the very same time each draw on their own copy of the well.
4. From above a lake in a wood has a thin violet rim. The other tints tried came in late.
5. When the world's own ground changes in an update, raise `LAWS` in `past.ts`, or a browser goes on with land kept on the old one.
6. The same numbers on Windows: `same` prints and holds one (583ce730, Linux). Not run on Windows.
7. On today's ground the rivers themselves still change from height to height; that is not the hand's.
