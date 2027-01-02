# ROUNDS, in Rust

Landfall's ROUNDS for the site's arcade, rebuilt from the game's own steps and numbers, by permission of Landfall. So far:
moving, gun, block, points and rounds, all 67 cards and playing far away, on all 70 of the game's maps. It is played at
`/arcade/rounds`, which nothing links to yet.

| Crate | What it is |
|---|---|
| `rounds-data` | The shapes of inputs and traces, the game's numbers (each with the class and field it is from) and its maps |
| `rounds-core` | The simulation, with no input or output of its own. One `advance` is one drawn frame, 1/180 s |
| `rounds-cli` | `make`, `diff` and `checksum`, without a browser |
| `rounds-net` | Playing with somebody far away: guesses their keys, and plays again what was guessed wrong |
| `rounds-web` | The same core as WASM; the page is `public/rounds/` |

The proof, at GitHub: `node scripts/fleet.cjs rounds -- "node rounds/prove.mjs"`. It says PROVED, or where it stopped. After
a change in the Rust the built game has to be committed too: see the top of `prove.mjs`.

What it looks like is not decided here: `public/rounds/look.js` draws what `picture` gives, `effects.js` what `noted` and
`marks` tell of each frame, both with the game's own numbers; `grade.js` are its colours and `art/` its pictures (the named
exception in `.claude/rules/art.md`). `/arcade/rounds?plain` shows plain shapes instead.

Not copied yet, and where it is a guess: no recording of the real game has been compared. Two players who touch in the same
step, and what Unity answers for a circle that already touches a box, are as its manual says, not as measured.
