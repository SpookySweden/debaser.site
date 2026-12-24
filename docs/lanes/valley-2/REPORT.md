# THE VALLEY, SECOND ROUND: report

**What there is to see.** The valley is now a page one walks in: drawn by the graphics card, made in the browser from its number, with one ladder from the blade at one's feet to the hills kilometres off. Bushes and trees grow along the river. One digs where one looks, and the water comes.

**Open it:** `docs/lanes/valley-2/valley.html`, by a double click (one file, no server). Click to look round and dig; W A S D walks; Q and E fly; the wheel is the hour; keys 1 to 4 are how fine the cells are; L shows the five levels in plain colours; T the times. With a server (`node Temp/valley/page/serve.cjs`) it takes less memory, for all helpers then share one.

**Look at, in this order:** `films/walk-noon.mp4` (40 s, from the river up to the view), `films/walk-evening.mp4`, `films/dig.mp4`; then `stills/2-ladder.png` beside `stills/2-ladder-levels.png`; then the three places with cells of 600, 1200 and 2400 across (`stills/4-cells-*`). `stills/1-card-left-round-one-right-*` is the first step: the same places drawn by the card and by round one.

## What isn't right, first
1. **The 8 ms are not proved.** This was built on a rented machine with no graphics card (four processor threads at 2.1 GHz; the browser draws by software, "SwiftShader"). A picture of 600 x 323 cells takes 2.3 to 5 s there, which says nothing about a laptop. What is known: 1.8 to 2.7 million faces in some 1,100 to 1,400 lots a picture, and as many again when the sun's shadows are drawn anew (every metre of way for the near ones, every six for the wide). The ground's colour is worked out from many layers of noise at each look; that is where I expect a small card to be short of time. The page measures itself (key T) and eases off by itself above 9 ms: first less grows far off, then a cell is looked at once instead of four times. **Somebody has to open it on the laptop and read the line at the top.**
2. **Making the valley takes 17 to 20 s here, not under 10.** It took 45. It goes on in a helper, so the page stands still for none of it, and it is made once: after that it is kept in the browser. A quicker processor will need less; how much was not measured.
3. **The first whole picture of a new place takes 2 to 4 s here, not 2,** when nothing else is going on; when the page has just been opened and draws by software beside it, 15 s. Coarse land is there at once and grows finer.
4. **When it opens, the page stood still once for 6 to 7 s here,** and up to 1.2 s now and then after. All the page's own work in that time adds up to about 0.3 s; the rest is the browser waiting for the software that stands in for a card. I expect that to be gone on a real card, but have not seen it.
5. **Without a graphics card** the page says so, draws 384 x 216 cells with one look each, and takes about a second for each picture. One can look, not walk.
6. **From above, a straight seam with teeth crosses one meadow** (near 420, -560). It is a step in the ground, half a metre high, where two stretches of the river each set their own height for the floor. It is a fault of the maker, there since round one. The edges of the sand banks have small teeth too, a metre each, for the columns are a metre wide.
7. **The rock is right as a cliff from fifty metres on, and only fair from five:** its beds and blocks catch the light as shapes do, but they are light on a smooth face, not true steps; only the great ledges are. It throws no small shadows of its own.
8. **Between 25 and 100 m the meadow is a little too much like a lawn:** its body has a height, tufts and gaps, but less wildness than the blades in front of it. The blades near by are up to 15 of 255 darker than the same meadow farther off.
9. **The walk's law holds over the whole way (4.4 in 100), not at each place:** 4 of 12 are over 5 by themselves, the worst at 11.3. Thin blades on the slope do it. The check holds wind and water still.
10. **Trees:** one kind only; no fallen leaves or shade-loving plants under them; far off no shadow is dappled, it is one spot. Beyond the valley's own 2.5 km there are no trees, only woods as a rough dark cover on the land.
11. **The scree is not sorted by size down the slope.** Great blocks have rolled farther, as before; the small ones lie as they did.
12. **Digging:** a plot of 40 by 40 m is made round the first dig, six at the most, and two plots do not pass water to each other. Trees do not fall when one digs under them. Moss on big stones close by still looks like paint in spots.
13. **The wide land beyond the valley** still has a column every 12 m. It has relief in its light now, but its outline is as soft as it was.
14. In the evening film the sun is behind the hill for the whole walk: one goes in its shade, and only the far cliffs are lit. A thin red line along the bank there is the mirrored evening sky.
15. The films show each picture when all of it is there; on the page itself, when one runs, the far land may be coarse for a moment.
16. `npm run verify` was not run: no file the site is built from has changed.

