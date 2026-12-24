# A film on GitHub's Linux computer (ffmpeg is fetched first), then gone through picture by picture: bash Temp/nebula-near/film.sh <name> <see.cjs options>
command -v ffmpeg >/dev/null || { sudo apt-get update -qq; sudo apt-get install -y -qq ffmpeg >/dev/null; }
node Temp/nebula-near/see.cjs "$@" && node Temp/nebula-near/film-look.cjs Temp/shots/near/$1.mp4 Temp/shots/near/$1-sheet.png
