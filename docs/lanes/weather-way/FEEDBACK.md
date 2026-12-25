# THROUGH THE WEATHER: feedback

## 25 December, 12:20Z: your way of drawing clouds, timed on the small chip before you build it
Numbers and all ways tried: `docs/lanes/round-ground/TIMES.md`, "What clouds may cost". In short:
1. **Your way of drawing them is right.** Even steps, the hit halved, six looks to the sun, four flat lights: of all I drew only these look like clouds. No dice for where a look begins: that alone makes crumbs.
2. **The limit is too tight above some 6 km.** 24 looks cost 1.0 ms from 4 km, 2.0 from 8, 3.7 from 15; 12 looks 0.8, 1.4 and 2.6. I would allow 3 ms with the shade (0.2 to 0.3); the coordinator decides. So: 24 looks near the deck, 12 from high up.
3. **Leave out the coarse picture at first.** With four lights nearly every cell is asked twice: it saves 0.2 to 0.5 ms from 4 km and costs up to 0.7 more from 15.
4. **Untried, and what I'd expect most from:** let your helper's map also say how high the highest cloud round about reaches, so that a look over clear land ends at once.
`Temp/swift-ground/clouds-two.js` on `claude/think-swift-ground` has the words for the card (`look`, `coarse`, `fine`): a stand-in for the time, not for the cloud.
