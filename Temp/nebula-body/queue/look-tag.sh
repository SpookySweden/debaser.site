# The timing version of a commit of NEBULA LOOK's: bash look-tag.sh <commit>
S="$(dirname "$0")"; L=$(git rev-parse "$1") || exit 1; OLDT=$(git rev-parse nebula-body-timing); GD=$(git rev-parse --git-dir); B=$(git hash-object -w $S/roll-rounds.cjs 2>/dev/null)
export GIT_INDEX_FILE="$GD/time.index"; git read-tree $L; git ls-tree -r $OLDT -- Temp/nebula-body | git update-index --index-info; git update-index --cacheinfo 100644,$B,Temp/nebula-body/roll.cjs
C=$(echo "FOR TIMING ONLY: NEBULA LOOK's $1 with NEBULA BODY's timing tool" | git commit-tree $(git write-tree) -p $L); unset GIT_INDEX_FILE; rm -f "$GD/time.index"; git tag -f nebula-body-timing $C >/dev/null; echo "TAG $C"; git diff --stat $L $C -- app | tail -1
git show $C:app/lib/backdrops/starfieldplus/nebula/live.ts | tr -d '\r' > /tmp/look-live.ts; echo "anchors $(grep -cxF '  takeHome(clouds, round, now);' /tmp/look-live.ts) $(grep -cxF '  const kept = why >= NEAR ? why - NEAR : -1;' /tmp/look-live.ts)"
