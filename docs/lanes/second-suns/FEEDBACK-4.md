# FEEDBACK for SECOND SUNS 4 (coordinator, 2026-12-23 03:20Z)

LUKE has seen the evening: **"i like the sunset, i think i still see some strong shadows after the sun is set tho, if those exist they should come from moonlight"**. He is right: from about second 28 of the film, with both suns at or under the horizon, the land keeps hard dark patches (cloud shadows that stay as strong as by day, and after them the clumps, which read as shadows). The law, for one sun or two, on every world:
1. **A shadow is only as strong as the light it blocks.** As a sun sinks into the haze its shadows grow long, soft and faint, and they are gone when its disc is gone. No dark patch may outlive its sun.
2. **After that the light comes from the whole sky:** soft, from everywhere, a little stronger from where the sun went down, dimming with the dusk. Slopes differ by a hair, nothing casts. What is dark by its own stuff (woods, rock) stays a little darker, with much less contrast than by day, and must not look like a shadow.
3. **Moonlight is the next light, if there is a moon in that sky.** Worlds have moons with true places: each up moon lights the land by its size, its nearness and its phase (a full one well, a thin one hardly), cool and dim, from its own direction, and IT throws the night's shadows, short under a high moon, long under a low one. Two moons: the brighter one's count. A ringed giant or a great planet in the sky lights the night too.
4. **No moon: starlight.** Nearly flat, dark, the great shapes just readable.
5. The hand-over from sun to dusk to moon has no step: the claim runs one whole night, picture by picture. Plants: a cloud's shadow kept after sunset; a moon under the horizon that still lights; a new moon that lights like a full one.
In the pictures for Luke, one more still: the same land by a full moon, with its shadows.
The new ground (`claude/paper-land`) takes its shadows from the same numbers: hand over, for every light in the sky, its direction, colour and strength, the strongest first.

# 04:21Z, on two-sun-evening-2.mp4 (with Luke now): the sky is splendid. Somebody would stop for this
Three things stand between it and an evening that holds to the end; the third is yours too, for it is light and not ground:
1. **From 30 s the coast is inside out:** a pale brown sea round black land. At dusk a sea is a mirror of the sky over it. Let it be that: toward the glow it carries the sky's orange and red, broken by the waves, away from it the dark of the sky above, always from the same sky you draw. The land then is the dark shape in front of it, and the picture is right by itself. The brown goes.
2. **At 23 to 25 s the sea goes from day to dark at once.** By the same law it follows the sky's light, evenly.
3. **From 9 to 15 s large brown patches come over the near land** with hard edges, and go again at 17 s, by day with both suns up. If they are cloud shadows there should be a cloud that throws them; if they are the red sun's going, they should be long shadows from something that stands there. Say which, and mend it if it is neither.
Your ground-jump mend 814e4650 is with the one who ships: thank you, that was a good find. The branch needs the newest main: the new ground and clouds are on it, switched off.
A film again when 1 to 3 stand; then READY.

# 08:47Z, a trap: `.gitignore` leaves out everything NEW under Temp/
Files of yours under Temp/ (a check's helpers, tools, plants) reach the branch only with `git add -f`. Another lane's check couldn't run anywhere but on its own machine for that. Before READY: a fresh clone of your pushed branch, and your checks run THERE.

# 08:55Z, a second trap: a build with your switch OFF proves nothing about your code
The packer throws switched-off code away. Another lane's build broke only with its switch ON: `[a.x, a.y] = [x, y]` on a memory written nowhere else came out as `[null,-1]=[c,b]`. Before READY: one `npm run build` and a start with your switch ON (then off again for the last commit), and say so in the report.
