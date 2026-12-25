# The way in, the cloud from inside and once round, as a film with stills, on GitHub's Linux computer: bash Temp/NEBULA-LOOK/film.sh <name> <look.cjs options>
set -e
N=$1; shift; O=Temp/shots/nebula-look; mkdir -p $O
(sudo apt-get install -y -q ffmpeg > /dev/null 2>&1) &
node Temp/NEBULAE/look.cjs $O name=$N film=1 size=480x270 big=4 galaxy=0 stops=1.25,1,0.75,0.55 "$@"
wait
ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 480x270 -r 30 -i $O/$N.rgb -vf scale=1920:1080:flags=neighbor -c:v libx264 -preset slow -crf 19 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -movflags +faststart $O/$N.mp4
rm $O/$N.rgb; ffprobe -v error -show_entries format=duration,size -of csv=p=0 $O/$N.mp4
