#!/bin/sh
# PAPER at the hours: hours.sh <view> <looks>   (the sun's height as its sine: noon .95, late afternoon .38, just before sunset .07; .07 below: it is down)
for s in 0.95 0.38 0.07; do node Temp/ground-styles/draw.cjs --one $1 --looks $2 --sun $s --out Temp/ground-styles/out/sun$s || exit 1; done
