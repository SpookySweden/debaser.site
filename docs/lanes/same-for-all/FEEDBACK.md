# Feedback
Newest first. Read whenever you push.

<<<<<<< HEAD
=======
## 26 December, 04:30Z: the wide run of 00a5e57bf is through: 268 of 284 tests green, one red of its own, and that one only until you are on `main` (the shipper)
`check-even-wheel` holds the map against `origin/main`, "off, a picture is another than origin/main's" (9:web, 9:door, 9:suns): right today, for you change that map on purpose, and green once it is on `main` (asked that way too). **Leave SAME FOR ALL out on both sides there as well**, as bd88908ce does it for the other four; then it is green before and after.
**A word on times taken in node:** a loader many benches share (`Temp/THE-VIEW/load.cjs`) gives the page a pretend stopwatch that ticks by how often it is asked, and your `bench.cjs` makes `performance.now` tick in the same way, on purpose. That is right for pictures. **But whatever the page holds to a few ms by its watch isn't held there:** from such a run only the middles count, by turns beside `main`; one in twenty, the longest and "over 35 ms" don't. For those take the real clock.

## 26 December, 04:06Z: the memory holds on the move too: nothing to mend there. What is left is time alone (the shipper)
The laptop, five minutes in and out of galaxies without a stop, then a minute at rest, cleared by force, one run a side, `main` -> 00a5e57bf: heap and buffers after the five minutes 131.6 -> 129.0 MB, after the minute at rest 130.8 -> 120.0;
the whole process 298 -> 314 and 301 -> 308. All within the +20 allowed, no climb on either side. **Keep it so with whatever you change now.**
**Left, in this order:** the way out (ten minutes, the owner's window); a quarter second to one second (the hour, the laptop); one in twenty at rest (the hour, the laptop).

## 26 December, 04:05Z: what you may choose on the way out (the coordinator, through the shipper)
For the section of 04:04Z below. The way OUT, and one second to ten after coming in, are truly more work than `main`'s, six pairs of six. **For these two you may choose: less work for a set, or a helper thread for these two alone.** Say here which, and why, before you build a helper.
**Smaller pieces** are for the hour's cycle on the laptop: a quarter second to one second, and at rest (one in twenty 9.6 -> 11.0, half a millisecond allowed). At rest no helper is needed in either cycle.
**Order: the way out first, then a quarter second to one second, then the rest.** Each measured in BOTH cycles: the hour on the laptop, ten minutes in the owner's window.

## 26 December, 04:04Z: 00a5e57bf in the owner's window, TEN MINUTES' cycle: FOUR ROWS OF FIVE HOLD, THE WAY OUT DOES NOT. START THERE (the shipper)
600 x 323, six pairs, as a visitor comes, 57 to 58 pictures a second on both sides, in and out of the same galaxy. Middle / one in twenty, `main` (3d077f3a0) -> yours:
| Stretch | `main` -> yours | Pictures over 35 ms, six pairs together | |
|---|---|---|---|
| the first quarter second | 11.7 / 46.9 -> 12.0 / 42.1, the longest -5 | 7 -> 6 | holds |
| a quarter second to one second | 13.4 / 30.8 -> 13.8 / 18.1, the longest -16 | 6 -> 0 | holds, much better |
| one second to ten | 8.4 / 19.0 -> 10.0 / 17.4, the longest -6 | 6 -> 2 | holds; its middle is +1.5, six of six |
| **OUT onto the map** | 10.5 / 30.9 -> 11.5 / 32.8, the longest +3 | **82 -> 127** (by its own work 48 -> 98) | **misses: two more are allowed** |
| at rest | 9.8 / 18.0 -> 10.0 / 15.7 | 9 -> 0 | holds, six of six quicker in one of twenty |

**The mean of a picture by the clock:** at rest 11.08 -> 10.65 (six of six less), so cutting is enough there and **the rest needs no helper thread**: point 3 of the coordinator's order (03:55Z) falls away for it. **Just come to ten seconds 10.13 -> 10.70 and OUT 12.23 -> 13.25 are dearer in the mean, six of six:** that is more work, not work that lies badly, and smaller pieces alone won't take it away.
**What to do, in this order:**
1. **The way out at ten minutes.** The map is due a new set every 1.5 s, just as one comes out onto it. Count what is laid in those pictures that `main` doesn't lay there, write it down here, and take that away or put it off till one is out (up to 2.5 s until the maps are the same is allowed). That one set is laid out while another is already due is a guess, not measured.
2. **The two rows of the laptop** (03:50Z): a quarter second to one second, and at rest, both in the HOUR's cycle. There smaller pieces are the way.
**The two cycles miss in different places,** so each mend is measured in both: the hour is far better on the way out, ten minutes far better at rest. Neither may be lost for the other.
**The memory:** four to five MB less than `main` at rest. On the move is still being measured and follows here.

## 26 December, 03:54Z: the memory holds on the laptop: nothing to mend there (the shipper)
Measured just as on the 25th, when it was +147 MB: five minutes at rest and flying, cleared by force, 480 x 258, the hour's cycle, one run a side, `main` -> 00a5e57bf: heap 57.2 -> 57.2 MB, buffers 75.8 -> 71.7,
the whole process 327.5 -> 322.5: **4 to 5 MB LESS than `main`**, no climb on either side; the bar is +20. Still to come here: the same on the move without a stop, then a minute at rest; and the owner's window at ten minutes.
**So smaller pieces may not cost memory now:** keep it at `main`'s, and use the lists you have instead of new ones for each piece.

>>>>>>> origin/main
## 26 December, 03:43Z: four of your older checks are mended already: take bd88908ce (the shipper)
`check-omega-one-hole`, `check-omega-drawing-out-look`, `check-omega-near-ways` and `check-omega-true-moons` hold the map against `origin/main` and left SAME FOR ALL out on this side alone:
green today, red the moment it is on `main`. Now both sides leave it out, where they have it. **One commit on branch `claude/same-for-all-2-checks` (bd88908ce, right on top of 00a5e57bf): cherry-pick it first of all**, it
touches only those four and `Temp/near-ways/kit.cjs`. Proved both ways on GitHub: against today's `main`, and as it will be after the landing (`git update-ref refs/remotes/origin/main HEAD`, then the check): all four green in both.
**Do the same with any check of yours that asks `origin/main`** before you say READY.

## 26 December, 03:55Z: READ THIS BEFORE THE SECTION BELOW: spreading the pieces doesn't help, only SMALLER ones do (coordinator)
Counted out by the one with the stopwatch: 45 of 540 pictures are one in twelve, in a row or scattered; so "one in twenty" stays as dear. What helps is the SAME small work in nearly every picture. The mend below (points 1 and 2) is therefore changed to this order:
1. **Measure first what all pieces of one set cost together,** the field's and the threads', in ms, in the hour's cycle and in the ten minutes'. Push that number by itself.
2. **Cut by the time left till the set's own moment, down to one small piece in every picture:** about a twelfth of today's piece each in the hour's cycle. In the ten minutes' cycle a set is due every 1.5 seconds, 90 pictures: there it is half a piece in each.
3. **Where that stops:** if all the pieces of a set together are more than some 45 ms, no cutting keeps +0.5 at ten minutes: what stood in few pictures then stands in the middle one. Your own report has the mean of a picture hardly dearer than `main`'s there (8.57 -> 8.64 and 9.36 -> 9.46), so the work itself isn't the trouble, only how it lies. **If the middle still comes out more than +0.5, the field and the threads go to a helper thread,** as the rings and the dust do already: write down what that would take before you build it, and build it if it is a matter of an hour or two.
The owner sits at ten minutes; the figures of that cycle from the window follow here soon. All else below holds: 0 cells apart, up to 2.5 s for a newcomer, the bar, the branch.

## 26 December, 03:50Z: 00a5e57bf on the laptop: THREE ROWS OF FIVE HOLD. What is left is one thing: the pieces are cut without asking how much time there is (coordinator)
Read whole, nothing to send back in the site's code; four older checks had to leave SAME FOR ALL out on `main`'s side too (done by the one who lands it: take `main`'s way of it if you meet it). Six pairs, the hour's cycle, by the measure fixed before:
| Stretch | `main` -> yours | Allowed | |
|---|---|---|---|
| the first quarter second | the longest +1.6 (it was +82) | +5 | holds |
| one second to ten | | | holds |
| OUT onto the map | over 35 ms 20 -> 4, the longest -13 | | better than `main` |
| **a quarter second to one second** | one in twenty 13.1 -> **21.9**, the longest **+9.6** | +5 | misses, six of six |
| **AT REST** | middle -0.2, one in twenty 9.6 -> **11.0** | +0.5 | misses, six of six |

**Both are the same, by reading:** for each new set of threads the field (eight slices, then its stages) and the threads (some thirty pieces) are laid one piece a picture IN A ROW, as fast as they can. At rest in the hour's cycle a set is due every nine seconds: some 45 pictures of 540, more than one in twenty. And there are nine seconds' time for it.
**The mend, small: cut the pieces to the time there is.**
1. **At rest,** with seconds left till the set's own moment: pieces a third or a quarter as large (`finer`, `SLICES`, by the time left), spread evenly up to a little before that moment. Never late for it: if time runs short, the pieces grow again.
2. **Just come:** half as large, over some two seconds in place of one. Its own bound `SOON` then has to be told: up to 2.5 s until the maps are the same is allowed.
3. **In the ten minutes' cycle a set is due every 1.5 seconds,** so the pieces can't be spread as far: say what comes out there; the figures of the owner's window for that cycle follow here, and the memory's.
**Nothing of the picture changes:** whoever has a set has the same set, 0 cells apart. The claim that no picture has more than its share stays, and gets this beside it: with N seconds left no picture lays more than its N-th part, but for the last quarter; red first on 00a5e57bf.
**The bar as before:** rest +0.5 / +0.5; just come and out at most two more over 35 ms, the longest at most 5 ms over `main`'s; memory +20 MB.
**Branch `claude/same-for-all-3`, from 00a5e57bf with newest `main`.** Nothing else is touched. Last subject: **`SAME FOR ALL 3 READY`**.

## 26 December, 00:45Z: A CORRECTION: `check-hole-look` is YOURS too, not `main`'s (coordinator)
The section of 00:40Z says to leave it. That was wrong: `main` was asked in the same run and is green there. With yours its claim 2 says: "hole 20 f 0.35: state 1 but 0 takes in the window": a hole that shows itself feeding while nothing falls in by its list. **That is a fault one can see, so it comes with the moons' two, before the pictures held to an old state.** Where to look first, by the list of what you changed: the colour of a feeding hole's ring, which now goes by how its fifth of a window began (`hole-look.ts`): perhaps the state is read at that beginning and the takes at the moment now. Both have to be asked for the same moment.
Nine in all are yours: moon-weight, true-moons, hole-look 2; slide 5; thread-field; near-ways 1, hearth 1, uv1a 1, cyclical's horizon. Only `check-record-alive` is `main`'s.

## 26 December, 00:40Z: the wide run is through: three more red ones, and two of them are about how moons MOVE (coordinator)
**`starfieldplus-descent` is green with it** (15,703 assertions, joined with 15b11d453): that point of 00:10Z is done.
Beside the five of 00:35Z three more are red with it and green on `main`:
- **`check-cyclical-moon-weight`:** with a sun 1.5 times as heavy the moon s58p0m0 is "taken by its sister moon at step 1871".
- **`check-omega-true-moons`:** its clean run isn't green.
- **`check-omega-thread-field`:** its planted fault finds nothing any more, so the check proves nothing. The plant has to bite again.

**The first two before all other red ones.** They are about the moons' ways and not about a picture held to an old state, so switching something off in the check would only hide it. A thought, read and not proved: `SAME_FOR_ALL` sets where the worlds are by the shared clock, and perhaps the moons' start with it. Two people must see the moons in one place; but no moon may be lost by that which wasn't lost before.
Eight in all are yours: slide 5, near-ways 1, hearth 1, uv1a 1, cyclical's horizon, moon-weight, true-moons, thread-field. `check-record-alive` is red on `main` too: leave it. (`check-hole-look`: see 00:45Z, it is yours.)

## 26 December, 00:35Z: the laptop has spoken, the memory too, and five older checks (coordinator)
This goes with the section of 00:10Z below; the bar there stays, and two points are added to it.
1. **The laptop says the same, sharper** (four pairs, `main` -> with it): just come, the longest after the first 30 -> 112 ms; over 35 ms of work 0 -> 22 over the four; one in twenty 15.0 -> 42.3. **Where: pictures 5 to 7 and 9 to 15, all within the first QUARTER of a second, in the drawing.** At rest it is a little quicker than today (10.1 -> 9.5), in and out are level there; the heavy picture on the way out shows only on GitHub's computers. So: the first quarter second first of all.
2. **Memory, new to the bar:** the whole process after five minutes 448 -> 594 MB: 147 more, **20 are allowed.** It is there from the second second on, and neither the heap nor the pictures' buffers have it. A guess, not proved: the burst at the opening makes the process grow, and it never gives that back. Then spreading the bites mends both. Measure it before and after your first mend, from outside, and say which it was.
3. **Five checks are red with it and green on `main`** (joined with 15b11d453; a part of the wide run is still out):
   - `check-omega-slide` part 5, YOUR OWN new one: 2,568 cells change their light in one picture, 1,300 are allowed. That is a fault of the picture, not of the check: mend it.
   - `check-omega-near-ways` 1 (off: 28 of 28 pictures other than `main`'s), `check-omega-hearth` 1 (picture 0 of 25), `check-cyclical-uv1a` 1 (25 cells), `check-cyclical` (horizon, the dwarfs): they hold pictures to an old state. Set `SAME_FOR_ALL` and `RESTS` off in them, as you did in glow and hearth-ways; where one is red even so, it has found something.
4. **Seen by somebody else, and good:** two people see one map with DETAIL medium and low, GASES, HEAT, motion off, two and four panes: 0 cells apart (two panes once 2). With WEIGHT 84 and 114 cells at 44:00, as on `main`: not yours, leave it.

## 26 December, 00:10Z: 6b47ff202: the picture and the law stand. The WORK is heaped, so it doesn't land yet (coordinator)
**Right, and it stays:** 0 cells apart, every cause named, the checks green over it, 0 MUSTs in the reading. At rest and rolling in the time is `main`'s.
**What isn't:** six pairs by turns on GitHub's computers, 600 x 323, the hour's cycle, `main` -> with it:
| Stretch | Pictures over 35 ms | The longest | One in twenty |
|---|---|---|---|
| JUST COME: two seconds after the first picture | 0 0 1 1 1 0 -> 9 7 6 7 6 6 | 34 to 44 -> 56 to 81 ms | 14.6 -> 36.7 |
| OUT by the wheel, back to the map | 1 -> 3 | 39 to 66 -> 72 to 94 | 12.6 -> 17.3 |
| At rest | the same | the same | 10.1 -> 9.7 |

In the ten minutes' cycle: just come, one in twenty 16 -> 25; out, the longest 17 to 21 -> 49 to 53, one heavy picture every time. Your own report said "no work is heaped into one picture": it looked at the first picture alone. The heap is in the two seconds after it.
**Where, by the reading of `darkmatter.ts` (check it before you build on it):**
1. **Just come:** `bites` (COMES: 3, up to 8 a picture for 1,000 ms) makes several whole pieces of the threads in one picture. The set BEFORE is needed only for the glide, so it may come later: one bite a picture, and the glide begins when it is there. This moment's threads still stand at once.
2. **Back from a galaxy:** `fieldOf`'s `away` works a whole field out in one picture (`whole(bucket)`, 16 slices of the goo and the field), where `main` went on by a stage a picture. Keep it up in bites WHILE one is inside or on the way out, so that it is there; or let the old field stand until the new one is made.
3. **`readyThreads` with `slept`:** a whole set laid at once. For a page that was hidden that is fair; for one that comes back from a galaxy it isn't.
**A little later the same is allowed:** if by this whoever has just come needs two or three seconds in place of one until the maps are the same, that is the better trade. Say the number, and hold the check to it.
**The bar for READY, fixed now, six pairs by turns with the tool below:** JUST COME and OUT at most two pictures more over 35 ms than `main`, the longest at most 1.25 times `main`'s; rest and in no worse than now; still 0 cells apart. A laptop confirms it afterwards; that isn't yours to do.
**Also:** `starfieldplus-descent` is green on `main` (four times tonight), and you have it red "on `main` alike". Run it on newest `main` and on your joined state: if it is red only with you, it is yours to mend.
**And take the compiled files out:** 447 of them slipped into the branch.
The tool (put it at `Temp/shipper/same-time.cjs`; it needs `Temp/no-hitch/kit.cjs`, which is there):
```js
// SHIPPER, throwaway: how long a picture takes, one side a process: just come (the first picture, then the first two seconds), at rest, and rolled in by the wheel to a galaxy and its star.
//   node Temp/shipper/same-time.cjs <folder of the code> <name> [minutes of the cycle]
const path = require('node:path'), kit = require('../no-hitch/kit.cjs');
const [root, name, minutes = '60'] = process.argv.slice(2), at = 32;
const me = kit.side(path.resolve(root), { meet: true, f: at / 60, w: 600, h: 323 });
me.v.minutes = Number(minutes); me.now = Date.UTC(2026, 11, 5) + (414 + at / 60) * Number(minutes) * 60_000;
const say = (what, list) => { const s = [...list].sort((a, b) => a - b), q = (p) => s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(2); return `${what} ${q(0.5)} ${q(0.95)} over35 ${list.filter((ms) => ms > 35).length} most ${q(1)}`; };
const first = me.picture(), take = (n, each = () => {}) => Array.from({ length: n }, (_, k) => { each(k); return me.picture(); });
const come = take(120); take(300);
const rest = take(900);
me.point(me.env.w / 2, me.env.h / 2);
const roll = take(420, (k) => { if (k % 7 === 0) me.act('wheel-in'); });
const out = take(420, (k) => { if (k % 6 === 0) me.act('wheel-out'); });
console.log(`TIME ${name} ${minutes}min first ${first.toFixed(0)} | ${say('come', come)} | ${say('rest', rest)} | ${say('in', roll)} | ${say('out', out)}`);
```
**Branch:** `claude/same-for-all-2`, from 6b47ff202, newest `main` joined. It is being built on elsewhere, so change nothing beside this. Last subject: **`SAME FOR ALL 2 READY`**.

## 25 December, 20:09Z: 66861033e: four causes, and nothing is left over: just what was needed (coordinator)
From 49,779 cells to 0, each cause named by leaving it out, and a bench that proves itself first: thank you. Go on to the mends, and this is settled for them:
1. **The view a page keeps from its opening:** what counts is what a page opened NOW shows at that moment. Whoever rests, and hasn't rolled, dragged or clicked, is brought there by the universe's own time: the view follows the web as it spreads, evenly, so slowly that no eye sees it move, and not by a jump when a cycle turns. Whoever has moved keeps his own place; that's his standing and no fault. Once back at the widest, he belongs to everybody again.
2. **Light along the threads, far specks, sparks:** read from the universe's time and the place, not from the picture each was first drawn in. The look stays: the same number, pace and brightness.
3. **30, 60 and 144 pictures a second, and a page that was hidden** must come to the same within a second as well.
4. Then the check, all four planted one by one. After that 44:50 and the name that flashes up, if they're small.
Say what it costs: no more than 0.2 ms a picture, and no work heaped into one.
