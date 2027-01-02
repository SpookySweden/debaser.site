#!/usr/bin/env bash
# The road's page built at GitHub for the laptop to ride (laptop.cjs), and looked at once there, with the processor.   bash Temp/WHOLE-RIDE/made.sh
cd "$(dirname "$0")/../.." || exit 2
rm -rf .next; node --max-old-space-size=14000 Temp/WHOLE-UNIVERSE/page.cjs Temp/WHOLE-RIDE/ride.cjs --soft --stages whole | tee made.log; grep -q "^RIDE" made.log || { echo "NOT MADE: the page was not built, or did not draw"; exit 1; }
mkdir -p Temp/WHOLE-RIDE/made && tar -czhf Temp/WHOLE-RIDE/made/next.tgz --exclude=.next/cache --exclude=.next/dev --exclude=.next/node_modules .next package.json next.config.ts public/truemap && ls -l Temp/WHOLE-RIDE/made
