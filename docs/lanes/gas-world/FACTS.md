# Gas worlds: the facts, and what draws today's faults

Read by search on 2026-12-25; the pages themselves couldn't be opened from this machine (its network lets search through and nothing else), so each figure below is as the search
quoted it. **(k)** marks what is general knowledge, with no page behind it here.

## Belts and jets come from turning
- Whirls in a thin turning layer grow by joining until the turning stops them: that size is the Rhines scale, `L = pi * sqrt(U / beta)`, `beta = 2 * Omega * cos(lat) / R` **(k)**. It is about the width of a jet
  ([review](https://ar5iv.labs.arxiv.org/html/1907.01822)). Far smaller than the ball on Jupiter and Saturn, so many jets; about the size of the ball on Uranus and Neptune, so one a hemisphere
  ([Uranus probe questions](https://arxiv.org/pdf/2401.08900)).
- Jupiter has about 30 jets, steady for as long as anyone has looked. Uranus and Neptune: one each side, and the equator runs backwards; Jupiter's and Saturn's equator runs forward, and fast.
- The simplest law that makes them: one number for how the air whirls, carried along by itself, on a turning ball ([Showman and Polvani 2011](https://arxiv.org/pdf/1103.3101.pdf)).
  A whirling start on such a ball settles into belts by itself ([Cho and Polvani 1996, told of here](https://ar5iv.labs.arxiv.org/html/0910.3682)).
- With a finite reach of one whirl on the next (the deformation radius, a few thousand km on Jupiter **(k)**) ovals live long; two of one sign near each other join **(k)**.

## Colour
- White: fresh high ammonia ice. The reddish and brown under it: ammonium hydrosulphide ([shadows measured by JunoCam, Guillot 2023](https://meetingorganizer.copernicus.org/EGU23/EGU23-17178.html)). What makes the
  brown brown isn't settled. Blue grey: gaps with little cloud, where one looks deep into clear air **(k)**.
- Cold far ones: methane takes the red, clear air scatters the blue; a thicker haze makes it paler (Uranus's is twice Neptune's: [Irwin 2022](https://science.nasa.gov/solar-system/why-uranus-and-neptune-are-different-colors/)).
- By warmth ([Sudarsky 2000](https://arxiv.org/abs/astro-ph/9910504)): under about 150 K ammonia cloud; near 250 K water cloud, white; over 350 K none, a blue clear ball; 900 to 1,500 K dark, the
  metals of salt take the light; over 1,500 K clouds of rock and iron. Glowing where one sees deep **(k)**.

## Decks, by pressure and depth
| Deck | Pressure | Below the tops | Warmth |
|---|---|---|---|
| haze, then ammonia ice | 0.6 to 0.9 bar ([Jupiter's air](https://www.wikipedia.org/wiki/Atmosphere_of_Jupiter)) | 0 km | about 150 K (k) |
| ammonium hydrosulphide | 1 to 2 bar; the Galileo probe met its foot at 1.35 ([NTRS](https://ntrs.nasa.gov/citations/19990040424)) | some 30 km (k) | about 200 K (k) |
| water, the thickest | 3 to 7 bar | some 65 km ([Juno](https://www.jpl.nasa.gov/news/shallow-lightning-and-mushballs-reveal-ammonia-to-nasas-juno-scientists/)) | about 275 K (k) |
- White heads stand 10 to 20 km over the deck beside them (Guillot, above). Storms throw ice 25 km up from the water, and lightning is seen both down there and high up (Juno, above).
- The probe went on to 22 bar and met no further cloud and no ground. It grew warmer all the way.
- Light: red goes before blue is through under 3 bar (more is taken over 0.6 micron than was expected: NTRS, above). Little is left by some 10 bar **(k)**. In a cold methane world red goes first and much sooner.

## What our book has, and what it hasn't
It has: a world's radius, its tone, its sun's heat and mass, its distance (`starDistance`), `spin` and `axis`, its ring, its moons. So its warmth is reckoned: the sun's light over the distance squared.
It hasn't: what a world is made of, its inner heat, its mass. The nearest cause stands in: warmth says which clouds; size says how much heat comes from inside.

## What draws today's faults (tried: `node Temp/gas-way/who-draws.cjs`, the real engine rolled down a giant)
- **The thin circle:** the seam of a ripple, `zoomfx.ts` `rippleDraw`. A planet's rung goes from 2 to 3 at 2.4 radii (`SKY_FROM`), where nothing in its look changes; the ripple still runs its 0.4 s
  over the ball and paints its front paler (`SEAM`). It comes again at 4 radii (`LIMB_FROM`) going in, and at both going out.
- **The stairs:** `closeup.ts` `bandedDisc` moves a stripe's edge by a map of 128 x 64 squares (`patches`), and takes the square it falls in, with nothing between it and the next. One square is 2.8 degrees: at 1.1 radii
  some 160 cells wide.
- **The ball inside the ball:** `giants.ts` `cloudTops` comes in at 0.05 as a ring spreading from the disc's middle (`part` 0 to 1 in 0.4 s) over `bandedDisc`, with a paler line at its front. They share no shapes:
  4 stripes there, 92 belts here.
- And the sky has three bands (`air.ts`), each coming in by one more ripple.
