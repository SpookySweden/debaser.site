#!/bin/sh
# A film at GitHub: gets ffmpeg first (once a fetch hung for nine minutes, so it is cut off and begun again), then films. At real pace, and its first seconds four times as slow. sh Temp/black-holes/pulse-film.sh <universe> <minute>
for k in 1 2 3; do
  command -v ffmpeg >/dev/null && break
  sudo dpkg --configure -a >/dev/null 2>&1
  timeout 60 sudo apt-get update -qq && timeout 90 sudo apt-get install -y -qq ffmpeg >/dev/null 2>&1
done
node Temp/black-holes/pulse-film.cjs Temp/shots/pulse.mp4 "$@" && node Temp/black-holes/pulse-film.cjs Temp/shots/pulse-slow.mp4 "$@" --from -0.4 --to 3 --slow 4
