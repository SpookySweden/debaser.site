# The trial's film again from its own branch, and the page's own beside it: bash Temp/suns-live/film.sh [middle]
set -e
cd "$(dirname "$0")/../.."
W=${1:-middle}
which ffmpeg > /dev/null || (sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg > /dev/null)
git fetch -q --depth 1 origin 9d7db0955f29c4f311667fa8d1f3244da25cc4da && git worktree add -q --detach ../trial FETCH_HEAD
mkdir -p Temp/suns-live/out
node Temp/suns-motion/look.cjs trial along point keep root=../trial which=$W say=THE_TRIAL & A=$!
node Temp/suns-motion/look.cjs page real keep which=$W say=THE_PAGE & B=$!
wait $A; wait $B
cd Temp/suns-motion/out
node ../../suns-live/beside.cjs trial.raw page.raw
node ../halo.cjs .. trial page || true
ffmpeg -y -loglevel error -i trial.mp4 -i page.mp4 -filter_complex vstack=2 -c:v libx264 -preset medium -crf 18 -maxrate 17M -bufsize 20M -movflags +faststart ../../suns-live/out/film-$W.mp4
cp page.mp4 ../../suns-live/out/page-$W.mp4; cp page-still-*.png trial-still-*.png page.json trial.json ../../suns-live/out/
rm -f *.raw
