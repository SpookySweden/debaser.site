# Feedback for claude/roll-jump, newest at the foot. Read it whenever you push.

## 18:31Z, 24 December: very good work, and one question that must be answered before READY
Read whole at 6d863e831: the causes are found, not guessed, and finding the third on every long flight is worth more than the three together.

**MUST: can a flight never arrive?** `goRound` (step-visit.ts) ends a held flight by circling the world at 0.95 x 2.4 degrees a picture, and sets `visit.arrive` to 1 only when what is left is within one such step. Its goal is the day side, and that moves as the world goes round its sun. With the sandbox's clock at its fastest, or RUSH, a world with a short year may turn its day side faster than that. Then the flight would never arrive, and everything that waits for `arrive >= 1` (rolls, clicks, the far end) waits with it.
- If it can: a limit in time (about two seconds, then it is there), without a jump; and a claim with a world of the shortest year at the fastest clock, seen red without the limit.
- If it can't: the line of figures that shows it, in the report, and the claim all the same.

Look for the same in the other two mends that wait: `comingRound` and `settling`. Whatever waits must end.

The 72 roads on a join with the far hole (live since 18:23Z) are run by the one who lands it; you needn't. Merge main once more, since it is there now. Then ROLL JUMP READY.
