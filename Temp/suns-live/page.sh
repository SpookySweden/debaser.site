# The real page with ?suns=1, built on mock data and flown in Chromium: bash Temp/suns-live/page.sh <minute of the hour> ...      (GitHub, never SERVER)
set -e
cd "$(dirname "$0")/../.."
source Temp/suns-live/hooks.sh
bash Temp/every-speck/build.sh
git -c user.name=drive -c user.email=drive@localhost commit -qam "a copy for the drive"
node Temp/gas-way/built.cjs ../page HEAD | tail -3
code=0; for m in "$@"; do node -r ./Temp/worlds-let-go/chrome.cjs Temp/suns-live/page.cjs ../page Temp/suns-live/out/page $m || code=1; done; exit $code
