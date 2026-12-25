#!/bin/sh
# The pictures of way.cjs as a film, each cell two dots: sh Temp/ONE-CLOTH/film.sh <folder> <film.mp4>
ffmpeg -loglevel error -y -framerate 20 -i "$1/%04d.png" -vf scale=iw*2:ih*2:flags=neighbor -c:v libx264 -crf 22 -preset medium -pix_fmt yuv420p -movflags +faststart "$2"
