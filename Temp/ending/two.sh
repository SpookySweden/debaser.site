#!/usr/bin/env bash
# The cost of the ending with this commit and with an older one, by turns on ONE computer (they differ by half from one to the next; at GitHub only: it lays the other's code over this copy).   bash Temp/ending/two.sh <older sha> <universe> [<shake, ms>]
[ -n "$GITHUB_ACTIONS" ] || { echo "only at GitHub"; exit 2; }
git fetch -q --depth 1 origin "$1" || exit 2; now=$(git rev-parse HEAD); old=$(git rev-parse FETCH_HEAD); grep -m1 "model name" /proc/cpuinfo
for n in 1 2; do
  git checkout -q "$old" -- app && node Temp/ending/cost-december.cjs was on --n "$2" --shake "${3:-0}" | grep COST
  git checkout -q "$now" -- app && node Temp/ending/cost-december.cjs now on --n "$2" --shake "${3:-0}" | grep COST
done
