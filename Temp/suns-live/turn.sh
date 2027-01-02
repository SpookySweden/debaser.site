# The view turned by hand, today above and the suns below: bash Temp/suns-live/turn.sh <young | middle | old> [light-years, 500] [jerk, 1]
set -e
cd "$(dirname "$0")/../.."
which ffmpeg > /dev/null || (sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg > /dev/null)
W=$1; AT=${2:-500}; J=${3:-1}; mkdir -p Temp/suns-live/out
bash Temp/every-speck/build.sh
node Temp/suns-motion/look.cjs t-today today also=172,176,180,184 at=$AT turn=1 jerk=$J secs=6 which=$W say=TODAY & A=$!
node Temp/suns-motion/look.cjs t-suns real also=172,176,180,184 at=$AT turn=1 jerk=$J secs=6 which=$W say=THE_SUNS & B=$!
wait $A; wait $B
cd Temp/suns-motion/out
ffmpeg -y -loglevel error -i t-today.mp4 -i t-suns.mp4 -filter_complex vstack=2 -c:v libx264 -preset medium -crf 18 -maxrate 17M -bufsize 20M -movflags +faststart ../../suns-live/out/turn-$W-$AT-$J.mp4
for n in 172 176 180 184; do for w in today suns; do cp t-$w-at-$n.png ../../suns-live/out/at-$W-$n-$w.png; done; done
for k in 02 04; do cp t-suns-still-$k.png ../../suns-live/out/turn-$W-$AT-$J-suns-$k.png; cp t-today-still-$k.png ../../suns-live/out/turn-$W-$AT-$J-today-$k.png; done
