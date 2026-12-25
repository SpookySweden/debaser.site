# THE VALLEY, THIRD ROUND: report

**What there is to see.** The same maker now makes six places on six worlds, and nothing in them was picked for its looks: weight, air, warmth, water, age, stone and life are numbers, and the land is what follows from them. One walks in all six on the same page.

**Open it:** `docs/lanes/valley-3/valley.html`, by a double click (one file, no server). The list at the side, or the key N, changes the world. The rest is as before: click to look round, W A S D, Q and E to fly, the wheel is the hour. Each place is made the first time it is visited, and kept after that.

**Look at, in this order:** `films/six-worlds.mp4` (60 s, ten in each); then `stills/3-*`: each place standing, from above, and close at one's feet; then `stills/2-*` for the stones, the meadow and the trees of today's valley (taken before the straw was made paler). `stills/4-rungs-1-3-5-in-five-worlds.png` shows what a weak card gets. `stills/1-rough-*` are the first quick ones. The key T says the rung and the times.

## What isn't right, first
1. **How fast it is on the small chip now is not known.** Read there (Intel UHD 630) before my last change: rung 5 took 8.2 ms, and rung 3 took 457 ms while land was still coming in. I found two causes and changed both (below), but could only try them on a machine without a graphics card. **Please read it there once more:** the line at the top (key T) says the rung and the times.
2. **The first land does not stand there within two seconds.** Here, by software, it takes 9.5 s after the place is made, all of it 30 s (22.5 and 49 before the last mend). The numbers of the columns alone need 2 s; the rest is mostly the ground's programs being built.
3. **The page still stands still once when it opens,** 6 s here (it was 20 s in between, and 6 to 7 s in round two). None of that is the page's own work; it waits for the software that stands in for a card.
4. **The law of the walk holds on the top rung only just, and on the lower ones it doesn't.** Top rung: 4.6 of 100 cells change where nothing new came in (at most 5), but 5 of 12 places are over it by themselves, the worst at 22: high grass and reeds right before the eye. On rung 3 it is about 6. Nothing pops on either.
5. **Making a place takes 16 to 32 s here,** the moon 6 s. Round two's aim of 10 s is still not met.
6. **Ice:** the shape of the front is right from fifty metres; close up the walls are smooth, with fine upright streaks from columns a metre wide. A little brown shows through some of them. On rung 5 dark spots appear on the towers.
7. **The moon:** the wall of the great crater has pale and dark patches with too sharp an edge between them, and lies flat to the eye. Near one's feet a shadow can have a jagged edge. The rays of young craters are weak.
8. **Lava** is a surface with a glow on it. The plates of crust do not stand up from the stream, and the glow lights the ground beside it, but not the stones.
9. **Dunes** merge into one big sheet with soft backs; clear crescents with sharp crests are rare. They would need finer sand columns (4 m now) and a wind that turns with the seasons.
10. **The mats close up** are patterned ground, not something that grows. Crinkled skins, bubbles and the layers mats build are missing.
11. **The wide land** of all worlds is still a column every 12 m, and other worlds have no landmarks out there.
12. **Digging** works only on the two worlds with a river. A lava stream does not flow on, and nothing falls into a crack.
13. **On rung 5** the far bank loses its pebbles and the stream mirrors only sky and large shapes.
14. `npm run verify` was not run: no file the site is built from has changed.
15. In one place the check counts a jump in the film: picture 218 of the moon. I looked at it: nothing comes or goes, the view slides half a cell more than its neighbours as it comes to rest.

