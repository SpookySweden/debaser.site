# The new ground from its own branch, in this throwaway checkout: bash Temp/FAST/turnabout.sh <options>
git fetch -q origin claude/new-ground && git checkout -q FETCH_HEAD -- app/lib/backdrops Temp/new-ground Temp/terrain-readable Temp/terrain-bake2 && git log --oneline -1 FETCH_HEAD
node Temp/FAST/turnabout.cjs "$@"
