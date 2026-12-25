#!/usr/bin/env bash
# Step 7: "after" and the boards, from the commit one stands on (commit first: the board draws what git has).
#   bash Temp/bones-day/7-after.sh <before commit> [out folder]      LAND_BOARD_KEPT: where rounds are kept; BOARD_SEED=<land key>: a land with the same heights is there already
# Three rounds: before; after from the old stands (they go up or down with the ground, nothing else); after from the landing found anew. Two boards: before | old stands, before | the new landing.
set -euo pipefail
cd "$(dirname "$0")/../.."; WAS=$1; OUT=${2:-docs/lanes/bones-day/boards}; T0=$(date +%s); L=$(mktemp)
node Temp/bones-day/7-round.cjs "$WAS" --quick;  echo "before     $(( $(date +%s) - T0 )) s"
node Temp/bones-day/7-round.cjs HEAD --quick;    echo "old stands $(( $(date +%s) - T0 )) s"
node -e 'const l=require("./Temp/bones-day/landings.json").film;require("fs").writeFileSync(process.argv[1],JSON.stringify({...l.landing,world:l.world}))' "$L"
BOARD_LANDING=$L node Temp/bones-day/7-round.cjs HEAD --quick; echo "new landing $(( $(date +%s) - T0 )) s"
W1=Temp/bones-day/words-old-stands.json; W2=Temp/bones-day/words-new-landing.json; [ -f $W1 ] || echo '{}' > $W1; [ -f $W2 ] || echo '{}' > $W2
node Temp/land-board/board.cjs HEAD --against "$WAS" --quick --named all --title "BEFORE, AND THE NEW LAND FROM THE OLD STANDS" --words $W1 --out "$OUT/old-stands"
BOARD_LANDING=$L node Temp/land-board/board.cjs HEAD --against "$WAS@old" --quick --named all --title "BEFORE, AND THE NEW LAND FROM ITS NEW LANDING" --words $W2 --out "$OUT/new-landing"
echo "boards     $(( $(date +%s) - T0 )) s"
