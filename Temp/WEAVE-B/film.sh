#!/bin/bash
# The film: film.sh [out.mp4]  (about a minute on four cores)
cd "$(dirname "$0")"; gcc -O3 -march=native -ffast-math -fopenmp film.c -o kept/film -lm 2>&1 | grep error; rm -rf kept/frames; mkdir -p kept/frames; ./kept/film out=kept/frames/ 2>&1 | tail -1
ffmpeg -y -v error -framerate 25 -i kept/frames/%04d.ppm -vf scale=1152:648:flags=neighbor -c:v libx264 -crf 30 -preset fast -pix_fmt yuv420p "${1:-stills/film.mp4}"; ls -la "${1:-stills/film.mp4}"
