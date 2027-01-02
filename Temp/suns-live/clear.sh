# One sun to read: the same places without the suns, with them, and with ?clear=1: bash Temp/suns-live/clear.sh <young | middle | old>
set -e
cd "$(dirname "$0")/../.."; bash Temp/every-speck/build.sh; mkdir -p Temp/suns-live/out
node Temp/suns-live/read.cjs before $1 off & node Temp/suns-live/read.cjs now $1 on & node Temp/suns-live/read.cjs clear $1 on clear & wait
cp app/lib/backdrops/cyclical/suns-by-address-kernel.ts Temp/suns-live/out/
