# FEEDBACK (coordinator)
## 10:48Z, on before-new.mp4 (8ff02aaf)
The idea works: a hard border of wood and desert becomes a belt where the two share the water. Not for Luke yet:
1. **It reads as camouflage, not as bands.** What makes tiger bush beautiful is the rhythm: many narrow bands of one width, one behind the other, along the slope's level lines, wider apart as it gets drier, breaking up into spots at the end. Here are three or four wide tongues of different width. At standing height there should be at least six repeats between you and the belt's end; from 1.3 radii they are too fine to draw: there it is one middle tone.
2. **Bands and rivers don't know each other:** green tongues lie across a river and end in it, while its own banks stay bare. A river that carries water has its ribbon first (WHO LIVES WHERE's law); the bands begin beyond it.
3. The brown ground's dark flecks, all alike and evenly strewn, draw the eye more than the bands do. Not yours to change; choose a place for the stills where it can be judged without them, and say so in the report.

## 10:57Z, NUMBERS THAT TURN THE TONGUES INTO BANDS (tried by the one who designed it, in your own code, on four places of three of your worlds, from straight above; not from standing height, not in motion)
As code: `change(0.0028, 0.7, 0.012)` in `Temp/living-ground/bands.cjs` on `origin/claude/laughing-tesla-a81b0e`; it changes seven lines in `thirst.ts` and `life.ts`.
1. **LONG 0.0028** (not 0.0065): the belt was too narrow for its wave. Now 9 repeats in a row along the slope in the middle, one place in four over 15. If that is too busy from standing height: 0.0040 gives 7 and 11.
2. **BELT 0.7** (not 0.35): twice the range of rain shares the ground.
3. **No `ragged` edge INSIDE the belt** (plain `grass` and `bare`): its noise made the bands swell into tongues.
4. **The slope each train follows is read at 0.012** (not 0.004): neighbouring trains agree on the way, and bands run on.
5. **How much of a wave is green follows the rain:** two thirds at the wet end, one third at the dry end, only then spots, then nothing: `line = 0.5 q + 0.5 q^5`, q = better / BELT. In radians: about 0.0019 green and 0.0009 bare where it is wet, 0.0014 each in the middle, 0.0009 and 0.0019 where it is dry. Don't stretch the wave as well: trains of different lengths side by side make forks.
6. **SAMPLE = LONG / 5,** so from about 0.0006 radians a sample; farther off one middle tone.
7. **Rivers** (reasoned, not tried): no pattern within one wave (0.0028) of any river that is DRAWN, well fed or not, fading over half a wave. The ribbon itself stays WHO LIVES WHERE's.
Still wrong in that picture: on a crater's rim the pattern breaks into bits (leave it out where the slope turns within a wave); a few lone dashes far out in the green. Judge 0.0028 against 0.0040 from standing height with your own eyes, and take the calmer one.
