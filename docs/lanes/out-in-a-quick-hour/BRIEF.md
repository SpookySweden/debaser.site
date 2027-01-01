# OUT IN A QUICK HOUR: whoever rolls out at the edge gets out (brief, 26 December 2026; ahead of everything else)
Branch `claude/out-in-a-quick-hour` from the newest `main`. **Yours:** `app/lib/backdrops/cyclical/survey.ts`, a check of your own in `Temp/`, this folder. Nothing else.

**What is seen on today's page:** with CYCLE at 10 (an hour lasts ten minutes) one can't roll out from the map to the whole universe early in the hour, unless one rolls very fast.

**The cause,** reckoned with `main`'s own functions; it fits what two rides in a browser saw: `survey.ts`, `action`, lets a roll out only if `cam.z` and `camTo.z` are within `1.001 / spreadNow(cosmos)`. But the universe spreads: at CYCLE 10 by 1.0096 to 1.005 a second at minutes 5 to 14. A roll sends the camera to the edge as it is then (`zoomAbout` in `sim.ts`: `1 / k`); `floorCam` only ever holds it up to the edge and never takes it along as the edge moves out; so at the next roll it stands more than a thousandth inside.
| Rolls a second | Hour of 60 | Hour of 30 | **CYCLE 10** |
|---|---|---|---|
| 1 | out after 6 at the most | stuck until about minute 13 | **stuck until about minute 20 to 24** |
| 2 | after 2 | after 6 | **until 13 to 20** |
| 10 | at once | at once | at once |

**The law, not a bigger number:** whoever rolls out at the edge gets out, whatever the hour and the pace of the hand. "At the edge" goes by how wide the universe is NOW. Two ways: a camera that was sent to the edge counts as at the edge until it is rolled in, dragged or sent elsewhere; or whoever is nearer to the edge than half a notch (`ZOOM.step ** 0.5`) stands at it. Take the one that is true in every case below, and say why.
**All three places that ask it:** the roll out (`1.001 / spreadNow`, line 639), `whole` (182), `near <= 1.001` (311). In `sim.ts` (3018, 3020, 3130) it is asked at the roll itself, with that moment's width: right as it is. Look at the way in from the whole, the end of the hour and the names as well.

**Claim,** plain Node, red on `main` at 10: hours of 10, 30 and 60 minutes, at minutes 1, 5, 12, 20, 30 and 50, with half a roll, one, two and ten rolls a second, by the wheel and by the `-` key, EVEN WHEEL off and on: out with the second roll at the latest wherever the page lets one out at all. **And whoever does not want out stays in:** resting at the edge, a small roll in and out again beside it, a whole notch nearer. The check reads nothing that only a branch has.
**One look at the built page,** on the fleet: CYCLE 10, minute 3 of the ten, `main` beside yours; no jump in the picture as one goes.
It draws nothing new. **Push the moment the claim is green,** subject **OUT IN A QUICK HOUR READY;** the lander takes it from there. Nothing about speed.
