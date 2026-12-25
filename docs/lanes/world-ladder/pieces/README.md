# Three real pieces, one inside the other
A river between hills on a green world: `district` (1,555 m a sample), `parish` (97 m), `field` (6 m). The parents between them, VALE and FARM, aren't here. All three lie on the same river; `whereIs` of each is in its `.json`.

`<name>.json` says for each array of PIECE.md, 4: its type, from which byte on, how many numbers. `<name>.bin.gz` holds them one after another (little-endian). `rivers` is what `riversOf(piece, 4)` gives: eight numbers to a stretch (PIECE.md, 5).
```js
const head = JSON.parse(readFileSync('field.json')), raw = gunzipSync(readFileSync('field.bin.gz'));
const body = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length);
const get = (k) => { const a = head.arrays[k]; return new globalThis[a.type](body, a.from, a.length); };
const h = get('h');            // h[y * 160 + x], metres
```
In a browser: `new Response((await fetch('field.bin.gz')).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()`.

**These are first ones.** The law that made them still changes: their shape and format won't, their hills will. Made by `node Temp/world-ladder/pieces.cjs`.
