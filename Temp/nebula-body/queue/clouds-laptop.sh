# THE NEW CLOUDS ON LUKE'S LAPTOP: the first thing when it is back in use (COORDINATOR, 2026-12-24): SIX runs of the flight that was slow once in three
# (4c572c09c, 04:46Z: rolling in 10.1/14.8, 9.9/14.5, 12.6/22.7). If the slow run comes again, they go off or get lighter that day.
#   bash clouds-laptop.sh [commit that is live, else origin/main]        only when Luke says the laptop is back, on its charger, no match on
# Limit: 14 ms in the middle, 18 for one in twenty, 384 x 216. Out: /tmp/q-clouds-1..6.txt and the table at the end. About 20 minutes.
S="$(cd "$(dirname "$0")" && pwd)"
[ -e /i/DEBASER/sessions/MATCH-ON ] && { echo MATCH-ON; exit 3; }
git fetch -q origin main 2>/dev/null
L=$(git rev-parse "${1:-origin/main}") || exit 1
git show $L:app/lib/backdrops/starfieldplus/nebula/live.ts 2>/dev/null | tr -d '\r' | grep -qxF '  takeHome(clouds, round, now);' || { echo "that commit has not the clouds my tool knows (live.ts): nothing timed"; exit 1; }
git grep -hE "export const NEBULAE *=" $L -- app/lib/backdrops/starfieldplus/nebula/live.ts | grep -q "on: true" || { echo "the clouds are not switched on in $(git rev-parse --short $L): nothing timed (give the commit that has them)"; exit 1; }
# The timing version: that commit with NEBULA BODY's flight tool in it, under a tag of its own.
GD=$(git rev-parse --git-dir); B=$(git hash-object -w "$S/roll-rounds.cjs" 2>/dev/null); FROM_TREE=${TOOLS:-$(git rev-parse -q --verify nebula-body-timing || git rev-parse origin/claude/nebula-body-1223-b28253)}
export GIT_INDEX_FILE="$GD/clouds.index"; git read-tree $L; git ls-tree -r $FROM_TREE -- Temp/nebula-body | git update-index --index-info; git update-index --add --cacheinfo 100644,$B,Temp/nebula-body/roll.cjs
C=$(echo "FOR TIMING ONLY: the clouds as they are in $(git rev-parse --short $L), for the laptop" | git commit-tree $(git write-tree) -p $L); unset GIT_INDEX_FILE; rm -f "$GD/clouds.index"; git tag -f clouds-laptop-timing $C >/dev/null
echo "TIMES $(git rev-parse --short $L) as $(git rev-parse --short $C)"
[ -n "$DRY" ] && exit 0
bash "$S/lap.sh" clouds clouds-laptop-timing 6 NEBULA-BODY node Temp/nebula-body/roll.cjs bar=16.7 size=384x216 cell=5 rounds=2 which=today,new why=1 galaxy=3 cloud=3329552733
for k in 1 2 3 4 5 6; do echo "--- run $k"; grep -hE "^(rolling|resting|new: (LESS|BARE))" /tmp/q-clouds-$k.txt 2>/dev/null | sed -E 's/ +/ /g' | cut -c1-165; grep -hE "^ROUND" /tmp/q-clouds-$k.txt 2>/dev/null | grep " new " | grep -oE "ROUND [12]|rolling (in|out)|resting in it|untouched [0-9.]+ / [0-9.]+|free memory [0-9.]+ GB|processor.*" | paste -sd' ' | cut -c1-600; done
