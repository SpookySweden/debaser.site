#!/usr/bin/env bash
# The page built at GitHub for another computer to ride (laptop.cjs), and looked at once there.   bash Temp/one-in-hand/made.sh
cd "$(dirname "$0")/../.." || exit 2
node Temp/run-mock-drive.cjs scripts/drive-omega-in-hand.cjs --built --rounds 1 --seconds 5 --warm 5 --window 480x270; R=$?
mkdir -p Temp/shots && tar -czhf Temp/shots/next.tgz --exclude=.next/cache --exclude=.next/dev --exclude=.next/node_modules .next package.json next.config.ts && ls -l Temp/shots/next.tgz
[ -s Temp/shots/next.tgz ] && echo "MADE (the drive itself ended with $R: one short round, no verdict)" && exit 0
exit 1
