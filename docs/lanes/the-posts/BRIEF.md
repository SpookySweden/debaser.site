# THE POSTS, round 1: rest at a galaxy and its map comes; roll on and its disc closes round you

From `origin/claude/hearth-ways-main` (HEARTH and the nine lenses are on there; it goes to `main` in the next hours: merge `main` whenever it moves). Another builder works beside you on `claude/dots-and-glow` (`dress`, `drawPoints`): leave those two alone. One switch, `POSTS.on`, **off**. **A film first, one galaxy.**
Read: `docs/cosmology.md`, `docs/lanes/hearth/` (all), `docs/omega-files.md`. Goal: `GOAL.png` beside this brief; where the quick way through the disc stands: `HAZE.png`. This takes the place of step 3 in HEARTH's brief: **there is no key for the map.**

## The rule of the whole scale
- **A POST is where there is something to choose, and its map answers.** A WAY is where one only is there: things pass on every side, and there is nothing to read.
- **Rest, and the map comes by itself.** The first roll puts it out. No key, no mode, no button.
- Between posts rest brings no map: only what one points at says its name, as today.
- A post is never a wall: whoever goes on rolling goes straight through.

**He sees:** he rolls towards a galaxy and stops. A second later names come up on it, the nearest first, and roads and a border and a ruler. He rolls: they are gone at once, and the galaxy grows, its near side comes towards him and passes left and right, the black above gets narrow and is gone; he is in it. He rolls back, and all of it goes the other way.

## Part 1: POST 1, a galaxy from outside (what is it, where do I go in?)
**Where:** while HEARTH has the picture whole and the whole disc is in it: about 145,000 light-years across for a spiral 100,000 wide. Outside that, no map.
**What comes,** everything of it worked out for every galaxy already and never drawn (`cyclical/skeleton.ts`, `chart.ts`, `chart-lines.ts`, `chart-words.ts`; `CHART.on` is off: read what it would switch on elsewhere, and draw only this):
1. the great suns, each a ring of dots and its name;
2. the arms' names;
3. the roads between great suns, dotted, along the arm in its dark lane (`armAngle` + 0.075), never straight across;
4. the part nobody has charted: hatched, a dotted border, its reason (STORM, ROGUE HOLES, DARK WELL);
5. THE HEART, beside it and not on it; a ruler.
**No net of small lanes.** Names keep off one another; where there is no room the lesser one stays away. The light steps back a little, never more than a third. The suns are in the galaxy without the map too: the map only lights and names what is there.
**A dwarf and a giant** have fewer great suns (0 to 2, 4 to 7) and no arms or roads along them: say what is there, no more.
**Words:** the page's own way of putting text over the backdrop, large enough to read from a chair; never cells. Plain words in capitals, as the site's.

**The time:** the last roll is over and the view stands still for 0.8 s; then great suns and heart in 0.4 s, the rest in 0.8 more. A roll, a drag or a turn: out within 0.15 s. A move of the pointer alone leaves it. Motion off: it is there or not.
**The soft bed:** whoever stops within two rolls of the post's middle glides the rest of the way in half a second, slowly off and slowly in, under what he points at. Any roll meanwhile takes over where the view is, never back.
**A click** on a great sun or its name sets off to it, as a click on a sun does today.

## Part 2: WAY A, down through the disc
From some 145,000 light-years wide to 19,000: nine rolls of the wheel. Today HEARTH hands over to the body among the arms half way, at a fifth to one radius from the nearest gas.
**What must happen, in order:** outer suns pass first, one by one · the near side of the disc comes up from below · dark lanes slide apart left and right, the near ones quicker · an arm that was a line is a wall · the black above grows narrow and goes · the heart sinks behind dust, then comes free, low and gold: that is the arrival.
**The path:** the road (`cyclical/road.ts`) holds what one points at and comes in at 13 to 27 degrees. It must go lower on this way: down through the gas between two arms, a hundredth of a radius over the middle of the disc at the lowest, the horizon level with the eye; then up again by a little. The same way back out. What one points at stays under the pointer.

