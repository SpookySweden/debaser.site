#!/usr/bin/env bash
# How far claim 9 of check-omega-drawn-fates swings by which specks happen to be lit: the same skies with the web's grid a few parts in a hundred wider or narrower (at GitHub only: it writes over the site's code).   bash Temp/black-holes/edge-chance.sh <factor...>
[ -n "$GITHUB_ACTIONS" ] || { echo "only at GitHub"; exit 2; }
F=app/lib/backdrops/cyclical/darkmatter.ts; cp $F keep.ts
for by in "$@"; do
  sed "s/onLadder(view\.k);/onLadder(view.k) * $by;/" keep.ts > $F; cmp -s keep.ts $F && { echo "the place is not found"; exit 2; }
  echo "GRID x $by: $(node Temp/check-omega-drawn-fates.cjs --only 9 | grep -o 'the light climbs.*' | head -1)"
  echo "SHARP x $by: $(node Temp/check-omega-drawn-fates.cjs --plant 'a sharp rim' --only 9 | grep -o 'the light climbs.*' | head -1)"
done
cp keep.ts $F
