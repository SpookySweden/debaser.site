set -e
cd "$(dirname "$0")/../.."; C=$(dirname "$(find /tmp/taken -name cloth.json | head -1)"); mkdir -p Temp/WEB-LIVE/out; node Temp/WEB-LIVE/grow.cjs "$C" Temp/WEB-LIVE/out
