#!/usr/bin/env bash
# The page of this very commit built at GitHub for the laptop to ride (laptop.cjs), and ridden once there, short, with pictures.   bash Temp/galaxies-alive/made.sh <name>
cd "$(dirname "$0")/../.." || exit 2
name="${1:-page}"
out=Temp/galaxies-alive/out
mkdir -p "$out"
node Temp/run-mock-drive.cjs scripts/drive-omega-galaxies-ride.cjs --built --rounds 1 --seconds 4 --window 960x540 --detail high --shots "$out" | tee made.log
grep -q "^GREEN" made.log || { echo "NOT MADE: the page was not built, or did not draw"; exit 1; }
tar -czhf "$out/$name.tgz" --exclude=.next/cache --exclude=.next/dev --exclude=.next/node_modules .next package.json next.config.ts && ls -l "$out/$name.tgz"