## The six places, and what each comes from
| Place | Whose numbers | Weight | Air | Warmth | Water | Age | What followed |
|---|---|---|---|---|---|---|---|
| Young and wet, with trees | the Earth's own | 1 | 1 | 10° | 1 | 0.5 | today's valley |
| The same, dry | today's, its water turned to that of the desert s75p0 | 1 | 1 | 10° | 0.05 | 0.5 | The river's bed lies empty, and the sand and mud it had laid is blown into dunes, most of them under 7 m, a few piled up to 30 m against a slope. A little grass where the ground still holds water. |
| Ice | s5p2 | 0.71 | 0.47 | -40° | 0.38 | 0.24 | A trough with steep sides, a glacier up to 137 m thick in it that breaks off in towers, cracks where it is stretched, the walls of stones it left at its older ends, a frozen river, snow only where the wind lets it lie |
| No air | the moon s51p0m1 | 0.67 | 0 | 24° | 0 | 0.48 | Bowls of every size, from a hand's breadth up; one of them young and 530 m wide with blocks round it, some five metres of dust, a black sky. The great world it goes round stands in it, 27 degrees across: that too is the site's own number. |
| Lava | s235p0 | 2.53 | 0.47 | 55° | 0.11 | 0.07 | Nine flows down one valley, the last still running at its spring and glowing through its torn skin farther down |
| Wet, before trees | s32p1 | 1.93 | 0.47 | 8° | 0.62 | 0.08 | No roots, so no banks: the river takes its whole floor in eight shallow arms. Bare dark rock; crusts, orange where it is drier and green where it is wet |

**What the site gives a world, and what it doesn't** (`Temp/valley/site.cjs` reads the four bodies again and compares). Found: weight (from size and density), sunlight, how thick the air is, share of water, age, how hot its sun is, its kind, its moons' distances. The site holds an ice world at -40° or warmer and a temperate one at 8° or more; I took those (by the sunlight alone they would be at -63° and 2°). **Missing:** the air's pressure (the site knows only "none", 0.47 and "full"; every world one can land on that has air has the same 0.47), what the ground is made of (I took basalt for the hot one and the early wet one), and what stage life has reached (I took it from the age). **No world of the site with land, air and warmth weighs as little as the Earth:** the lightest is 1.75. So today's valley stands for no body of the site.

## The knobs (`Temp/valley/worlds.cjs`, `other.cjs`)
| Cause | What it does here | From |
|---|---|---|
| Weight | A face stands by friction, the same everywhere, and by the strength of its stone, which counts for less the more it weighs | |
| | Water cuts with the weight to the power 0.7 (here two thirds, for it needs only roots) | Irwin and others 2004, by way of a later paper |
| | Falling blocks break smaller, stems bend sooner: each by the third root | from memory |
| | How far a block rolls hardly changes. The brief expected more; weight pulls it on and holds it back alike. What rolls farther on a light world is the bigger block. | |
| Air | How far one sees, how much the sky lights the shade, how big the smallest dune is | dunes: Claudin and Andreotti 2006 |
| Water and warmth | A river; under -2° ice; too little water, a dry bed and wind | |
| | Ice is as thick as the push at its foot can bear | the usual formula of glaciers; I halved the push |
| No air | Bowls a fifth as deep as wide | Pike 1977 |
| | How many there are, how they fade, how big the blocks are | from memory, not found again |
| Lava | It stands as thick as its strength holds it on its slope | Hulme 1974; strength 1,000 to 20,000 pascal, measured ones run from some 100 up |
| Life | No roots, no banks | Davies and Gibling 2010; a study of 2019 disagrees, and holds that such rivers often kept to one bed |

## Part 1: what the eye still minded
- **Stones** have a history: broken along their bed, cracked across, corners knocked off, and then lying sharp in the scree or rolled round in the river. The near ones have 320 faces, were 80. Moss has a thickness and keeps to the wet, the shade and the cracks.
- **The meadow** has damp hollows and dry humps, stands high or thin by them, and four flowers grow in it, each in its own stretches.
- **Four kinds of tree**, by what each needs: by the water; at the very bank with many stems; on dry slopes with needles; on thin stony ground, small and dense. One rule of growth for all. Old ones are thick, dead ones stand or lie. 17,000 trees, were 4,500.
- **The step across the meadow is gone** (its cause: two stretches of the river each set their own height for the floor). The sand's edge has no teeth.
- **The slopes** have furrows where rain runs together, and turf that creeps down in steps.
- **By the feedback:** straw is paler; far hills are furrowed downhill; nothing stands nearer to the eye than an arm's length; the ice breaks in blocks; the lava has a stream with a torn skin and plates; the moon has bowls of every size under a low sun; each world of the film ends at one's feet.
- **Not asked for:** red sparks on stones in shallow water, there since round two, are gone.