## How the brief was met
**The card.** WebGL2, no engine and no library. I think that is right: what is used of the card is some forty calls (`page/card.cjs`), the whole page with the valley's maker in it is 577 kB, and an engine's scene, materials and lights would all have been switched off. All that knows the card is in two files, `card.cjs` and `shaders.cjs`; they are handed plain rows of numbers. WebGPU would replace those two.
The processor, in up to six helpers, decides every place: the ground, each stone, tuft, branch and leaf. The card gives them light. It also says again, for the ground's colour, which kind of ground lies at a spot, by the same whole-number sums; nothing it works out goes back.

**The ladder.** One law for all things: each blade, leaf and pebble has its own number. Farther off fewer are left, always the same ones, and those a little broader for those that went. Each goes at its own moment. When they are too small to tell, the ground carries them: its colour there is the mean of the kinds that stand mixed on that spot, by the same rule that dealt them; the meadow keeps their height. Leaves carry how much light reached them while the tree grew, so a crown shades itself alike from 5 m and from 500. Trees that stand against the sky keep four times as many leaves, which is two levels longer. There is one light, one shadow and one air for all of it.
Not wholly met: rock's and gravel's finer levels are not measured from the ones below them; the same causes are asked more coarsely.

**Richer, by causes.** Stones are wet up to where the water stood, their tops dry first. Sticks lie in a line where the last flood stood. Moss grows on the wet, shaded side and lichen on the dry one. Roots hang from the cut bank. The river's bed is washed gravel with some sand. Rock breaks in beds of four sizes with no repeating pattern. Bright ground lights the shade beside it. Water that carries earth is muddy, and clears. Grass goes down with its bank and lies there. Wind crosses the meadow in waves. In the morning mist lies over the river.

**Trees** (`Temp/valley/trees.cjs`). About 4,500 of one kind, like an alder: seeds come up by water, soil and slope; who stands in a bigger one's shade stays small or dies. Each is then grown year by year: a bud asks how much light reaches it past everything above it, a branch that earns too little is dropped, the wind leans it. No two are alike; old and dead ones stand among them. 2 ms a tree. The method is published (Palubicki and others, 2009); the sums are our own.

## Proved (all in `Temp/valley/`)
| Check | What it says |
|---|---|
| `page/steady.cjs` | Over 321 m of way: 4.4 in 100 cells change though the same place is in them (at most 5); the biggest patch that changes at once is 6 cells (at most 14); from 260 m to 32 m a place's tone moves by at most 15 of 255 a step (at most 22). Two faults were planted: half the things gone between two pictures, and a darker light near by. Each made its line say FAIL. |
| `law.cjs` | The valley made by the plain maker and by the quick one is the same to the last bit; no sine, power or chance in what decides it; no earth is lost; the ditch fills only when its last bank is through. `trees.cjs` and `page/lists.cjs` use the same sums but are not asked by this check. |
| `place.cjs` | From 6 m to 3 km up, at least 98 in 100 of what is seen of a bend, a face and a meadow is what lies there. It asks round one's drawing, not the card's. |
| `page/drive.cjs` | The page as one uses it, in a real browser: made, walked in, dug in. |

The same bits were proved in Node and are what the browser's page is made with; a second make of browser (Firefox, Safari) was not tried.

## Numbers, on that machine
| | |
|---|---|
| Making the valley | 17 to 20 s, was 45. The long sums are written in C and compiled to WebAssembly (`quick/`, 39 kB) |
| The page itself, a picture | 2 to 11 ms of the processor |
| What the card holds | some 100 to 150 MB, let go again above 500 |
| A tree | 2 ms |

## If it goes on
Read the times on the laptop first; if the ground is too dear, its colour can be kept with its place and not worked out for each picture. Then the seam in the meadow, a second kind of tree, and the wide land finer near the valley.
