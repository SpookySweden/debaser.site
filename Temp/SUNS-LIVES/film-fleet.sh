# The film made whole on one of GitHub's computers: parts, joined, a sheet. sh Temp/SUNS-LIVES/film-fleet.sh <name> <shots,>
set -e
command -v ffmpeg >/dev/null || { sudo apt-get update -qq; sudo apt-get install -y -qq ffmpeg fonts-dejavu-core >/dev/null; }
mkdir -p Temp/SUNS-LIVES/out Temp/SUNS-LIVES/parts
node Temp/SUNS-LIVES/film-all.cjs Temp/SUNS-LIVES/parts 4 "$2"
node Temp/SUNS-LIVES/film-join.cjs Temp/SUNS-LIVES/parts "Temp/SUNS-LIVES/out/$1.mp4" "$2"
ffmpeg -y -v error -i "Temp/SUNS-LIVES/out/$1.mp4" -vf "fps=1/3,scale=640:-1:flags=neighbor,tile=4x5" -frames:v 1 "Temp/SUNS-LIVES/out/$1-sheet.png"
