# The sky's one line: report

Branch `claude/the-sky`. It builds nothing of its own; it joins. Every switch is as its lane left it: off. How each join is judged: at the foot.

## First, what isn't right
1. **`claude/near-ways` is not in: one stretch is worse.** Ridden twice by the wheel in the built page, at `a52c4daf4` and at `db84b5f39` (`rides/2-near-ways-stays-out/`, the second):
   - Stills 57 to 65, from the last suns to the one gone to: **the band is white snow over the whole picture,** not a band. 78 to 98 cells of 100 are lit, where today it is 9 to 15.
   - **A straight, hard edge** down the left of the same stills: right of it a brown ground lies under the points, left of it none. It moves a little to the right with every roll. It is there with `NEAR_WAYS` alone, so no other lane makes it.
   - **A flash:** the points are there at 54, nearly gone at 55, there again at 56 and 57.
   - Better, and by far: from the sun to the world there is no black still any more (today's ride has ten: 89, 90, 101 to 106, 116, 120); the wheel takes up the world pointed at (today it goes to another one, and only the key leads on); the disc of dust opens before one. The newer push also has the dust as grains with black between them, and day all the way down.
   Points 1 and 4 of its feedback of 14:09Z say the same; it is ridden again at its next push.
2. **`claude/galaxy-arms` is not in** (`86c48007e`): the arms aren't in the branch yet (`ARMS.on` is read by nothing), what it brings is the older bench of the posts. With `POSTS.on`: in a young galaxy rolls 8 to 12 are nearly black (mean light 1.9 to 4 of 255; one roll has a quarter of the light before it), and on the way out the haze is back within a few pictures (a jump of 14 to 15 of 255). Both are there without the near ways too. The join is worked out, its two mends lie in `mends/galaxy-arms/`: the map's names get a switch of their own (`GALAXY_MAP`), and one rule turns the view at each place.
3. **Two checks of `claude/nebula-near` can't run from git:** `Temp/nebula-near/ride.cjs` was never added (`/Temp/*` is ignored: `git add -f`). So `check-omega-cloud-road` doesn't start, and `way0`, `way1` and `dark` of `check-omega-nebula-near` don't either. The lane has to push it, with the other tools its report names (`browser`, `stage`, `worn`, `ride-look`, `ride-speed`).
4. **In a gas world the ball changes its look before one's eyes:** its air takes some seconds to grow, so the first still at it (122) has today's stripes and the next the new belts. The lane says so itself.
5. **Rolls 8 to 28 of the ride are nearly black** (0.3 to 2.4 cells of 100 lit): from the web to the galaxy. That is `main`.
6. No speed was judged here: a rented machine. Both lanes' own reports say 600 x 323 is over the bar, `gas-world` and `near-ways` each by itself; nobody has timed them together.

## The joins
**1. Joined `claude/gas-world` (`83b4e1ab1`, 3 READY).** `rides/1-gas-world/`, beside `rides/0-main/`.
- Kept: everything on the way down to the ball; the two rides are the same there but for shooting stars and one roll more.
- Better: from the ball on. Today flat stairs in one pink and a wall at a dark oval; now streets of cloud, towers, a canyon, darker decks, lightning (still 160), no more light.
- Worse: nothing.
- No clash. Types, lint, its own nine claims, their nine planted faults, and "all switches off is `main`" (588 pictures, none other) are green.

## Ready, waiting for something
- **`claude/nebula-near`:** joined by itself on this line; its ride and checks are running.
- **`claude/light-stays`** (`2773de122`): joined and checked. Two things decided: its switch came ON and is put off; and it changed `HANDS.near` for everybody, whatever its switch said, so that number is `main`'s again and its own is `HANDS.stays`.
- `claude/true-worlds`, `claude/torn-galaxy`, `claude/galaxy-map`: not READY yet. `claude/galaxies-meet-map-2`, `claude/true-sizes-2`: never, by the feedback.
- The mend of the torn cloud on `claude/nebula-look-1223-ec32a9`: on `main` already, whole.

## Lines decided in a clash, and why
| Where | Whose | Decided |
|---|---|---|
| `starfieldplus/system-dust.ts` `layFaint` | gas-world, near-ways | No text clash, a fault with both on: the band and the dust shone through a gas world's black night, because a black cell was taken for sky before the world was asked for. Now it is asked first. `mends/gas-world-with-near-ways/`, with a tenth claim for the gas world's check; it goes in with near-ways |
| `nebula/kept.ts` `lay`, `hiddenAt` | nebula-near, `main` | `main` bends a kept picture no farther than it stays whole. A picture kept in depths is made ahead for where one will be, and each of its depths would be bent by itself: they are laid as they are, all others by `main`'s bend |
| `cyclical/road.ts` `roadIn` | near-ways, nebula-near | Both: first the landing at a cloud, then the long roll, which never acts on the way to a cloud. A turn of the view begun in the gulf ends as one goes to a cloud |
| `nebula/live.ts` | near-ways, nebula-near | Both: in the gulf a dark cloud gives way to the band; close to it that gives way again to its own new look |
| `hearth-live.ts` | light-stays, near-ways | With both on the same suns were there twice: light-stays' go by as much as the band comes. `mends/light-stays/`, goes in with near-ways |
| `check-omega-true-sun`, `check-omega-glare` | near-ways | Both look for a line by its text, and near-ways rewrote it. **For the near ways' lane:** in the first `out, true);` is now `out, visit.way === undefined);`; in the second the hook ends at `if (ahead > 0 && mine > 0.02`, not at `if (halo > 0.02) {` |

## How a join is judged
- The ride: `Temp/the-sky/ride.cjs`, THE WAYS' own ride (`spiral-grown`), by the wheel in the built page, mock data, 600 x 323 cells: universe HOME, cycle 253 at 0.4, galaxy 10357, sun 161, world 0. Today's page can't take that world up by the wheel and ends at world 3, a gas world.
- The strips: `Temp/the-sky/strip.cjs`, in `rides/<join>/`, a still each roll, with `rolls.tsv`.
- Off is `main`: `Temp/the-sky/off.cjs`: three galaxies, each at three places, down to a world and down a gas world and out; `--plant` turns it red.
- Types, lint, build and every check a changed file can touch, on GitHub's computers.
