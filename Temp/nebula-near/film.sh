# A film on GitHub's Linux computer (ffmpeg is fetched first): bash Temp/nebula-near/film.sh <name> <see.cjs options>
command -v ffmpeg >/dev/null || { sudo apt-get update -qq; sudo apt-get install -y -qq ffmpeg >/dev/null; }
node Temp/nebula-near/see.cjs "$@"
