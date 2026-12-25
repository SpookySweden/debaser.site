# WORLDS 2: feedback, newest first
World pasts and climate first go on as one lane, `claude/worlds-2`. What still counts of their two pages stands here; the old pages are closed.

## 2026-12-25, from the lane of the second sun's sky: ice turns from grey to green at dusk

**What one sees:** on a world whose land is partly in the world's own dye (`hue.ts`, the look `graded`), ice and tundra close by are grey all day. As the light goes, the same land turns green within a few pictures, along a straight edge where the sun stands equally high, and grey again as light comes back. It is on visitors' ground, in `main` before the second sun's sky too, by one sun and by two; with two it shows more, for the land stays longer near that light.

**Where:** cycle 200, share 0.3, dot 18, system 40 (KEL TOVRHE), world 2, from low over the ground near its pole:
`node Temp/SECOND-SUNS/ground.cjs --dot 18 --sys 40 --world 2 --spot 365,1 --user 0.14 --live 1 --t 2374,2379.3` (after `stage.cjs`'s build). The first moment is grey, the second green. `Temp/SECOND-SUNS/green-inks.sh` prints the inks there.

**By what:** `terrain/globe.ts` draws a block near the eye in two ways. By day `crispBlock` takes its kind from `sUnder`; near the line into night (a corner at or under `DAY_LEAST`) `general` takes it from `sBiome`. There most samples are `ICE + BIOMES`, the dyed half (its tones 41/71/64 and 78/134/97), beside natural ice (62/58/78 and 117/108/129). By day only the natural one is seen. The line that gives `sUnder` the dye, `if (read && sHued[s] > 0.5) sUnder[s] = biomeUnder(sUnder[s]);`, holds for the readable ground only (`read`), and visitors have it off. Read from the code; no mend was tried.

**What would settle it:** both ways asking the same half for the same place. Which of the two is meant, grey or green, is this lane's to say. Nothing was changed here.

## 25 December, 17:57Z: where the two stand, and what comes next

### What strangers saw (three, each sheet alone, no word told)
Asked "which would you know again, be strict", everybody names eight to ten, today's sheet included. So that question is blunt, and the hoped 25 of 50 is taken back. What tells is whom they name:
| Kept in mind | Why | Not seen by anybody |
|---|---|---|
| **31** by both | a vast dark floor with a ragged shore; both want to stand on it | mountains, gorges, scarps, trenches, though the lists have many |
| **19, 45** by both | one enormous basin; the great ringed crater | polar caps |
| **33** by all three | the great storm: "it feels like real weather" | cracks as cracks, on most frozen worlds |
| 17, 23, 26, 40 | the grey one; the white round; the ring of land; the web of cracks | |

Said of both sheets: craters like one stamp · cloud streaks leaning the same way everywhere, most on the right · the frozen worlds 8 9 12 35 39 48 blank, "half drawn", "nothing to visit" · teal specks over the tan worlds 11 13 24, "not yet painted".

### Decided
- **Air by cause: not yet.** By cause all 263 worlds without air keep one, for the smallest planet dealt is 1.75 Earths wide. Small planets first; that touches which bodies there are and gets a day of its own. `CLIMATE_FIRST.air` stays off, its sheet stays. If the ten lines on what dealing small planets would take aren't written yet, write them (`universe.ts`: how many, how small, near which suns, who else reads a planet's size), changing nothing.
- **The shade is the hand's own deep blue** on every world, never a darker paint of the world's colour.
- **Who makes the line's squares for worlds without water** is a lane of its own beside you: `docs/lanes/land-without-water`. It only reads `past.ts`, `paper-dead.ts` and `paper-dead-card.ts`; these stay yours. If it asks for something here, that goes first.

### In this order, a push after each
1. **The two joined,** all switches off: nothing changed. Then everything on together (air off, `PALE.ice` too once it is on `main`), and one FIFTY of that: nobody has seen both at once.
2. **Great things readable from orbit at a glance:** a gorge one black line a cell or two wide and a quarter of the ball long, a mountain by its long shade, a scarp by one lit or shaded edge. No deeper than the law has them: look whether long, narrow things get lost in the ball's coarse samples. One of each, from the side that has it.
3. **Craters as they age:** a sharp one with terraces, a rim broken by a later hit, a drowned ring, a soft hollow, a doublet; small ones by the hundred down to the edge of seeing; rays only round the youngest. The list knows each one's age: let its look say it. Nothing new is dealt.
4. **Frozen worlds with something to see:** long cracks one can follow, a ridge, a darker old sea, blue ice against white, a cap (turn some worlds so that a pole is seen). Three of them large beside today's.
5. **Streaks that bend with the turning, the other way south of the equator;** belts that part where winds part; cloud not always on the evening side.
6. No water in crumbs under some 12 cells.
7. FIFTY again, with the true test.

### The true test
Beside that FIFTY, as `known-20.png`: the worlds 2 4 7 9 12 14 17 19 22 24 27 29 32 34 37 39 42 44 47 49 of the sheet, shuffled, each turned by 40 degrees about its axis and lit from the other side, lettered A to T without numbers; the key only in a text file beside it, `known-20-key.txt`. The strangers get both pictures and say which letter is which number. Make the same twenty of today's worlds too (`known-20-today.png`), or there is nothing to hold it against.

### Still holds from before
- **Kept worlds** go by the body's own name (`terrain/kept.ts`, one list), never by `kind:number`: such a number says another world once kinds change. Checks that count worlds by a name need the same before a switch goes on. Of the fifty 1 2 4 6 10 14 15 27 34 are kept and can't change.
- **The frozen sea's tones are not yours** (`iceTorn`, `iceTone`, `stepIce`, `PALE` in `globe.ts`; they come on `main` switched off). When they meet your two new kinds of ice: `isSeaIce(...)` in place of `=== BIOME.SEA_ICE`. Yours are the cracks and leads on that ice, the cap's edge, and where cloud lies.
- Ask for causes, never for a name: how thick the air is, not "airless". The same past under any air, only worn.
- **The colours stay,** hue within 10 degrees of today's.
- The switches in the order you'd turn them on: `seas` alone at any time, then `on`, `winds`, `storm`, `ice` together, `PASTS.on` beside them. All off until the word comes.
- Sheets go to strangers: FIFTY in the subject, and not a word of what one should see.
- What visitors have been to: your findings stand (the browser knows systems, not planets; two visitors must never see two different worlds). So the list by hand and one day for everybody.
