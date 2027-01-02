#!/bin/sh
# The rung filmed at GitHub: gets ffmpeg first (as film.sh). sh Temp/black-holes/one-grid.sh <out.mp4> <universe:share from:minutes>
for k in 1 2 3; do
  command -v ffmpeg >/dev/null && break
  sudo dpkg --configure -a >/dev/null 2>&1
  timeout 60 sudo apt-get update -qq && timeout 90 sudo apt-get install -y -qq ffmpeg >/dev/null 2>&1
done
exec node Temp/black-holes/one-grid.cjs film "$@"
