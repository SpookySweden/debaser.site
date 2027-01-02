#!/usr/bin/env bash
# The address ignored: the drive must be red for it.
sed -i "s/new URLSearchParams(search).get('holes') === '0'/false \&\& search === ''/" app/lib/backdrops/cyclical/one-hole-switch.ts && grep -c "false && search" app/lib/backdrops/cyclical/one-hole-switch.ts || exit 2
node Temp/run-mock-drive.cjs scripts/drive-omega-holes-key.cjs --built | tee plant.log; grep -q "^RED 2 with" plant.log && grep -q "^RED 4 the true map" plant.log && echo "PLANT CAUGHT" || { echo "THE PLANT WAS NOT NOTICED"; exit 1; }
