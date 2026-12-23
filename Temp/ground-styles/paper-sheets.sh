#!/bin/sh
# The PAPER sheets for Luke, from three folders of draw.cjs: paper-sheets.sh <afternoon, looks 14-17> <the other suns> <out>
E1=$1; E2=$2; O=$3; L="node Temp/ground-styles/lay.cjs"
hours() { $L "$O/$1" 3 960 "$E2/sun0.95/$2-14.png|NOON" "$E1/$2-14.png|LATE AFTERNOON" "$E2/sun0.07/$2-14.png|JUST BEFORE SUNSET" "$E2/sun0.95/$3-14.png|NOON, HIGHER" "$E1/$3-14.png|LATE AFTERNOON, HIGHER" "$E2/sun0.07/$3-14.png|JUST BEFORE SUNSET, HIGHER"; }
strata() { $L "$O/$1" 2 960 "$E1/$2-14.png|PAPER + SHADOWS" "$E1/$2-15.png|STRATA A: only the cut edges" "$E1/$2-16.png|STRATA B: three quiet tones" "$E1/$2-17.png|STRATA C: only where land is cut"; }
hours paper-1-shadows-green.png green-low green-high && hours paper-2-shadows-sand.png sand-low sand-high
strata paper-3-strata-near.png green-low && strata paper-4-strata-higher.png green-high && strata paper-5-strata-sand.png sand-high && strata paper-6-strata-orbit.png green-orbit && echo SHEETS
