#!/bin/bash
# Where the time goes, one part taken out at a time (software's clock): parts.sh heights clock
cd "$(dirname "$0")/../.."; run(){ echo "$1: $(PLANTS="$2" node Temp/weather-way/cost.cjs $H $C 2>&1 | grep "software ms" | sed 's/clock [0-9.]*, //;s/ the stand-in.*//' | tr '\n' ' ')"; }; H=$1; C=$2
W='"cloud-words.ts"'
[ -n "$3" ] || run "all" '[]'
run "blocks only" "[[$W,\"if (end <= t) discard;\\n  float was = t\",\"discard;\\n  float was = t\"]]"
run "blocks and walk" "[[$W,\"  if (on < 0.0) discard;\",\"  oC = vec4(on); gl_FragDepth = 0.5; if (on > -9.0) return;\"]]"
run "no sun looks" "[[$W,\"for (int k = 1; k <= 6; k += 1) { vec3 o2\",\"for (int k = 1; k <= 0; k += 1) { vec3 o2\"]]"
run "no finest lumps" "[[$W,\"if (fine && v - less > -0.1 && v - less < 0.16)\",\"if (false)\"]]"
