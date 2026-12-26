# WHY NO LEAF: one leaf is lost, and all others wait for it
Asked at 02:26Z. `claude/the-seam` 562adbe49, built, universe 523, from the whole to roll 10; `why-from-the-whole.txt` has the page's side at each reading (`ride.cjs --build --why`, `--most 10 --stand 30`).

**What stands there at roll 10:** `weaves: { name: 1, way: 0, at: 0 }`, `out: false`. One leaf is in hand and never comes. `weave()` returns at once while `weaves` isn't null (`web-thread.ts`), so nobody is asked for a leaf again. `list.next` was called six times in all, the last time before roll 6: the limit, `may` and `shared` have no part in it.

**How it comes about (the first and last steps seen, the middle ones read in the code):**
1. At the whole and past the map the picture is asked for with `square: false` (`out-journey.ts`). Then `list.next` goes through all three ways, not only the one looked along.
2. The way looked along (2) is woven to its end for both patches: 6 of 6, 8 of 8. Then way 0 of patch 1 (depth 1) is asked for.
3. The weaver, for a patch with a bend and a depth over 0, has let go of what it needs for another way after the first (`makeLoom`, `next`: "Under the map one looks straight ahead: no other way of it is ever asked for", `it.over = null`). *That it raises an error there is read and not yet seen.*
4. An error in the helper is answered as `{ type: 'failed', id }`. A leaf's question has the number 0 (`nothing`), a patch's its own; the page takes `failed` only for `data.id === id` (`worker.onmessage`). So it hears nothing, and `weaves` stays.

**So it takes someone who comes from the whole,** which is why a bench that begins on the map doesn't see it. (The run that begins at the map follows.)

**Two cures, both small, both needed, I think:** no other way than the one looked along for a patch with a bend (in `list.next`, or `next` in the loom answers "none" instead of raising); and a `failed` with a leaf in hand clears `weaves` and marks that way as not to be had. The second one alone would already let it go on.
