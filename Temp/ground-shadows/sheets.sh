#!/bin/sh
# The sheets for docs/lanes/ground-shadows/stills/: sh sheets.sh <name> <left> <right>   (left, right: was, now or truth), one for each view, four suns one below the other
cd "$(dirname "$0")/out" || exit 1
for v in river bank over high; do python3 ../sheet.py "../../../docs/lanes/ground-shadows/stills/$1-$v.png" 1 $(for s in 60 32 12 4; do [ $s != 60 ] && printf -- '-- '; for w in $2 $3; do printf 'sun_at_%s,_%s=%s-%s-%s.png ' $s $w $v $s $w; done; done); done
