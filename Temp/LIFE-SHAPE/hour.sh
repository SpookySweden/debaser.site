#!/bin/bash
# The sheet of the hour out of a folder of stills: bash Temp/LIFE-SHAPE/hour.sh <folder> <out.png>
cd "$1" && python3 "$(dirname "$(readlink -f "$0")")/sheet.py" "$2" 2 12.png=12:00 27.png=27:00 40.png=40:00 44.png=44:00 46.5.png=46:30 48.png=48:00 50.png=50:00 within.png="50:00, FROM WITHIN"
