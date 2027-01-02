# How restless a turn is with other numbers: bash Temp/suns-live/calm.sh <young | middle | old> "<open=.. most=.. dulls=..>" ...      (each its own film's counts, no film kept)
cd "$(dirname "$0")/../.."
which ffmpeg > /dev/null || (sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg > /dev/null)
W=$1; shift; bash Temp/every-speck/build.sh; n=0; mkdir -p Temp/suns-live/out
for v in "$@"; do n=$((n+1)); (echo "CALM $W [$v] $(node Temp/suns-motion/look.cjs c$n real at=500 turn=1 secs=6 which=$W also=176,180 $v | grep -oE 'flashes [0-9]+, leaps [0-9]+|greatest.*')"; for k in 176 180; do cp Temp/suns-motion/out/c$n-at-$k.png "Temp/suns-live/out/calm-$W-$(echo $v | tr ' =' '-_')-$k.png"; done) & [ $((n % 3)) = 0 ] && wait; done; wait
