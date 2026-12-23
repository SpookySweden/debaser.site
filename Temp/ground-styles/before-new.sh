#!/bin/sh
# BEFORE beside NEW on three worlds, near and far: before-new.sh <out.png> <folder of before> <folder of new> <look> <name>
O=$1; B=$2; N=$3; K=$4; L=$5
set --
for v in green sand ice; do for h in low high; do
  w="$( [ $v = green ] && echo GREEN || { [ $v = sand ] && echo SAND || echo ICE; })"; a="$( [ $h = low ] && echo near || echo 'from higher up')"
  set -- "$@" "$B/$v-$h-0.png|BEFORE: $w, $a" "$N/$v-$h-$K.png|$L: $w, $a"
done; done
node Temp/ground-styles/lay.cjs "$O" 2 960 "$@"
