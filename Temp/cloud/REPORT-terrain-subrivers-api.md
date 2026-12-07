# TERRAIN-API-SUBRIVERS: the API as built

Full report with the check output word for word, the plants, the speed and the wiring snippet: `Temp/api-lane/REPORT-subrivers.md`. Branch `claude/omega-api-subrivers` (3da5288a), not pushed.

- API: `subriverAt(net, x, y, z, fp, out)` with `out = makeSubOut()` = `{river, flow, width, carve}`; pure, seeded (hash32/snoise), allocation-free, reads a baked RiverNet only. Exactly 0 for fp >= LINE_FP (4e-3), and on sea, lakes, inactive and unbaked nets.
- Method: per land cell a dendritic tree, 4 levels (8/4/3/2 children), each mouth exactly on its parent, the coarsest on the cell's own channel; rivers.ts's meander copied so joins stay exact; flow handed down (`mouth*(0.7+0.3u^2)`, children share <= 0.665 of the parent's mouth, level 1 <= 0.135 < LINE_HALF); width RIVER_WIDTH*sqrt(flow), shown 0.75..1.5 fp, at least LINE_W*fp wide; carve <= 0.0075 (a quarter of CARVE_MAX).
- Claims measured (all green): JOINED worst end 6.0e-7 (3.9e-1 % of half-width); HANDED max flow 0.135, children <= 95 %; FROZEN 400k calls; SEAMLESS worst river step 0.101 (bound 0.2) across 20989 cube-edge and 92911 cell-edge points, carve step 0.00007; SAME equal on 21794 points; UNDERFOOT mean cover 2.8 % of land patches at fp 2e-5; WINDING median 1.30x straight; FADE worst step 0.023 per 1 % footprint; DRY 0 sea/lake/inactive/unbaked; ALLOC 400 B/call bound.
- Plants: 18, all red, unplanted green. (The inactive-net plant is an equivalent mutant and is explained in the full report.)
- Speed (SERVER, alone): 10 us/call in a patch (riverAt 3.4 us); 450-510 us/call at scattered land points (tree growth per cell).
