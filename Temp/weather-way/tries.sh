#!/bin/bash
# The same stills by 24, 12 and 400 looks beside each other, and how many cells differ: tries.sh name heights clocks
cd "$(dirname "$0")/../.."; for n in 24 12 400; do node Temp/weather-way/still.cjs $2 --name $1$n --looks $n --clock $3, --quiet & done 2>&1 | grep -v "error 0 " | head -12; wait
cd Temp/weather-way/out; L=""; for u in ${2//,/ }; do for c in ${3//,/ }; do python3 -W ignore ../differ.py ${1}400-$u-$c.png ${1}{24,12}-$u-$c.png; L="$L ${1}400-$u-$c.png ${1}24-$u-$c.png ${1}12-$u-$c.png"; done; done; python3 ../sheet.py $1.png 3 $L
