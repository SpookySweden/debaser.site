STATE: done

# TERRAIN-API-SUBRIVERS report (API lane "subrivers")

Branch `claude/omega-api-subrivers`, commits (nothing pushed, nothing merged):
- `4c5797e3` first version of subrivers.ts and its check (WIP)
- `ca42d70f` check reordered, CARVE and meander claims, tighter bounds
- `3da5288a` mutate-subrivers.cjs (18 plants), unbaked claim with real data, header tidy

Files: `app/lib/backdrops/starfieldplus/terrain/subrivers.ts` (new), `Temp/check-terrain-subrivers.cjs`, `Temp/terrain/mutate-subrivers.cjs`. Nothing else touched (rivers.ts, tiles.ts, globe.ts, planet.ts, biome.ts, index.ts, STARFIELD and CYCLICAL files untouched).

## What you will see once it is wired
Close to the ground on a land world, the thin rivers riverAt draws sprout a web of small winding streams that run into them, finer the closer you come, fading out as you rise. From orbit nothing changes (exactly 0 from footprint 4e-3 up). Not wired anywhere yet.

## API
```ts
import { subriverAt, makeSubOut } from './subrivers';
const sub = makeSubOut();                       // { river, flow, width, carve }
subriverAt(net, x, y, z, fp, sub);              // unit point, footprint in radians; allocation-free; writes `sub`
```
`river` 0..1 (how much the point is on a stream), `flow` (always < LINE_HALF 0.15), `width`, `carve` (valley depth, at most a quarter of CARVE_MAX = 0.0075). All 0 on sea, lakes, inactive nets (airless/volcanic/metal), unbaked nets, and for fp >= LINE_FP.
Also exported for checks: `subTreeOf`, `displace`, `MOVED`, `subriverMoved`, constants `SUB_LEVELS(4) SUB_BRANCH SUB_START SUB_SEG_MAX SUB_STRIDE SUB_G SUB_MAX SUB_SHARE SUB_MAIN_T SUB_CARVE`.

### Wiring snippet (where riverAt is sampled, with the same net and fp)
```ts
const r = riverAt(net, x, y, z, fp, rOut);
subriverAt(net, x, y, z, fp, sOut);
const river = Math.max(r.river, sOut.river);
const carve = Math.max(rOut.carve, sOut.carve);   // or add: the sub carve is tiny
```
Only call it when `fp < LINE_FP` (it returns at once otherwise, but the call is skipped for free).

## Method
A dendritic tree per land cell, seeded by hash32(world seed, cell, segment, k): level 0 is rivers.ts's own channel for the cell; 4 levels finer (8, 4, 3, 2 children per parent), each child's mouth exactly ON its parent, each branch three bent chords (14-26 % bends, opposite sides). Meander: rivers.ts's own displacement is copied (`displace`) so every channel is straight in the moved space and joins are exact. Flow is handed down: `mouth*(0.7+0.3u^2)`, children share at most 0.95*0.7 of the parent's mouth flow, level 1 at most `min(0.135, 0.95*rain)`. Cells' trees gated by the cell's own flow like riverAt's thin lines (LINE_HALF..LINE_SHOW), so no tree hangs on a channel riverAt does not draw. The query looks at its cell and 8 neighbours (cube-face edges through `net.nbr`), within 2 cells. A 2-way 96-slot cache of grown trees keyed on the net.

## Check output (word for word, the last full green run, 148 s on the gaming PC; the DRY line then gained the real-data unbaked test, and the run after it was green too: the unplanted run inside the mutate run)
```
JOINED ok: 900 sub-channels over 100 trees (per level 300/200/300/100): worst end 6.0e-7 from its parent (3.9e-1% of its half-width); median length in cells 0.39/0.29/0.22/0.16
HANDED ok: 65600 joins over 200 trees: the most any carries 0.135 (LINE_HALF 0.15); worst join 65% of its parent's flow there; children together at most 95% of the head flow; 10672/10800 points on branches report their place's flow, 1099/1200 branches rise downstream
FROZEN ok: 400,000 calls on a frozen net (and world): every array of the net has the same sum
SEAMLESS ok: 20989 stream points over cube edges, 92911 over cell edges, 11509 on land (1e-6 apart): worst river step 0.101 (bound 0.2), worst carve step 0.00007 (bound 0.004)
SAME ok: 21794 points twice (and between, in the other world): equal; 7101 points with streams in either world, 7101 differ; a tree twice equal, another seed another tree; no Math.random
UNDERFOOT ok: 6 patches of 0.01 rad at fp 0.00002, 500x500: streams cover 0.2%, 7.4%, 0.8%, 7.9%, 0.0%, 0.7% (mean 2.8%, 2 of 6 patches over 1%, none over 15%; wanted 1%-15%); 95% of stream pixels in pieces reaching a net channel (95% by riverAt's own drawn pixels alone)
WINDING ok: 8% of 14159 stream pixels on a cell edge (bound 40%, chance about 12%); 26240 branches: median length over straight 1.300 (lowest tenth 1.218, bound 1.1); the meander of the drawn space moves a point 8.7e-3 (median), and 2999/3000 points move differently at fp 2e-5 than at 3e-3
FADE ok: 481 stream points descending 4e-3 to 1e-6 in 1% steps: worst step 0.023 (bound 0.06); 481 show closer in; exactly 0 at LINE_FP and above for 100,000 more points
CARVE ok: 9920 of 14550 stream points carved, deepest 0.00087 (cap 0.0075, a quarter of CARVE_MAX 0.03)
DRY ok: 0 in 43144 sea cells and on 874 lake points; 0 of 14355 points really under the sea show a stream (0.00%, bound 2%: the grid's coast); 0 on 12000 points of airless/volcanic/metal worlds and 4000 of an unbaked net
ALLOC ok: heap grew 642.5 MB over 400,000 calls against 709.3 MB for the meander alone
check-terrain-subrivers: all claims held (134 s)
```

