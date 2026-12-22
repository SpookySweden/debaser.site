# LOOK AT IT: what a person would notice (FIRST PART: his three journeys; the rest is being filmed)

Seen on 2026-12-22 on `d681a91` with his setup (1920 x 1080, DETAIL HIGH, NATURAL, CYCLE 10, DOT SIZE 4, SIGNAL). The mock server hands the sky the same colours as the live site (`--dye-white:#fff`), so the missing white is in these pictures too.
A cell is one square of the sky: 4 screen pixels here.

| # | What you see | Picture | Number | Cause, as read in the code | Lane |
|---|---|---|---|---|---|
| 1 | After the turn, big galaxies hang round your planet and never go away: his own picture, made again | `films/J1-stay-through-the-turn.mp4`, `pictures/J1-stay-through-the-turn.jpg` | 25 cells long (about 100 pixels); 63 to 81 on the screen, every one over 4 cells | `starfieldplus/nightsky.ts` `skyHour`; `cyclical/dive.ts` `shareNow` answers Infinity once the cycle has turned, which `skyHour` holds at its last hour, where `grow` is 1.9 | none |
| 2 | The same at every other hour, smaller: at a star or a world the sky is full of galaxies you can make out | `pictures/J2-sky-close-up-*.jpg` | 13.7 cells in the long middle, 18 to 22 as it draws in; 50 to 90 over 4 cells | `nightsky.ts` `SMALL.most` (0.026) times `grow`. These are the painted small galaxies: `faraway.ts` never shrinks them | none |
| 3 | Ground in full sun is black, and turns bright green within seconds as the sun moves | `pictures/J3-temperate.jpg` (LOW, then STANDING STILL), `films/J3-temperate-still.mp4` | most of the land in view | the missing white: sunlit tones mixed toward 0 | `claude/missing-white` (READY, not on `main`) |
