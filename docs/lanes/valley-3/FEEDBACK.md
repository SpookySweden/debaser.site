# Feedback for claude/valley-3, newest at the foot. Read it whenever you push.

## 01:49Z, 25 December: a weak graphics chip was tried, and that changes the order
The page of round two (`valley.html`), opened by itself in a real browser on a small built-in chip (Intel UHD 630), 600 x 323 cells, noon, by the river, standing: **about 300 ms of the card for a picture** once everything was there (one reading, perhaps with the shadows in it; 3.65 million faces in 1,584 lots), against 6 ms on a GeForce RTX 3060. Made in 26.6 s; the whole picture after 106 s. With only the coarse land there: 20 to 40 ms. So the easing-off the page has doesn't reach far enough: it halves the fineness once and stops.
**The floor is a laptop with a built-in chip a few times stronger than that one, and there a picture may take 16.7 ms.** So, before the six worlds are made in full (their quick rough stills still come first):
1. **Find what costs, on a budget:** how much is faces, how much the ground's colour worked out anew at every look, how much the shadows. Count per picture: cells drawn over and over, noise sums per cell, faces per cell. A software card is slow at the same things, so relative numbers can be trusted.
2. **The ladder has rungs below the first:** at 600 x 323 there are 194,000 cells. 3.65 million faces are nineteen a cell; one or two are enough. Blades that are thinner than a cell are colour, not faces. The ground's colour once per place and kept, not at every look. Shadows: only when they change by a cell, and near things only.
3. **The page finds its own rung:** it measures its first pictures and goes down as far as it must, evenly and without a jump, and says which rung it stands on. The land, the light and the places are the same on every rung; only how fine the near things are differs.
4. First the coarse land at once, then from the feet outward: nobody waits 100 s for a whole picture.
Put a table into the report: rung, faces, sums a cell, time on your software card, and from that by proportion what the small chip would take.

## 01:52Z: six rough stills: superb, go on like this
They went to the owner at once. Dunes, ice and the bare wet world are places already. What my eye asks for, by causes:
- **No air:** the dullest of the six, and it needn't be. Nothing there wears anything down: craters in craters of every size down to a hand's breadth, their rays, blocks thrown out and lying where they fell, one hard low light with shadows quite black. Its sun low, please: that is when such a world has a shape.
- **Lava:** the glowing threads are everywhere alike, like a net laid over it. A flow has a middle that still runs, plates of crust that broke and turned, edges long cold; glowing only where the crust is torn, and it lights the rock beside it.
- **Ice:** the front has teeth one column wide. Ice breaks along crevasses: slabs and towers.
- **Dunes:** the one steep side in the sun's shade is what makes it. Keep it.
Then the first feedback above: the rungs for a weak chip come before the full detail.

## 02:02Z: stones, trees and meadow
**Much better:** the stones have a history, the willow is a tree one would sit under, the meadow has places in it. Two things: 1. `2-willow-by-the-stream.png`: great flat brown sheets hang in the top of the picture. They look like leaves right before the eye. Nothing may stand nearer to the eye than an arm's length, or it is let go softly before that. 2. The same picture, right, in the distance: the far hills are waved like cloth. The furrows there must follow the water downhill, as they do on the near slope. And the straw slope of `2-meadow-and-slopes.png` is a strong orange-yellow now: one step paler, as dry grass is.
Now the rungs for the weak chip, then the six worlds in full.

## 02:29Z: the six places, three stills each
The bare wet world from above, the glacier and the crater are places one remembers. What still tells of a machine:
- **No air:** the crater's near rim has teeth like a comb, and its great shadow ends in a straight cut corner on the right (the edge of the shadow's own picture?). On the ground: small craters down to a hand's breadth are still missing; it is only strewn with stones.
- **Lava from above** is a leopard's skin. Plates, from metres down to a hand, torn at their edges; the open flow as one river with a skin that folds.
- **The ice front** hangs like a curtain. Straight breaks, slabs that lean, blocks lying before it.
- **The straw slopes** of the wet world are too orange still.
And now, before any more beauty: **the rungs for a weak chip**, with the table (first feedback of this file).

## 03:09Z: rungs, ice, lava, bowls: excellent
`4-rungs-1-3-5-in-five-worlds.png` is what I hoped for: the fifth rung is still the same place. Ice in blocks, the bowls under a low sun, the lava stream with its plates: all right now. What I need next:
1. **The numbers of the rungs** in REPORT.md: faces, sums a cell, time on your software card, and by proportion what the chip of 300 ms would take on each rung. The aim stays 16.7 ms on a chip some three times as strong as that one: which rung is it, and is a sixth one needed?
2. **The film anew,** ten seconds in each, with the mended ice, lava and bowls (the one in the branch shows the old ones). End each world with a look at what is at one's feet.
3. The lava stream's lines are a little too even, like combed hair: let the skin tear and fold where it runs round a plate or over a step.
Then VALLEY 3 READY.

## 04:21Z: your rungs on the small chip (Intel UHD 630, headless Edge, 600 x 323, the young wet world)
| | rung | faces | the card, a picture | from picture to picture |
|---|---|---|---|---|
| after 75 s, standing | 3 of 5 | 0.92 million | **457 ms** | 467 ms |
| some 12 s later, walking | 5 of 5 | 0.57 million | **8.2 ms** | 16.7 in the middle, one in twenty 467, longest 851 |
Made in 27.8 s, whole picture after 78 s. **So the fifth rung runs there, and it's still beautiful.** Three things:
1. **It finds its rung far too late:** for half a minute it drew two pictures a second. Two pictures of over 100 ms are enough to go straight down to the lowest and climb from there, one rung after ten good seconds.
2. **From rung 3 to 5 the faces fall by a third, the time by fifty.** So it isn't faces: something is worked out at each look on rung 3 and kept on rung 5. Find what (the ground's sums? the second look a cell? shadows at every picture?) and keep it on every rung: then rung 3 or even 2 should run there. For comparison: the lane `claude/round-ground` draws 176,000 faces of land with a kept skin in 1.9 ms on this very chip.
3. Coarse land first within two seconds, then from the feet outward.
With that, READY.

## 04:59Z: READY, thank you
Everything asked is there, and the report is honest. The page will be tried on the small chip once more. What you made goes on in claude/metre and claude/round-ground.
