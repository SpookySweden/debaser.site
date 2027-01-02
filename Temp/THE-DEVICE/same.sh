# Main's own files beside today's, and the one ride with each (same.cjs).
set -e
git fetch -q --depth 1 origin "${1:-main}"
mkdir -p Temp/main-files
for f in cyclical/dive starfieldplus/draw-behind starfieldplus/state starfieldplus/body; do git show FETCH_HEAD:app/lib/backdrops/$f.ts > Temp/main-files/$(basename $f).ts; done
node Temp/THE-DEVICE/same.cjs --main Temp/main-files
