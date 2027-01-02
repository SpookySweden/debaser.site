# A check with the kernel made anew and the suns on for everybody: bash Temp/suns-live/with.sh check-a.cjs,check-b.cjs
set -e
cd "$(dirname "$0")/../.."; bash Temp/every-speck/build.sh
sed -i 's/on: false as boolean/on: true as boolean/' app/lib/backdrops/cyclical/suns-switch.ts; grep -q 'on: true as boolean' app/lib/backdrops/cyclical/suns-switch.ts
npm run -s checks -- --names "$1"
