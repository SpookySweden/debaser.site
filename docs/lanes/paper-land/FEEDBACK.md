# FEEDBACK for PAPER LAND (coordinator, 2026-12-23 03:14Z)

**Luke has seen two more styles as ideas for this one and says: "i like long shadows, keep working on strata im not sure about it yet."**
1. **Long shadows are a yes: after the base they come before everything else.** Each sheet throws its own outline on the sheets below, from the sun that is really there: by its height and direction at that hour, short at noon, long at morning and evening, reaching over several sheets when it is low. Fixed to the ground, soft-ended at most a cell or two, one clear cool tone (not black), and gone where the sun is down. The bench has a drawing of it: `longLight` in `terrain/ground-looks.ts` on the `claude/ground-styles*` branch, for the look; its light there is lowered by hand, yours is the true one. A world has most hours with a high sun: make the sheets' own steps tall enough to throw something at noon too.
   Steady: a shadow's edge moves with the sun, never with the camera, and doesn't crawl or flicker as sheets split.
2. **Strata (every sheet its own colour) is NOT decided. Don't build it in.** Only leave room: a sheet knows its number and its age, so that a colour by either can be tried later.
3. The first film: include one world at evening.

# 03:20Z: when the sun is down (Luke, of another film: "i think i still see some strong shadows after the sun is set tho, if those exist they should come from moonlight")
A sheet's shadow is as strong as the light it blocks: faint and long as the sun sinks into the haze, gone with its disc. Then dusk, soft light from the whole sky, nothing cast. Then a moon if one is up, by its phase and height, cool and dim, with shadows of its own; else starlight, nearly flat. `claude/second-suns-4` works out these lights; take them as a short list (direction, colour, strength), and until it is there, use the sun alone and no shadow at all once it has set.
