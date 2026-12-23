#!/bin/bash
# The same page on Windows, in Edge: win.sh <tag> <jobs as in go.sh>. Nothing is committed here; go.sh does that.
[ -e /i/DEBASER/sessions/MATCH-ON ] && { echo MATCH-ON; exit 0; }
cd /c/DRIVES/G/debaser.site/.claude/worktrees/eye-worlds-1222-a97bfe || exit 1
tag=$1; shift; J=("node Temp/planet-hand/test-land.cjs same"); for j in "$@"; do J+=("PH_BROWSER=msedge node Temp/planet-hand/stills.cjs $j"); done
O=$(node scripts/fleet.cjs "pw-$tag" --os windows --minutes 9 --keep Temp/shots-planet-hand -- "${J[@]}" 2>&1 | grep -v warning); echo "$O" | grep -E '^(FAIL|fleet:)'
D=$(ls -dt Temp/fleet/pw-$tag-*/ | head -1); R=$(echo "$O" | grep -oE 'runs/[0-9]+' | tail -1 | cut -d/ -f2)
grep -haE '^(ok  |FAIL|     by|[a-z-]+: \{)' "$D"*.log
gh run download "$R" -D "$D/p" >/dev/null 2>&1; mkdir -p "$D/all"; find "$D/p" -name '*.png' -exec mv {} "$D/all/" \; ; echo "$D/all: $(ls "$D/all" | tr '\n' ' ')"
