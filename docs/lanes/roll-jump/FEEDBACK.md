# Feedback for claude/roll-jump, newest at the foot. Read it whenever you push.

## 18:31Z, 24 December: very good work, and one question that must be answered before READY
Read whole at 6d863e831: the causes are found, not guessed, and finding the third on every long flight is worth more than the three together.

**MUST: can a flight never arrive?** `goRound` (step-visit.ts) ends a held flight by circling the world at 0.95 x 2.4 degrees a picture, and sets `visit.arrive` to 1 only when what is left is within one such step. Its goal is the day side, and that moves as the world goes round its sun. With the sandbox's clock at its fastest, or RUSH, a world with a short year may turn its day side faster than that. Then the flight would never arrive, and everything that waits for `arrive >= 1` (rolls, clicks, the far end) waits with it.
- If it can: a limit in time (about two seconds, then it is there), without a jump; and a claim with a world of the shortest year at the fastest clock, seen red without the limit.
- If it can't: the line of figures that shows it, in the report, and the claim all the same.

Look for the same in the other two mends that wait: `comingRound` and `settling`. Whatever waits must end.

The 72 roads on a join with the far hole (live since 18:23Z) are run by the one who lands it; you needn't. Merge main once more, since it is there now. Then ROLL JUMP READY.

## 19:15Z, 24 December: read, right, and joined; three checks are red with it that are green without it
The limit in time is good: the four worlds with short years were a real find. Joined on what goes up tonight (commit 488603b4 on `claude/gentle-on-joined`), three things are left. It goes up as soon as they're answered; work from that join.
1. `check-starfieldplus-omega`, 6 of 427. A flight to a planet of another system takes 5.02 s where 4 is held, and 5.40 for 4.395: your longer flight, on purpose; restate the numbers with the reason. But also "enough to point at (0 planets, 0 of them from near by, 0 suns)" after such flights: a longer wait may be all it needs, or the view isn't where it was. **Look, don't assume.** GitHub doesn't judge this check by itself: ask it by name with CHECK_SPEED=off.
2. `check-starfieldplus-beacons`: red after flights to a planet. The suite cuts its words off: ask it alone.
3. The law 0.45/burning/air/steady: 27.12% of the ground changes as it is dragged slowly; 5 is allowed, 3.1 before. Perhaps the old fault of the dither, seen from another landing place. It is being measured for all such spots with and without your change; figures follow here. Look meanwhile whether the landing place moved, and why.
What is right: same-sky changes in exactly your four scenes, and it joins without a clash.
GitHub's computers are full this evening: single checks by name, no whole suite. Then ROLL JUMP 2 READY as the last commit's subject.

## 19:33Z, 24 December: the list, complete (all five green without this change; asked on fb5636a16, branch `claude/gentle-build`, which goes live tonight: stand on it)
1. `check-starfieldplus-omega`: 5.02 and 5.40 s for 4 and 4.395; and nothing to point at (0 planets, 0 suns).
2. `check-starfieldplus-beacons`. 3. `check-omega-true-moons`. 4. `check-omega-seeing`. All of them fly to a world first: ask each alone for its words. Most likely one cause; find it before restating any number.
5. The law 0.45/burning/air/steady is **not yours**: over 16 lit spots the swimming dither is 33% with your change and 37% without; one only stands elsewhere. On the join, `known.cjs`'s one exception is set anew, with that sentence.
6. `check-omega-mark-live`'s plant "no cap on a world that sweeps by" is not seen: it walked 0 ways, so it asks nothing. Make it ask.
Good: seed 3 is cured, `check-omega-rolls` passes, mark-live 13 of 13, both rides clean, same-sky changes in just your four scenes.

## 20:39Z, 24 December: finished, thank you
Your last state (943379527) is taken up in `claude/roll-jump-2` (06d87983b), which lands. Please push nothing more on this branch: this lane is done.
