# WORLDS 2: report

@@TOP@@

## What dealing small planets would take (nothing changed; for the day that air by cause gets)
1. **Where they come from:** `universe.ts` `universeSteps`: `radius = 0.14 + ...`, so none under 1.75 Earths wide. An Earth is 0.08, a Mars 0.043, a Mercury 0.031; the moons are 0.05 to 0.12 and have their ground already, so the land's code bears that size.
2. **How many and near which suns:** some one to three to a system, 0.03 to 0.09 wide, half of them inside the first planet's way (it goes round at 2.6 and more). By `airByCause` those near a hot sun lose their air, those far out keep a thin one: so dead worlds come back by law.
3. **One chain of throws makes everything.** A single throw more inside that loop moves every system after it: every planet, place and name. They have to be dealt from a seed of their own, after the universe stands, as the giant's added moons are (`bodies.ts`, `ringed-giant`).
4. **Names are places in a list.** `s16p0` is the first of its system's list; put in by distance, a small one would push all others on: kept worlds, visited worlds, homes. They must be added at the END of the list, whatever their distance.
5. **Then the list is no longer in order of distance.** Two places take the last one for the outermost: `reachOf` in `universe.ts` and `system-dust.ts`; both would have to ask for the farthest.
6. **`bodies.ts` deals three numbers a planet from one stream for all systems** (`drawnFor`, by `madeOf`), and says who may be locked by place in the list (`at < madeOf / 3`): the added ones need their own there too, or all metal worlds and patterns move.
7. **Neighbours in step:** `past.ts` `tideOf` reads all planets of a system, so an added one may knead an old one: the kept ones must not hear of it.
8. **Who else reads a planet's size:** its air (`closeup.ts` `airOf`: a throw by its tone, not its size), its moons' room and scale (`whereabouts.ts`), how near a flight goes and how it is framed (`flights.ts`, `framing.ts`), its way's drawn ring (`draw-orbits.ts`), the powers' push (`powers.ts`), a galaxy's crowd of light, where a planet pulls by its size (`cyclical/crowd/light.ts`), DESCENT's sorts, EDIT's card. None has a least size set; framing and flight want a look, for a world a fifth as wide stands five times as near.
9. **Places counted by sixteens** (`system * 16 + planet`, some fifty of them): seven planets at the most today, so three more fit.
10. **The land:** heights are in shares of the radius and `past.ts` has worlds under 1.75 Earths only as moons: the great mountain's size and the depth of craters are held there by hand (`wide2`), and want a look for a Mars. Then a sheet of a hundred systems from afar: does a small one read as a planet, not a moon gone astray?
