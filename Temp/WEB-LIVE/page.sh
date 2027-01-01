# The page itself at GitHub, with the cloth an earlier run packed (--take): bash Temp/WEB-LIVE/page.sh [--by card|kernel|own] [--built] [--only ...]
set -e
cd "$(dirname "$0")/../.."; C=$(dirname "$(find /tmp/taken -name cloth.json | head -1)"); mkdir -p /tmp/cloths; ln -sfn "$C" /tmp/cloths/90-1; export OMEGA_CLOTH_DIR=/tmp/cloths; node Temp/run-mock-drive.cjs scripts/drive-omega-approach.cjs "$@"
