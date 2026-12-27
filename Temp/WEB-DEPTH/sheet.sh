#!/bin/sh
# The sheet of turns: 5, 10, 15, 27 and 36 minutes, whole and cut open, two columns, large labels. sh Temp/WEB-DEPTH/sheet.sh <out.png> [turn in degrees]
set -e; T=$(mktemp -d); node -e "require('./Temp/WEB-DEPTH/kit.cjs').centre(456)" > /dev/null
one() { node Temp/WEB-DEPTH/stills.cjs $T --minute $1 --views shape,cut --by 3 --label 1 --turn ${2:-10} > /dev/null; ffmpeg -v error -y -i $T/shape-$1.png -i $T/cut-$1.png -filter_complex hstack $T/row-$1.png; }
one 5 $2 & one 10 $2 & one 15 $2 & wait; one 27 $2 & one 36 $2 & wait
ffmpeg -v error -y -i $T/row-5.png -i $T/row-10.png -i $T/row-15.png -i $T/row-27.png -i $T/row-36.png -filter_complex "vstack=inputs=5" "$1"; rm -r $T; ls -la "$1"
