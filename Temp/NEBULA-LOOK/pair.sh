# One flight as a film, by this branch (after) or with one file as another commit has it (before), on GitHub's Linux computer: bash Temp/NEBULA-LOOK/pair.sh <name> before:<commit>|after <film.cjs options>
set -e
N=$1; W=$2; shift 2; O=Temp/shots; mkdir -p $O
(sudo apt-get install -y -q ffmpeg > /dev/null 2>&1) &
case $W in before:*) git checkout -q "${W#before:}" -- app/lib/backdrops/starfieldplus/nebula/march.ts; git diff --cached --stat | cat;; esac
node Temp/nebula-body/film.cjs $O on=1 pick=new stars=in every=14 cell=5 lag=laptop steady=1 name=$N "$@"
wait
S=$(node -p "const q=require('./$O/$N.film.json');q.w+'x'+q.h")
ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s $S -r 30 -i $O/$N.rgb -vf scale=1920:1080:flags=neighbor -c:v libx264 -preset slow -crf 19 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -movflags +faststart $O/$N.mp4
rm $O/$N.rgb; ffprobe -v error -show_entries format=duration,size -of csv=p=0 $O/$N.mp4
