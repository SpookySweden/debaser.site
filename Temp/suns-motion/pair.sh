# The pair of films and the two over one another: bash Temp/suns-motion/pair.sh (needs ffmpeg)
set -e
cd "$(dirname "$0")/../.."
node Temp/suns-motion/look.cjs asis say=AS_IT_IS & A=$!
node Temp/suns-motion/look.cjs cure along point pass=0 say=WITH_THE_CURE & B=$!
wait $A; wait $B
cd Temp/suns-motion/out
ffmpeg -y -loglevel error -i asis.mp4 -i cure.mp4 -filter_complex vstack=2 -c:v libx264 -preset medium -crf 18 -maxrate 17M -bufsize 20M -movflags +faststart pair.mp4
ls -la *.mp4