**Never in sheets.** The same day a cloud drawn in layers was judged: it felt like going through layers with empty spaces between. A disc of three sheets would do the same.
**Instead, a march that cannot step over anything,** tried on the bench: `Temp/GALAXY/haze.cjs` on `claude/think-galaxy-1224-955730`.
- **How it goes:** a line of sight for every 2 to 4 dots; along it some 24 stretches that grow with the distance, laid only where the gas is (within 0.05 of a radius of the middle of the disc). How much gas lies in a stretch is worked out exactly, for a disc thins out as e^(-height) and that sum along a line is known. So no stretch can miss the disc. Light and dust of the place from the maps; rough gas from one small tile, only where a stretch is finer than the roughness; the suns, sharp, on top.
- **What is right** (`HAZE.png`): arms, lanes, births and heart stand where the goal has them; at the lowest point no black is left and there are no sheets.
- **What is wrong:** it is milky. The goal is dark with bright places: dust must hide more, and the light must lie in clumps. Specks along the horizon. Blocks where rough gas is near. Hardly any sun shows through.
- **What it costs,** plain code, one run on the gaming PC, a line every 4 dots, 20 stretches: 8.5 ms at 384 x 216, 13.5 at 480 x 258, 21.8 at 600 x 323; every 3 dots, 24 stretches: 14, 24, 39. **Three times quicker at least is needed.** The ways to it, untried: a small kernel as HEARTH's gas has one (`hearth-kernel.ts`; its C source under `Temp/`); every second line a picture, taking turns, while the view moves; no march where the flat disc still serves.
- **Stop rule:** if after a day's honest work it is neither quick nor dark enough, send the film with today's body and the lower path alone, and say so at the top of `REPORT.md`. Never a blur that is merely quick.
**How it joins HEARTH:** its light comes from HEARTH's own five maps, colours and squeeze, so both show the same galaxy; it takes over from the flat disc by how near the gas is, evenly, dot by dot; and the grains and suns of today's body stand in it, dimmed by the gas before them. Today's round clouds go as it comes. Your work: that one doesn't see where one ends and the other begins.
**Colours by cause, and no more than HEARTH has:** violet cold gas, brown-black dust that hides what is behind, blue-white young suns, rose births, a gold heart.

## Hour one
1. Read the true numbers off three galaxies: how far, how steep, how wide the picture is, roll by roll, from the post down to a sun among the arms.
2. Time the march in Chromium in **three windows, 384 x 216, 480 x 258, 600 x 323**, on `main`'s own picture there. Fix the bar before the first table: against `main` with HEARTH on, middle picture and one in twenty, nothing over by more than a twentieth, no new picture over 16.7 ms. Over it: a line of sight every four dots, fewer stretches; then say so. The gaming PC has the last word: one command of about a minute for the coordinator.

## Show
**One film, one galaxy, 30 s, straight out of the engine, near-black,** 1,920 wide, the wheel's rolls marked small at the foot of the film only: coming to rest at the galaxy (3 s) · the map comes and stands (5 s) · a roll, it is gone · nine rolls down, at the speed of a hand, the disc closes round one (10 s) · rest among the arms, NO map yet (2 s) · all the way back out, the map comes again.
**Four stills** as in `GOAL.png`: the post with its map; the disc rising; closed; arrived.

## Proof: `Temp/check-omega-posts.cjs`, each with a planted fault seen red
1. Off: every picture as `main`. (Switch on.)
2. The map comes only at rest and only at the post; a roll puts it out in 0.15 s. (Shown while rolling; shown on the way.)
3. Every name stands at its own thing; no two overlap; none on the heart. (Names mirrored.)
4. In and out by the same rolls: the same pictures both ways, the light changing by no more than 5 in 100 a roll. (The path back another one.)
5. **It closes:** at the lowest point no line of sight sees more than a tenth of bare black, and the light along each line grows without a gap. (The march in five sheets.)
6. What one points at stays within two cells of the pointer all the way. (The lower path without it.)
7. Every sun one can visit stands where it stood, with its name, mark and pointer.

## Not in this round
Posts 2 (among its arms) and 3 (one sun) · the way into a cloud (round 2: clouds at their true size, seen from afar, near and inside, as another lane finds out now) · the gulf to one sun (it stays empty and goes quicker where nothing is near) · the way from the web to the galaxy · the ways of seeing other than NATURAL: there the map stays away for now, say so in `REPORT.md`.

## Rules
`AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`. Own machine for every test; checks about a minute, long ones split; new files under `Temp/` by `git add -f`; your checks again in a fresh clone. Look yourself at every picture on near-black at full size, and once on the page's own brown. Never push `main`, no pull request, no database, no drawn artwork (dots, dither, dotted lines and text only). No name and no typed words of the owner in any file. Read `FEEDBACK.md` beside this brief on `main` whenever you push. `REPORT.md`: first what is not right.
Last commit's subject starts with exactly **THE POSTS READY**.
