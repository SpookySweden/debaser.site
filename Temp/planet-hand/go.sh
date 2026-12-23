#!/bin/bash
# One call for a round: parse, commit, send to GitHub's computers, bring back words and pictures. go.sh <tag> "<what changed>" <jobs...>  (jobs: laws, air, or a scene's name)
[ -e /i/DEBASER/sessions/MATCH-ON ] && { echo MATCH-ON; exit 0; }
cd /c/DRIVES/G/debaser.site/.claude/worktrees/eye-worlds-1222-a97bfe || exit 1
tag=$1; words=$2; shift 2
for f in Temp/planet-hand/*.js Temp/planet-hand/*.cjs; do node --check "$f" || exit 1; done
git add -f Temp/planet-hand/*.js Temp/planet-hand/*.cjs Temp/planet-hand/*.html Temp/planet-hand/*.sh 2>/dev/null
git commit -qm "Planet hand bench: $words

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"; git push -q 2>&1 | grep -v warning
T="node Temp/planet-hand/test-land.cjs"; J=()
for j in "$@"; do case $j in
  laws) J+=("$T totals" "$T same" "$T laws" "$T time" "! $T totals --plant leak" "! $T same --plant dice" "! $T laws --plant slack" "! $T laws --plant corners" "! $T laws --plant open");;
  ditch) for c in none mud diag creep all; do J+=("node Temp/planet-hand/ditch.cjs $c"); done;;
  time) J+=("$T time");; prof) J+=("node Temp/planet-hand/prof.cjs");; ages) J+=("$T old" "$T air" "$T air-mars" "$T air-venus");;
  air) J+=("node Temp/planet-hand/test-air.cjs" "! node Temp/planet-hand/test-air.cjs --plant noblanket");;
  order) J+=("node Temp/planet-hand/order.cjs");;
  *) J+=("node Temp/planet-hand/stills.cjs $j");; esac; done
O=$(node scripts/fleet.cjs "ph-$tag" --minutes 6 --keep Temp/shots-planet-hand -- "${J[@]}" 2>&1 | grep -v warning)
echo "$O" | grep -E '^(FAIL|fleet:)'
D=$(ls -dt Temp/fleet/ph-$tag-*/ | head -1); R=$(echo "$O" | grep -oE 'runs/[0-9]+' | tail -1 | cut -d/ -f2)
for l in "$D"*.log; do case $l in *plant*) ;; *) grep -haE '^(ok  |FAIL|     [a-zA-Z]+[a-z ,0-9]*:|     (water|its|making|Mars|one|by) |[a-z]+: \{)' "$l";; esac; done | grep -v fail-on
gh run download "$R" -D "$D/p" >/dev/null 2>&1; mkdir -p "$D/all"; find "$D/p" -name '*.png' -exec mv {} "$D/all/" \; ; echo "$D/all: $(ls "$D/all" | tr '\n' ' ')"
