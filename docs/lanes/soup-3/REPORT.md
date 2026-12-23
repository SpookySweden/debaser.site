# SOUP 3: the clearing, and the soup made ready to go live

Branch `claude/soup-3`, joined with `main`. Nothing is on `main`. The last commit turns the soup on, by itself (`SOUP.on`); without it the soup is off.

## Look at these
- `clearing-4.30-to-5.05.mp4`: the clearing, 25 seconds. `whole-soup.mp4`: all of it, 45 seconds. `from-inside.mp4`: the same from beside a star.
- `2-clearing.mp4` and `2-from-inside.mp4`: the clearing at the pace of an hour's cycle, then at ten minutes'. `2-clearing-space-standing-still.mp4`: without the drifting apart, to see what it adds.
- `still-1` to `still-4`: 4:43, 4:48, 4:52 and 4:54.
- `way-1.mp4`, `way-2.mp4`: the first round's two ways that weren't kept (a soft glow; dotted rings).

## What you'll see at 4:50 now
**On the map**
- From about 4:32 the gold ridges move onto the web's own threads. The rings of the sound stay on, faintly.
- From 4:39 the fog opens in holes and lanes. Thin fog goes out softly over a wide edge, thick fog has almost no lip, and it is brightest where many edges face each other.
- The light fills each hole pale gold, then turns orange, ember, and is gone. Dots of it fly off straight, every way, reddening as they go.
- Everything drifts apart, 1.25 times over the clearing, and comes to rest where today's web stands.
- The last fog is a red skin along the threads. The blue web comes up on the same threads, and from 4:58 it is today's web, dot for dot.

**From inside a galaxy**
- The near fog opens all round. Behind it the wall of fog runs away from you, gold, then ember, then gone, its pattern finer the farther off it is.
- Until now that sky was one flat brown glow. The whole soup is round you there now, and turning your head turns it.

## Choices for Luke
- **How far things drift apart:** 1.25 is my pick from still pictures. The true figure is about 1.4. I can't feel motion, so whether it reads as a zoom is for your eye. It is one number (`CLEARING.stretch`).
- **The gas sinking** toward the threads in the last seconds is very slight, because at 4:58 it must stand where today's web does. Going on sinking after that would be a piece of its own.

## The rest
- **The corner's clock:** a millionth of a second at 3:00, 20 millionths at 3:35, 3 minutes at 4:00, 33 years at 4:30, 380,000 years at 4:48.
- **Ways of seeing:** GASES shows a dim gold, because its filters pass one line of hydrogen. HEAT stays pale longer, because infrared still sees what looks orange to the eye. WEIGHT shows no soup, because light isn't weight: it is exactly as today.
- **Opened or jumped into:** a page opened in it has it from its first picture. A jump in SANDBOX brings it up dot by dot over a second or two. Running time back is smooth, and with motion off the one picture has it.
- **Past 100 times the pace** there is no soup, because it would be a white flash every turn.

## Words that don't quite tell the truth (none changed)
- THE MAP is the title from 1:12 to 4:48, all through the soup: it doesn't name what is on the screen.
- THE DARK AGES begins at 4:48, while the fog is still clearing until 4:58.
- GASES' line, GOLD HYDROGEN, TEAL OXYGEN, RED SULPHUR: there was no oxygen or sulphur yet, and none is shown.
- Before 3:00 the clock says `< 0.000001 SECONDS`. That is a new sign, not a new word: it would otherwise say 0.

## Proved, with the soup on unless said
- `npm run verify` passes.
- **Checks:** 145 of the 150 this can touch pass. Two fail the same way on `main` (`check-floating-player`, `check-starfieldplus-descent`). Two are speed limits that pass on a quiet machine (`check-starfieldplus`, `check-starfieldplus-grand`). One couldn't be judged (`check-build-trace`: it needs a fresh build). The whole suite wasn't run.
- **Switched off, nothing changes:** 1,604 pictures of STARFIELDPLUS and OMEGA are the same cell for cell as `main`.
- **Outside 3:00 to 4:58** 890 pictures are the same cell for cell with the soup on, so from 4:58 it is today's web.
- **Six checks were taught the new story**, because they held the old clock and a rainbow gone by 4:48. They keep the old facts while the soup is off.
- **The soup's own checks** (`Temp/SOUP-2/`): the last fog lies on the web's threads in three universes, the light only goes down and only reddens, jumps and rewinding are smooth. Most were seen to fail with a fault put in; the reddening and the odd-sizes ones were not.
- Two fresh reviews found four must-fix faults. All four are mended. The mends themselves were tested, not reviewed again.

## Not proved
- **Speed on a real machine.** On this one (slow, no graphics card) at DOT SIZE 4 the soup adds about 11 ms a picture at 3:09 and at 4:50, 6 ms while it bubbles, and 3 to 5 ms between. DETAIL below HIGH saves little at 4:50.
- **For the coordinator to time on the laptop**, DOT SIZE 4, 1920 by 1080: the map at 3:09, 3:34 and 4:50; from beside a star at 3:34 and 4:47.
- It was never run in a browser: the pictures come from the site's own engine.
- **From inside, at ten minutes a cycle,** close to half the picture swells and dims once within a second at about 4:37. It is once, not a flicker, and slower at an hour's pace.