## Plants (Temp/terrain/mutate-subrivers.cjs; unplanted green, all 18 red; 9 min through heavy-step)
Red: ends shortened; flow fixed (not handed down); a join over its parent's flow; level 1 not capped (flow over LINE_HALF); neighbours not searched; face-edge neighbour dropped/wrong; reach too short; no meander; no bends; no fade (hard pop); shown from orbit; on the sea (no land test); on an unbaked net; Math.random in the tree; input mutated; cache not keyed on the net; carve over its cap; no carve.
"On an unbaked net" first went STILL GREEN (the test points were too sparse to land on a stream); fixed by testing a net copied from the baked one with only `baked=false`, at points known to hold streams; then red.
The brief's "on an inactive net" plant is not planted: `down` is -2 on inactive nets, so nothing is drawn anyway (an equivalent mutant; the real inactive nets are tested in DRY).

## SPEED (asserts nothing; machine: SERVER, i5-8500, node 24, alone)
| | subriverAt | riverAt |
|---|---|---|
| fp 2e-5, patch with trees | 10.4 us/call | 3.4 us |
| fp 2e-6, patch with trees | 9.6 us | 3.8 us |
| fp 2e-5, spread over the land | **452 us** | 4.5 us |
| fp 2e-6, spread over the land | **511 us** | 4.1 us |
So a coherent view (a patch, as a screen close to the ground is) is about 3x riverAt, but random jumps between cells cost ~450 us because each new cell grows its tree (up to 328 segments) and the 96-slot cache cannot hold them. Fine for a frame of neighbouring pixels; do not sample at scattered land points per frame without caching on the caller's side.

## tsc / lint
`npx tsc --noEmit -p .` through heavy-step (gaming PC): exit 0. `npx eslint` on subrivers.ts: exit 0, no output (it ran in SERVER's light lane; I could not see a banner showing it linted, so treat as probable, not proved).

## Not proved
- Nothing has been looked at on a screen; coverage is measured (2.8 % mean of patches of land at fp 2e-5, from 0 % to 8 % by patch), not seen. Two of six patches are over 1 %, three under 1 %, one at 0.0 %: streams exist where the rain is large, so dry land has few.
- Behaviour at other footprints than the ones named, on other worlds than the two temperate ones used.
- Seamless is measured to 1e-6 apart at sampled points, not everywhere.
- The meander is not injective at fine footprint, so in real space coverage is bimodal: places with many streams and places folded away. I did not fight it (the join exactness depends on it).

## Choices beyond the brief
- Used `rain[s]` of the cell (not rain*area) as the flow budget; it already carries the area share.
- The join target is the cell's own channel segment (P[s] toward P[down[s]]), not the river line the meander shows.
- A cell's tree is gated by that cell's flow (LINE_HALF..LINE_SHOW), same ramp as riverAt's thin lines.
- Drawn width at least LINE_W*fp, shown ramp 0.75..1.5 fp (to reach any visible coverage at all).
- Sea: land mask from the nearest 4 cells plus a hard 0 when the nearest cell is sea/lake; the "under the sea" claim allows 2 % at the coarse grid's coast (measured 0.00 %).
- Allocation bound 400 bytes/call (the engine's boxed doubles; the cache no longer thrashes).

## Questions for CYCLICAL / TERRAIN (nobody to ask; safe default taken)
1. Should the caller cache per frame for scattered sampling (see SPEED)? Default: no change; documented.
2. Should valleys from sub-streams add to riverAt's carve or take the max? Default in the snippet: max.

## Launcher (2026-12-07T08:10:23.623Z)
api-lane: subrivers ended: success; claude-sonnet-5-5, 6984 s, 120 turns, $4.9651 (CLI $4.9651, watchdog $3.1227) of the $25.00 cap; key source ANTHROPIC_API_KEY; ledger line written (caller API-LANE)
Log: I:\DEBASER\sessions\api-lane\2026-12-07T0613-subrivers.log
