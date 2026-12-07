STATE: done

# TERRAIN-API-CLOUDS report (branch `claude/omega-api-clouds`)

Built `app/lib/backdrops/starfieldplus/terrain/clouds.ts` ("PORTABLE: CLOUDS") plus `Temp/check-terrain-clouds.cjs` and `Temp/terrain/mutate-clouds.cjs`. Nothing else touched. Nothing pushed to main.

## API as built
- `CloudGrid` = the brief's type plus optional `sunLon` (where the sun is over the planet's frame, default 0; the brief's `cloudAt(f, g, x, y, z, t, out)` has no sunLon argument, so the grid carries it as globe.ts's `sunLon` is used).
- `makeClouds(seed): CloudField`; `cloudAt(f,g,x,y,z,t,out)` -> `out.cover` (sigma units, >0 cloud, <0 clear), `out.storm` 0..1 (0 wherever cover <= 0), `out.base`, `out.top` (radii above ground; base ~0.005, thickness 0.006-0.018 growing with storm: constants `CLOUD_BASE`, `CLOUD_THICK`, tune to the air's height).
- `cloudDensity(f,g,x,y,z,h,t)`, `cloudShadow(f,g,x,y,z,lx,ly,lz,t)` (1 = clear; cover read where the sun's ray crosses the layer's middle), `rainAt(f,g,x,y,z,t)` (0 when storm <= 0.12).
- Wind: grid `east`/`north` are angular rates; one grid unit = `WIND_RATE` (0.002) rad of arc per second; east toward growing `atan2(z,x)`, north toward +y. No winds: zonal `-0.25*cos(3*lat)` (trades west, westerlies mid-latitude). East drift is weighted by cos(lat), north by cos(lat) too, so winds vanish at the poles (no pole seam).
- Method: cloud where warped 5-octave simplex stands above the level the grid's share leaves clear (logistic stand-in for the normal CDF); grid read bilinear, wrapping in longitude, fading to the row mean at the poles. Two copies carried along the wind for `DRIFT_PERIOD` = 600 s and cross-faded (flow map). Choice beyond the brief: 40 s first, but then a cloud did not travel at all (the pattern just oscillated); 600 s gives real travel for ten minutes, then a slow dissolve into the other copy, and shear streaks the clouds meanwhile.
- No allocation per call (module scratch typed arrays), no Math.random (the check makes it throw).

CYCLICAL / TERRAIN wiring:
```ts
const F = makeClouds(worldSeed);          // once per world
const g: CloudGrid = { ...weather, east: climate.east, north: climate.north, sunLon };
cloudAt(F, g, x, y, z, t, OUT);           // OUT = { cover: 0, storm: 0, base: 0, top: 0 }
if (OUT.cover > 0) { /* in cloud; dither the edge over cover in (-0.3, 0.3) */ }
```

## Check output (unplanted, on the gaming PC, Ryzen 5 3600, node 24)
```
SEED  same seed identical 600/600; another seed differs in cloud/clear at 43% of points
PURE  frozen grid and field, 1200 calls: nothing changed; Math.random never called
GRID  worst error 0.044 (4 runs: north 0.727-0.772 vs 0.75, south 0.238-0.294 vs 0.25)
STAY  largest change of cover in 1/60 s over 3200 samples: 0.0075 (bound 0.05)
WIND  east wind 0.6: shifted 14 samples east in 60 s (about 16 expected); north wind 12 (about 13); no winds, equator: -7 (about -7, west)
SEAM  sunAt 0: elsewhere up to 0.39035, date line/grid wrap up to 0.24718, poles 0.01691; sunAt 1.3 sunLon 0.4: 0.09901 / 0.05748 / 0.01792
BLOCKY 27061 cloud-edge crossings; 968 (3.6%) on the grid's cell lines
SHADOW shade vs cover read sunward 0.988, anti-sunward 0.630 (sun 30 degrees up)
RAIN  5000 points: 1104 stormy, 1192 with rain over 0.1; none anywhere storm or cloud is 0
DENSITY largest step between neighbours in 400 slices of the layer 0.0116; 75 points have a body
SPEED 20,000 cloudAt 34.5 ms (1.72 us each); 20,000 cloudShadow 62.6 ms (3.13 us each)
check-terrain-clouds: all claims held
```
Typecheck `npx tsc --noEmit -p .` through heavy-step: exit 0. `eslint` on clouds.ts through heavy-step: no output (clean; I did not see its exit code line).

## Plants (`Temp/terrain/mutate-clouds.cjs`, full output in `Temp/terrain/mutate-out.txt`): unplanted green, all 16 red
seed ignored; time ignored; grid ignored; longitude seam (columns clamped); pole seam (no fade); shadow cast away from sun; rain under clear sky; storm in clear sky; density above top; density step at base; grid read nearest-cell (blocky); Math.random; input mutated; carried against the wind; winds ignored; clouds race (time x600). Every one went red. No equivalent mutants dropped. Note: the nearest-cell plant is caught first by SEAM (its grid jumps show at the date line), not by BLOCKY; BLOCKY's own catch of it was not shown separately. The "input mutated" plant is caught by SEED's repeat-call equality (its mutation also changes results), before PURE's snapshot compare would see it.

## Not proved / questions for CYCLICAL-TERRAIN
- Nothing looked at on screen: no picture, no look at how it reads (cloud scale, 5 octaves at 3.2-68 per radius, the ten-minute dissolve, the base/top heights are my guesses; tune `FREQ`, `CLOUD_BASE`, `CLOUD_THICK`).
- WIND_RATE 0.002 is chosen so drift is slow from orbit; climate.ts's own units were not matched exactly (its `FASTEST` is 0.6).
- Pole seam is tested at a hair (1e-4 rad) from the pole only; the share claim is a loose 0.1 as briefed.
- Seam threshold is 2x the largest neighbour step elsewhere + 0.001; plants exceed it by 3-10x, a smaller real seam could slip by.
- SEAM: neighbours elsewhere at 2e-4 rad spacing differ by up to 0.39 (fine octaves reach 68 per radius): fine for pixels at orbit, but close up the finest octave steps quickly; the ground view will want its own LOD (fade octaves by footprint, as planet.ts does) - a question for TERRAIN T7.
- Shadow assumes sun above horizon: below, `mu` clamps to 0.1 (long slant), caller should also fade by sun height.
