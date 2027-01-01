#!/bin/sh
# A film at GitHub: gets ffmpeg first (once a fetch hung for nine minutes, so it is cut off and begun again), then films. sh Temp/black-holes/film.sh <what film.cjs takes>
for k in 1 2 3; do
  command -v ffmpeg >/dev/null && break
  sudo dpkg --configure -a >/dev/null 2>&1
  timeout 60 sudo apt-get update -qq && timeout 90 sudo apt-get install -y -qq ffmpeg >/dev/null 2>&1
done
exec node Temp/black-holes/film.cjs "$@"
