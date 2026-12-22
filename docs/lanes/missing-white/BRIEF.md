# THE MISSING WHITE, then the two FOLLOW films

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). OMEGA is its universe backdrop. EYE WORLDS shipped as 863be9ae on 2026-12-22; its tools are in `Temp/missing-white/` (they need `Temp/terrain-bake2/loader.cjs`, which is in the repo).

# Piece 1: THE MISSING WHITE (its own push; NO PUSH BEFORE LUKE'S ANSWER)
THE FAULT, live today. `app/theme/tokens.css` says `--dye-white: #ffffff` and `--dye-black: #000000`. The build shortens them: the live stylesheet serves `--dye-white:#fff;--dye-black:#000` (read from debaser.site 2026-12-22). `pixelFromHex` (`app/lib/backdrops/engine.ts`, about line 132) reads only six digits, so `readPalette` (`app/components/backdrops/CanvasBackdrop.tsx`, about line 51) drops both, and no background ever gets a white or a black.
- `dye(palette, name)` falls back to WHITE for a missing dye: right for white by luck, WRONG for black.
- `dyeOf` in `starfieldplus/terrain/palette.ts` and `dye` in `terrain/atmosphere.ts` fall back to 0: white becomes black. So every rocky world's two sunlit tones and its snow are too dark. MEASURED in a browser on an EYE world only (sand's lit tone #251b16 where #f0b58e is meant); the rest is read from the code.
THE MEND: `pixelFromHex` also reads `#rgb`. In the same push take the EYE-only stand-in out: `huedPaletteOf`'s `given`/`palette` lines, and claim WHITE with plant 17 in `Temp/check-terrain-eye.cjs`.
THE CHECK (new): the BUILT stylesheet's colours come through: every name in engine.ts's DYES, minified as the build does it (lightningcss is installed) or read from `.next` after a build, gives the pixel `themes.ts`'s DYES has. Red without the mend.
WATCH: black arrives for the first time too. Look at every use of the two names before and after: `seeing/layers.ts` (3, falls back to white), `cyclical/home-arrival.ts` (`dye(palette, 'black')` is white today), the colour sets that name white or black. A pinned picture that moves: say which and why, never re-pin unread. `Temp/terrain-eye-others.json` should NOT move (its palette always had white): if it does, stop.
FIRST, FOR LUKE (he decides, it changes every rocky world he knows): before and after from a REAL browser to the coordinator: two rocky worlds by day from orbit, one on the ground with snow, one other background that uses the white. An EYE world is brighter by day than its rocky neighbours until this ships.
HOW: `Temp/missing-white/eye-look-2.cjs` flies a real browser to a chosen world on GitHub's computers and keeps pictures (it patches files, so it refuses to run anywhere else). Good trick for a true before/after: in that throwaway copy only, let `backdrop.worker.ts` drop white and black from `message.palette` (lines about 116 and 131) while a flag on globalThis is set, and flip the flag from the drive: the same world, the same moment, seconds apart. The site draws the ground with engine.ts's 26 dyes only, never all of themes.ts's.

# Piece 2: THE TWO FOLLOW FILMS (after piece 1; no change to the site)
FOLLOW skips every planet whose nearest pass is under 4.8 sun radii (`starfieldplus/keys.ts` 'follow', `flights.ts` FOLLOW_SKIM_SIZE 3 x 1.6), so all EYE worlds, always the innermost. It came with eea5db5e (2026-12-11). Reason 1, the sun drawn 3 times too big, is gone. Reason 2 holds: they go round at 0.49 to 0.82 rad/s and the view turns at most 0.45 (`DAY_TURN`, flights.ts), so it falls behind.
Films, about 12 s each, at the speed OMEGA opens at, in an ORDINARY galaxy (Luke has HOME switched off): (a) FOLLOW goes there and the view keeps up, stars turning behind (the coordinator's and my pick: the eye stays in sight); (b) it goes there and falls behind, showing the dark side in turn. The ~450 other skipped inner planets stay skipped. Luke picks; then it is a small push.
SAY WITH THEM how a visitor comes across one in an ordinary galaxy. Known: a click on it and rolling in over it both work once at its system (check-terrain-eye, REACH, HOME's six at 6 moments each). NOT known: how many an ordinary galaxy has, and whether anything points to them.

# Learnt the hard way
- Many checks plant faults by exact source text: `const next = ...`, `const gx = ...`, `const deck = ...` in globe.ts and planet.ts must stay word for word.
- Fleet logs with the same first 60 letters overwrite each other: start each command with its own `echo NAME &&`. `--keep` files come down with `gh run download <run>`.

# LUKE'S ANSWER, 2026-12-22 (it wins over what stands above)
Shown the four pictures and asked "Can the brighter land go live, with snow kept a little softer than white?", he chose: "Yes, softer snow".
- The mend ships as pictured, for land, orbit and the other backgrounds, SAND's oil too.
- SNOW is held a little below white, because he has poor eyesight and picture 3's ground is nearly a flat white screen. Close up most (about 0.8 of white's light), less from orbit, where snow should still read as white beside clouds. Hold it by a slightly deeper, cooler tone and not by plain dimming, which goes grey (that is today's fault). Its lit and shaded sides must be easy to tell apart.
- A claim in the check: sunlit snow filling the screen near the ground stays under that light. Seen red without it.
- One more pair of pictures of the snow, near and from orbit, in this folder. He needn't be asked again: the coordinator looks and ships.
