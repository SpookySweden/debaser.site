# A cloud in three ways: report
**Not ready as a whole.** AFAR and BEFORE YOU are built, behind a switch that is off. ROUND YOU is not: the test the brief asks for first came out as a no, so I stopped there. Its look is in the engine, but the page can't yet keep it while one moves. Grains and wisps wait on it.

## The question that has to be answered (ROUND YOU)
Do three shells hold a move of a tenth of the cloud, 3 cells in the middling line and 8 for one line in ten? **No.** Ten places inside, 600 lines each (`node Temp/nebula-near/shells.cjs`):

| Kept as | all light, a move of 0.1 | all light, 0.01 | walls and threads alone, 0.1 | walls and threads alone, 0.03 |
|---|---|---|---|---|
| one sky | 52 (83) | 9.4 (19) | 22 (60) | 7.9 (28) |
| three shells | **30 (52)** | 6.5 (17) | 11 (34) | 4.0 (18) |
| four | 21 (31) | 4.4 (13) | 8.5 (21) | 3.1 (11) |
| five | 17 (24) | 3.6 (10) | 7.6 (18) | 2.8 (9) |

Why: inside, a third to a half of what is seen lies nearer than a quarter of the cloud. The haze has no edges, so nobody sees it out of place: the last two columns leave it out.

Which way?
1. **(What I would do) Measure walls and threads alone, take four shells, and make the near ones anew after every 3 in 100 of the way.** That comes close (3.1, and 11 where 8 are asked). It has to be shown first that a helper can keep up: today a sky round you takes it 4 to 6 seconds on a laptop, by the figures the film tool uses.
2. Let the graphics card look through the gas in each picture. It would hold any move. It is another kind of work, and what it shows may differ from one card to the next.
3. Leave ROUND YOU as it is today and switch on only BEFORE YOU.

## What is live behind the switch
`MET` in `app/lib/backdrops/starfieldplus/nebula/live.ts`; both are off, and off the page is as it was.
- **`near`: a cloud before you.** Its walls break into towers and spurs, its threads into finer ones, down to the size of a dot. It is kept in three depths that slide past each other, so what a near tower hid is there once it has gone by. The first cuts between the depths were sharp and tore the gas in black cracks; now gas near a cut belongs to both sides.
- **`near` also takes away the torn sliver.** The cause is now proved: it was the cloud's picture made during the flight to the star, 78 degrees round from where one then stood, and in a roll nothing new was asked for. Now it goes at once and one picture from the right side is asked for, even in a roll. With a helper two or three times slower than the laptop's no cloud is drawn until the sky round you comes, and that is still so.
- **`inside`: the look alone.** Haze, hidden suns, red, blue and brown-black dust, still kept as one sky. Good while one stands still; it smears as soon as one moves. Not to be switched on.

## Pictures (`docs/lanes/nebula-near/now/`)
- `three-rows.png`: the bench above, the engine itself in the middle, what the page lays from its kept pictures below (before you, the same moved by 0.09, round you). I could not tell from `three.png` where its third picture was taken, so bench and engine are shown side by side at three places of my own.
- `engine-in-and-out.mp4`, `engine-sheet.png`: ten seconds by the engine's law, every cell looked at anew, with the bench's own grains.
- `page-in-and-out.mp4` (16 s) and `page-slow-stopped-and-turned.mp4` (34 s, stopped inside and turned all the way round): the real page with `near` on.
- `sliver-today-and-new.png`: today above, new below. `others.png`: other clouds, today above, the law below.

## Checks
`node Temp/check-omega-nebula-near.cjs`, about 45 seconds. All nine lines hold, and eight planted faults were each seen red.

| Asked | Found |
|---|---|
| 1. Afar the same | 18 of 18 pictures dot for dot; against the old code 15 of 15 |
| 2. Full | longest empty gap 0.01 (0.1 allowed) |
| 3. Moves as a body | before you 1.7 cells, one line in ten 6.8: held. **Round you: not held, see above** |
| 4. No cut | the law itself: at most 1.54 times (1.6 allowed). **On the page: not held, and not today either.** On one flight, over 1.6 times: 8 places today, 9 new. The largest new one is a bright near piece leaving the picture. **The single bright cells were not held to a fifth:** the engine's film still has 497 to 394 |
| 5. Suns out | all out: black. One out: 29 of 8,000 lines get brighter by more than 5 in 100 |
| 6. What must stay | see below |

With `near` on, three claims of the clouds' own checks would turn red. They are green now, with the switch off:
- "The smoke before you is whole": 8 and 9 in 100 of its dots are loose, 6 allowed. Finer shapes are what was asked for, so this limit would have to change.
- "The first rough sky has the finished one's shape": 1 place of 96 is bare. It was 5 before I made the rough picture's towers the same as the fine one's.
- "No row is left behind while turning": one row of 11 cells counts as 55 in 100. No row is stale; the row is too short for the count.

Smother holds with the law on. The flight in holds with `near` (11.9 of 12). With `inside` it does not (63): near gas counts there, so passing a wall changes much at once. That claim would have to change with ROUND YOU.

`nebula-body/claims.cjs` says the same with `near` on as off: 2 of 5, the same three red.

The rest of the proof: `npm run verify` passes. Of the 137 checks the change could touch, the 26 that deal with the clouds or the sky they stand in were run, and 24 pass. Two are red, `check-cyclical-dive` and `check-starfieldplus`: both time themselves, and both are as red on untouched `main` on this rented computer (17.0 ms there, 16.3 here, 12 allowed). Judge them alone at home. **Most of the other 111 were not run.**

## What it costs
My guess beforehand: laying a cloud in depths takes about twice as long, so 3 to 5 ms more on a picture full of cloud. On the rented computer, which is **no verdict**, at 384 x 216 the middle picture is 0.2 to 0.8 ms slower; one in twenty at most 3 ms slower. The helper takes about as long as for today's picture; a finer one (700 dots, twice the work) is made only at rest and in pieces.

To be run at home, laptop alone, some ten minutes, all three windows:
`node Temp/NEBULAE/laptop.cjs -- ../nebula-near/speed.cjs`

## What isn't right, or not done
- ROUND YOU in shells, and grains and wisps on the page: not built.
- Down to a cell only from about 1.3 of the cloud's size outward, and only at rest. Nearer, and in a quick roll, dots are two to three cells wide.
- On a quick way in, a picture made from 1.7 sizes off can be up a little before the cloud takes 4.5 in 100 of the sky. The law is exact for where a picture was made, not for where one is by the time it shows.
- `inside` now begins at 50 in 100 of the sky and not 42. In the last hundredth before its edge a cloud jumps from 43 to 50, and what began there came as a cut.
- The bench's faults: near walls are a little less combed, and I made room for the towers where the look skips empty gas, which may have been the flicker of the shards (not proved). The dust wall that wipes past, the black in cold gas and the clearing without a sharp skin are as they were. They belong to ROUND YOU.
- A dying sun's shell and a blast do not change under the law, so they stay as they are. A dark cloud stays too: my still of one came out black, so I have not seen how it would look.
- As a cloud gives way to the sky round you there are level hairs for a few pictures. Today's page has them too; I left them alone.
- Not looked at in a browser. All films are the page's own code without one.
