#!/bin/sh
# The first four depths of a folder on one sheet. sh Temp/WEB-HAIRS/four.sh <folder> [turn]
cd "$1" && ffmpeg -v error -y -i 1-${2:-0}.png -i 2-${2:-0}.png -i 3-${2:-0}.png -i 4-${2:-0}.png -filter_complex "[0][1]hstack[x];[2][3]hstack[y];[x][y]vstack,scale=iw*0.625:-1:flags=area" all-${2:-0}.png