## Proved
| Check (all in `Temp/valley/`) | What it says |
|---|---|
| `same.cjs` | **All six places are the same to the last bit in four engines:** V8 in Node, V8 in Chromium 159, the engine of Safari (JavaScriptCore, by Bun) and the engine of Firefox (SpiderMonkey, by PythonMonkey). Compared: the land, the trees, and squares as the page gets them. With a sine put in on purpose they part. **It is the engines, not the browsers Safari and Firefox themselves:** those could not be had on this machine. |
| `law.cjs`, `law.cjs --worlds` | The plain maker and the quick one make the same bits, at home, on the ice world and on the one before trees. |
| `knob.cjs` | Two worlds of one number that differ in one knob. **Air and light:** not one of 52 million numbers of the land differs. **Water:** the wide land is the same; 17 in 100 of the ground differs, all of it where the river had laid something or the wind has carried it, and nowhere else. **Weight 2.53:** ground steeper than 46° shrinks from 1.57 to 1.17 in 100. **Life:** the river goes in 8 arms, was 1; the wide land is the same. |
| `page/jumps.cjs` | The film, all 1,440 pictures, as they were drawn: one counted jump (point 15). |
| `page/steady.cjs` | Point 4. It found an old fault: a great stone's shadow could be drawn with another stone's place. Mended. |
| `page/rungs.cjs` | The same view on all five rungs, in all six worlds: from one rung to the next the middle square of the picture is at most 3.2 of 255 off. |
| `page/finds.cjs` | Four cards played to the page: it comes to rest on the right rung each time. |
| `page/rest.cjs` | **The page rests.** Walking 60 pictures a second, standing 30, on the moon none, and none when another window is in front. The sun's shadows are drawn again only when their square goes on by a step, or when something new has come in. How warm a card gets now was not measured. |
| `page/first.cjs`, `page/drive.cjs` | What is kept while the page opens is what a picture drawn in peace shows; the page as one file is made, walked in and dug in. |

## The rungs for a weak card
Five; the land, the light and every place are the same on all of them. The page begins on the third. Two pictures of over 100 ms send it straight to the lowest; from there it climbs one rung after ten good seconds, and melts from one into the other.

By the river at noon, 600 x 323 cells, the young wet world:
| Rung | Faces | with the shadows anew | Faces a cell | Sums of noise a cell | Here, by software | with the shadows | The small chip, by proportion | One three times as strong |
|---|---|---|---|---|---|---|---|---|
| 1 | 2.44 M | 4.98 M | 12.6 | 42 | 1689 ms | 2338 ms | 324 ms | 108 ms |
| 2 | 1.52 M | 3.66 M | 7.8 | 1.3 | 584 | 897 | 112 | 37 |
| 3 | 0.90 M | 2.56 M | 4.7 | 1.2 | 388 | 1143 | 74 | 25 |
| 4 | 0.67 M | 1.22 M | 3.5 | 1.1 | 322 | 579 | 62 | 21 |
| 5 | 0.55 M | 0.97 M | 2.8 | 1.1 | 227 | 321 | 44 | **15** |

(Round two's page takes 1,564 ms here in this very view; that stands for its 300 ms on the small chip. Single times here swing by a fifth. The sums of noise leave out the water's own.)
**Which rung for the aim of 16.7 ms on a chip three times as strong? By proportion the fifth. By the one true reading it is far better:** 8.2 ms on the small chip itself, five times less than the proportion says. So a sixth rung is not needed, and rungs 4 and 3 may well run there too.

**Why rung 3 took 457 ms there and rung 5 took 8.** Not the faces, and not the picture itself: here the two differ by a factor of 1.7. At that moment rung 3 was still laying by the ground's looks, three squares a picture, some 600,000 full sums of the ground: about as many as round two's whole picture had. And the page left such pictures out when it judged its rung, so it noticed late. That fits the numbers; it is not measured on the chip. Now the looks are laid by in thin strips, only as many as leave the picture its time, the strips give the same picture to the cell, and every slow picture counts.
**And the opening:** one program knew every kind of ground and took 20 s to be built here. Now there are three short ones, each without the kinds that world has not (11 s together, none over 5), and the long one is built only for the top rung.

## If it goes on
Read the rungs on the small chip. Then, in this order: plates and towers as true shapes (lava, ice), sharper dunes, the wide land finer near the valley, and a way for the site to hand over any of its worlds: its numbers already go in as they are.
