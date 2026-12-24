# SECOND SUNS 7: a glow only where the air makes one
Branch `claude/second-suns-7`, cut from the newest `main` (the evening sky lies there behind `EVENING.on` in `terrain/sunair.ts`, off). A small lane. The switch stays off.

**What is wrong.** Switched on, the evening is splendid: a real glow, orange haze with streaks, a red band after the sun has set. **But by day the whole blue sky turns lilac:** on a world with one sun and deep air, sun 60 degrees up, the sky's mean goes from 137/142/217 to 153/145/203, and it is seen at once. Already two hours before the sunset the far sky is mauve.

**The law.** Air takes the blue out of light by how much air the light has crossed. High sun: little air, the sky is blue, and round the sun there is only a narrow pale glow. Low sun: ten to forty times as much air, so the light that is left is orange, then red, and it fills the sky on the sun's side. So:
1. The glow's **strength, width and colour follow the length of the way through the air** (about 1 / sin of the sun's height, bent off near the horizon; the world's own depth of air multiplies it), not the sun's being there. From 25 degrees up it is a narrow pale one, a few of the sun's widths, and the open sky away from it is `main`'s, cell for cell beyond 30 degrees from the sun. From 25 down to 6 degrees it grows evenly; under 6 it is what it is today.
2. The far haze takes the glow's colour by the same number, never by day.
3. Each sun by its own height: a red one low and a white one high give one orange side and an otherwise blue sky.
4. Deep air makes evenings longer and redder, not noons lilac. Thin air: a small glow, black soon after.

**Luke's words** of an earlier film of it: "i like the sunset, i think i still see some strong shadows after the sun is set tho, if those exist they should come from moonlight". **So look at that too:** after each sunset, with no moon up, no shadow has an edge any more within the time the red band fades; with a moon up they are the moon's. If the ground that is live does otherwise, write where, and mend it only if it is one place.

## Look and prove
- Off: `main`, cell for cell (the check is there: 50 pictures).
- On: six worlds (deep, middling and thin air; one sun, two), sun at 80, 60, 40, 25, 12, 6, 2, -2, -6, -12 degrees, on the sun's side and with one's back to it, BEFORE beside NEW: look at them all at full size. Claims: at 60 degrees the mean of the sky away from the sun differs by no more than 2 of 255 from `main`'s; strength grows evenly and only downward (plant: today's glow by day); the evenings under 6 degrees as they are now, to 2 of 255.
- Its cost no more than it is now (2 to 14% over `main`'s): old against new in one run. `Temp/SECOND-SUNS/laptop.cjs` must turn the switch on for NEW.
- **Film for Luke,** 45 s, `-crf 16`, under 25 MB, BEFORE beside NEW, as visitors would see it (`READ` off): one world with LAND and sea, from noon through the afternoon to night, a moon up at the end; its hours sped up evenly. Stills first.

Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`, `docs/lanes/second-suns/REPORT-6.md`. Own machine; new files under `Temp/` with `git add -f`; checks a minute each, in a fresh clone before the end; never push `main`; no pull request; no database; no artwork by code. Red twice on one thing: last commit STOPPED. Report `docs/lanes/second-suns/REPORT-7.md`, short, what isn't right first. Last commit's subject starts with exactly **SECOND SUNS 7 READY**.
