# One slow zoom: from the whole galaxy into a cloud and out again, on GitHub's Linux computer: bash Temp/NEBULA-LOOK/zoom.sh <name> <cell: 4 or 5> [options of nebula-body/film.cjs, as which=3 cloud=3146704999 every=14]
set -e
N=$1; C=$2; shift 2; O=Temp/shots/nebula-zoom; mkdir -p $O
(sudo apt-get install -y -q ffmpeg > /dev/null 2>&1) &
node Temp/nebula-body/film.cjs $O name=$N on=1 pick=new stars=in every=14 cell=$C "$@"
wait
W=$((1920 / C)); H=$((1080 / C))
ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s ${W}x${H} -r 30 -i $O/$N.rgb -vf scale=1920:1080:flags=neighbor -c:v libx264 -preset slow -crf 20 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -movflags +faststart $O/$N.mp4
rm $O/$N.rgb; D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $O/$N.mp4); echo "seconds $D"
for n in 1 2 3 4 5 6 7 8 9 10 11 12; do T=$(node -p "($D*($n-0.5)/12).toFixed(2)"); ffmpeg -v error -y -ss $T -i $O/$N.mp4 -frames:v 1 -vf scale=960:-1:flags=area $O/$N-$(printf %02d $n).png; done
ffmpeg -v error -y -pattern_type glob -i "$O/$N-*.png" -vf tile=3x4 -frames:v 1 $O/sheet-$N.png; rm $O/$N-??.png
