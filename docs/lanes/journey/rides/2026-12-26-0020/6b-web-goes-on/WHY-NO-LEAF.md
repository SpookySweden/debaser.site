# WHY NO LEAF: one leaf is lost, and all others wait for it
Asked at 02:26Z. `claude/the-seam` 562adbe49, built, universe 523, from the whole to roll 10; `why-from-the-whole.txt` has the page's side at each reading (`ride.cjs --build --why`, `--most 10 --stand 30`).

**What stands there at roll 10:** `weaves: { name: 1, way: 0, at: 0 }`, `out: false`. One leaf is in hand and never comes. `weave()` returns at once while `weaves` isn't null (`web-thread.ts`), so nobody is asked for a leaf again. `list.next` was called six times in all, the last time before roll 6: the limit, `may` and `shared` have no part in it.

**How it comes about (the first and last steps seen, the middle ones read in the code):**
1. At the whole and past the map the picture is asked for with `square: false` (`out-journey.ts`). Then `list.next` goes through all three ways, not only the one looked along.
2. The way looked along (2) is woven to its end for both patches: 6 of 6, 8 of 8. Then way 0 of patch 1 (depth 1) is asked for.
3. The weaver, for a patch with a bend and a depth over 0, has let go of what it needs for another way after the first (`makeLoom`, `next`: "Under the map one looks straight ahead: no other way of it is ever asked for", `it.over = null`). **Seen (03:00Z), out of the helper's own thread, on `{ name: 1, way: 0, at: 0 }`, 51 s after the start: `Error: its leaves are listed already`.**
4. An error in the helper is answered as `{ type: 'failed', id }`. A leaf's question has the number 0 (`nothing`), a patch's its own; the page takes `failed` only for `data.id === id` (`worker.onmessage`). So it hears nothing, and `weaves` stays.

**So it takes someone who comes from the whole,** which is why a bench that begins on the map doesn't see it. **Begun at the whole map** (`--from-map`, `why-from-the-map.txt`), nothing is lost: depths 0 to 3 whole, 4 on its way, `weaves` empty in between; only roll 1 LATE. `from-the-map-beside-ride-6.png`: left ride 6 at 1.4 billion light-years, right this web at the same place, as fine as that one.

**Two cures, both small, both needed, I think:** no other way than the one looked along for a patch with a bend (in `list.next`, or `next` in the loom answers "none" instead of raising); and a `failed` with a leaf in hand clears `weaves` and marks that way as not to be had. The second one alone would already let it go on.

## THE TRY: with that error heard, the web goes on, from the whole to the galaxy (03:10Z)
In the ride's copy alone, four lines in `web-thread.ts`'s `worker.onmessage` (`ride.cjs --build --hear`): `failed` with number 0 and a leaf in hand: `weaves = null; return weave();`. The limit as it is, 600. Begun at the whole, as ride 6.
- **`heard-14-to-22.png`, `heard-24-to-35.png`:** left the web with two helpers and no limit, right this one. All the threads are there. From 24 to 30 it is one net that grows finer and leads to the galaxy itself; **no beam, no blocks, no black roll, and no change of picture at 25 to 26 or 30 to 31.**
- **Waiting (`heard.tsv`),** beside a film on the same machine: most rolls 1 to 4 s. Over 20 s: 6 and 7 at the map (the first of each depth), 20 (36 s), and 31, LATE, for the way to one galaxy.
- **What isn't right yet:** from 18 on the great rope slides away from the mark, up and to the left, and at 22 it is nearly out of the picture; the galaxy hangs on a finer thread. With the two helpers the mark stayed at the rope's rim. At 32 the galaxy's web stands in loose specks for one or two rolls.
- **Not measured:** what this web holds (the tab's number in the stills is the film's, beside it), and the way out from the galaxy with it.
- It is a try and no cure: the sideways leaves of that patch are still asked for and still fail, up to three times each way.
