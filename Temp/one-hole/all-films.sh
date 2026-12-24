#!/bin/sh
# All of the lane's films, one after another (four parts at once each).
cd "$(dirname "$0")/../.." || exit 1
D=docs/lanes/one-hole
node Temp/one-hole/bench.cjs $D/bench.mp4 && node Temp/one-hole/sizes.cjs $D/sizes.mp4 &&
node Temp/one-hole/film.cjs $D/ending.mp4 --from 44 --to 52 --crf 33 --parts 4 &&
node Temp/one-hole/film.cjs $D/map-rest.mp4 --live --view rest --from 30 --to 36 --crf 34 --parts 4 &&
node Temp/one-hole/film.cjs $D/map-near.mp4 --live --view 5 --x 0.359 --y 0.166 --from 30 --to 36 --crf 30 --parts 4 && echo FILMS DONE
