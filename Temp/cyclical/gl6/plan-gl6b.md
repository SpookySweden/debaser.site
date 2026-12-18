# GL6b: the picture spreads (GALAXY-LIFE 6.2, his Q5 "(a) You see it spread")

CYCLICAL, 2026-12-18. Card GL6 row 462. GL6a (the width line) is done. GL6c (the far light's colour, deepfield.ts) comes after.

## What Luke sees
- From minute 4:48 to minute 36, at any zoom, the galaxies drift apart on their own, each keeping its size. By minute 36 they are
  three times as far apart. From 36 to 51 they draw back together, easing to a stop at POINT B.
- The widest zoom opens with the spread: zoomed all the way out, the whole universe still fits (it tiles, as now). Galaxies
  look smaller against it, because they kept their size while space grew.
- From POINT B on (the shrink, the pinch, the next cycle showing through), everything is today's, dot for dot.

## The one idea
- Two zooms. `u` is the camera's own zoom (`root.cam.z`, what the wheel sets). It stays the SIZE zoom: ovals, hole discs, the
  smudge and shape thresholds, the lift's depth, the dive's STAND thresholds and the wheel's limits.
- `P = u * k(f)` is the PLACE zoom, where `k = spreadAt(f)`. It is `widthAt(f)` between `SPREAD_TO` and `STILL_FROM`, else 1.
  It is 1 at f 0.08, 3 at f 0.6 and 1 from f 0.85 on. P maps world to screen: the View's `s`, `dotAt`, the probes and hovers,
  `panBy`, the marks and the goo grid. The web is space, so it stretches with P.
- The wheel's floor is `1/k` instead of 1. HOME_CAM's "zoomed all the way out, go home" applies at the floor.
- `k` is smooth (a quarter sine out, then `ease` back), so there is no jump at the turn. Its slope at f 0.6 is 0 on both sides.

## Where (sim.ts unless named)
1. `spreadAt(f)` in cosmology.ts, beside `widthAt`: pure, plus a GL6 switch `SPREAD.on`. Off means k = 1 everywhere, for the
   rollback.
2. `viewAt(w, h, cam, k = 1)`: `s = base * cam.z * k`. The View keeps `z = cam.z` (the size zoom) and gains `k`. `free`, `whole`
   and `g` read P. renderPane passes the frame's k.
3. Sizes that read `view.s` take `view.s / view.k`: `discOf` callers (the hole's disc), the oval's half (`webOvalOf`) and the
   stars' cell size. Sizes that read `view.z` stay as they are.
4. Positions that read `cam.z` read `cam.z * k`: `dotAt`, `dotZoom`'s position use (split from its size use), `panBy` (already
   multiplies by `scaleAt`, so becomes `* spreadAt`), the probe and hover reach, the view-ly reading (`UNIVERSE_LY / P`, the box
   being the widest width, 6.2), `halfW` and `halfH` (what is in view), and map-marks.ts, web-crash-marks.ts, click-go.ts and
   mark-go.ts through `dotAt`.
5. dive.ts: STAND and DEEP thresholds stay on `u`, so diving in happens at the same apparent galaxy size.
6. The far small universe (sigma < 1), drawEnding and drawSmall: k is 1 there, untouched.

## Proof
- A new check, check-cyclical-spread:
  - dot positions at f 0.08 and from f 0.85 on equal today's (k = 1);
  - at f 0.6, the distances between dots at a fixed u are 3x;
  - an oval's half and a hole's disc do not change with f between 0.08 and 0.85;
  - frame to frame, no jump in a dot's screen speed across f 0.6;
  - the wheel's floor is 1/k;
  - the hover finds the same dot under the same cell (P used for both);
  - from POINT B on, a pixel picture equals today's.
- Plants:
  - an oval that grows (size read from P);
  - a jump at f 0.6 (BACK starting from 2.9);
  - any size but today's at f 0.85 (k leaking past STILL_FROM);
  - the hover on u while the drawing is on P.
- Every existing check from POINT B on untouched; checks:changed.

## Risks
- 44 `cam.z` sites in sim.ts. The mistake to fear is one site left on u for a place, which puts a hover or mark off the
  galaxy. The hover-equals-drawn check covers the main ones; the marks have their own checks.
- GRAND ARMS-2 has 7 lines in renderPane (bendWebToHoles, drawStreams). Merge its push first, then build on top.
- Cost: none. k is one number a frame.
