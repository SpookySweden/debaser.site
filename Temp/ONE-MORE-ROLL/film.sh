#!/bin/sh
# sh Temp/ONE-MORE-ROLL/film.sh <folder of pictures> <out.mp4>
ffmpeg -v error -y -framerate 20 -i "$1/%04d.png" -c:v libx264 -crf "${3:-26}" -preset slow -pix_fmt yuv420p -movflags +faststart "$2" && ls -la "$2"
