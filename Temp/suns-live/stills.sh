# Today beside new, and the kernel as made here, into Temp/suns-live/out: bash Temp/suns-live/stills.sh <young | middle | old> [light-years] [NAME=value of ANY_SUN's ...]
set -e
cd "$(dirname "$0")/../.."; bash Temp/every-speck/build.sh; mkdir -p Temp/suns-live/out
node Temp/every-speck/still.cjs "$1" "${2:-1000,100,20}" "${@:3}"; cp Temp/every-speck/out/still-*.png app/lib/backdrops/cyclical/suns-by-address-kernel.ts Temp/suns-live/out/
[ -n "$STILL_SUN" ] && for w in Temp/suns-live/out/still-*.png; do mv $w ${w%.png}-$STILL_SUN.png; done
node Temp/suns-live/great.cjs "$1" 1000 & node Temp/suns-live/great.cjs "$1" 100 & wait
