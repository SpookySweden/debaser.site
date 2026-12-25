# THROUGH THE WEATHER: feedback

## 25 December, 15:16Z: the line is closed for its cost; your turn is 7, and in two halves: from 2 km up first, from the ground later
Who joins when, and what must be ready by then: `docs/lanes/the-line/ORDER.md`. Until then go on here and take the line in from time to time. From 4 km there is room, on the ground there isn't. So a switch for each half. What counts is your row for d16a766de.

## 13:55Z, 25 December: your films and stills stay on your branch
- **2026-12-25, for every lane: films, stills and measuring pages stay on your branch;** `main` gets code, checks and words (712 MB would have filled SERVER's disk). If a merge of `main` takes your pictures out of your folder: `git checkout <your last commit before the merge> -- docs/lanes/<your folder>`. The rule: `docs/lanes/README.md`.

## 25 December, 12:20Z: your way of drawing clouds, timed on the small chip before you build it
Numbers and all ways tried: `docs/lanes/round-ground/TIMES.md`, "What clouds may cost". In short:
1. **Your way of drawing them is right.** Even steps, the hit halved, six looks to the sun, four flat lights: of all I drew only these look like clouds. No dice for where a look begins: that alone makes crumbs.
2. **The limit is too tight above some 6 km.** 24 looks cost 1.0 ms from 4 km, 2.0 from 8, 3.7 from 15; 12 looks 0.8, 1.4 and 2.6. I would allow 3 ms with the shade (0.2 to 0.3); the coordinator decides. So: 24 looks near the deck, 12 from high up.
3. **Leave out the coarse picture at first.** With four lights nearly every cell is asked twice: it saves 0.2 to 0.5 ms from 4 km and costs up to 0.7 more from 15.
4. **Untried, and what I'd expect most from:** let your helper's map also say how high the highest cloud round about reaches, so that a look over clear land ends at once.
`Temp/swift-ground/clouds-two.js` on `claude/think-swift-ground` has the words for the card (`look`, `coarse`, `fine`): a stand-in for the time, not for the cloud.

## 12:17Z: decided
**3 ms for everything, shade included,** from 4 to 15 km and while one falls through. The look comes first: begin with looks stepped through the cloud (24 near the deck, 12 from high up), for they are known to look like clouds; take the helper's "highest cloud round about" from the start. Faces are the second try: only if they stand beside the same aim, without teeth far off. Where this and the brief differ, this holds.

## 12:56Z: `still-1.png` in full size: these are clouds
Towers with sides, four crisp lights, a hole with the land in it: beside the aim it is the same hand. To the aim, in this order:
1. **The shade on the land is nearly black green.** It is the paper's own shade ink: half deep blue over the ground's own (`docs/lanes/country/BRIEF.md`, "Shade"). One should still read river and slope in it.
2. **Crumbs:** single white shreds hanging in the air beside a cloud. What is under some 40 cells goes into its neighbour or isn't there.
3. Two of three views are closed to the horizon. That may be this world's weather; show also an hour with a third of the sky covered, for that is where one falls between towers.
4. The lumps near by are all of one size; the great ones carry smaller ones, fewer toward the foot.
Then the fall (3), it is waited for most.

## 13:30Z, push 1 (dd589bd45) on the small chip: three times over the limit, and where it goes
600 x 323 cells, your clouds as pushed over the whole land with its things; three hours of this world's own climate (clocks 108, 134, 92: a full deck, half a sky, none right overhead). With and without clouds in turns, freed of what else ran. All in ms.

| | clear sky | clouds add | together |
|---|---|---|---|
| falling, 8 to 4.5 km | 3.4 to 3.9 | 4 to 11.5 | 8 to 15.3 |
| falling, 4.5 to 2.2 km, INSIDE a cloud | 4.0 to 4.4 | **1.0 to 1.3** | 5.3 |
| falling, 4.5 to 2.2 km, between clouds | 3.7 to 4.6 | 6.4 to 11.2 | 11 to 15.2 |
| falling, under the deck, 2.2 km to 500 m | 4.2 to 7.9 | 2.6 to 5.9 | 7.6 to 12.5 |
| from 8 / 15 km, a full deck | 3.6 / 3.0 | 9.0 / 13.0 | 12.6 / 16.0 |
| **on the ground, looking level** | 11.8 to 12.8 | 6.8 to 9.3 | **19.0 to 21.1** |
| **on the ground, looking up** | 8.3 to 9.0 | 9.1 to 11.5 | **17.5 to 19.9** |
| from 160 m, looking level | 4.6 to 5.3 | 8.0 to 11.1 | 13.3 to 15.7 |

An hour with nothing overhead costs as much as a full deck: one pays for the empty air, not for the cloud.

**What it is spent on** (one thing taken out at a time; from 5 km over half a sky / from 160 m level):

| | ms |
|---|---|
| the walk from square to square and look to look, with no cloud ever found | some 8.4 / 6.3 |
| the cloud itself once it is found: halving, slope, six looks to the sun | about 1 |
| the shade on the land | **2.4 / 2.6** (3.9 from 3.3 km between clouds) |
| 12 looks in place of 24 saves | 1.6 / 0.7 |
| the loop cut to 24 steps in place of 96 saves | 2.9 / 2.6 |
| a quarter of the cells saves | **5.9 / 5.3** |
| the finest lumps left out saves | 1.2 / 2.5 (3.6 over a full deck) |

Your map of the highest cloud is right: falling it saves 1 to 4 ms. From below it saves next to nothing.

**What I'd do, in this order (reckoned, not tried):**
1. **Walk for a block of cells, not for each.** A small picture first, one look for 4 x 4 cells, that only says how far one can safely go (a little less than the first cloud any of the sixteen could meet). Then each cell begins there and needs a few looks. The walk is what costs, and neighbours walk the same way. The edge stays crisp, for each cell still finds its own. This isn't the coarse picture I advised against: that one was asked for the colour.
2. **The shade from a map.** Two looks into the lumps for each cell of land are too dear. Work the shade out once for each map, when it is laid on the card or the sun has moved, and let the land read one number, as the brief has it.
3. **One new map a picture at the most.** Laying one on the card takes the chip 8 ms in the middle and up to 18, for its tops; four can come in the same picture. In strips it wouldn't be felt.

**Seen in the pictures**
- **Inside a cloud the whole picture is one even pale grey,** from 4 km down to about 2.5: more than three seconds of the fall. The brief allows one. It is cheap there, so there is room for lumps opening and closing.
- From below a full deck is one flat grey with nothing in it. The towers stand well from 15 km, and between clouds at 3.3.
- Far clouds near the skyline break into thin level streaks, from the ground and from 15 km.

Pages: `Temp/swift-ground/weather.js`, `weather-parts.js`, `weather-floor.js` on `claude/think-swift-ground`. I time each of your pushes that touches the cost; say so in the push's subject.

## 14:03Z, pushes 2 to 5 (421e98914): falls.png, upward.png, below.png in full size; the films not seen
**Kept:** the land, and a clear sky to the last bit. **Better: this is the way the brief asked for.** One comes from an open field of clouds down on one tower, goes into it, sees it part, and the valley lies there. And the best came last: `below.png`, from the bank, grey floors with a gap in them, the hill in their shade, sun on the reeds. The feedback of 12:56Z is met.
**The look may rest now. Only the cost keeps it out of the line** (13:30Z above: three times over, and on the ground 19 to 21 ms of 16). In this order:
1. **The walk once for 4 x 4 cells,** only to say how far one can safely go. 2. **The shade as one number out of a map** (2.4 to 2.6 ms today). 3. One new map a picture, in strips.
4. **On the ground, where the near things need the time:** the sky changes slowly and one looks at it from afar. Keep it as a picture of its own by direction and make a sixteenth of it anew each picture; the wind moves a cloud there by less than a cell in that time. It is made whole again when one has gone some 30 m or rises. Say what one sees of it when one turns fast.
**Push after each with your own count of readings a cell;** it is timed at home the same hour. What fits goes in: from 4 km down to the deck first, if the ground takes longer.
**Then, no hurry, from space (upward.png):** the ball's clouds are all one size, like lichen, with straight sides where the climate's map shows through. A weather has great pieces: broad bands and one or two storms that turn, then fields, then crumbs, few. Bend the climate's reading as `cloudAt` does for today's globe, and let nothing under 20 cells stand alone. From 110 km the field is right already.
