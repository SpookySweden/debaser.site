# The pictures and the film of a flight into a cloud, before (a commit) and after, on GitHub's Linux computer: bash Temp/NEBULAE/film.sh <commit before>
set -e
O=Temp/shots/nebulae-3; mkdir -p $O /tmp/old
git fetch -q --depth 1 origin "$1" && git archive "$1" app/lib | tar -x -C /tmp/old
sudo apt-get install -y -q ffmpeg > /dev/null
node Temp/NEBULAE/look.cjs $O tree=/tmp/old name=before seed=1299731543 from=103 size=480x270 stops=1.25,1,0.75,0.55 share=0.87 film=1 &
node Temp/NEBULAE/look.cjs $O name=after seed=1299731543 from=103 size=480x270 stops=1.25,1,0.75,0.55 share=0.87 film=1 &
wait
for n in before after; do ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 480x270 -r 30 -i $O/$n.rgb -vf scale=1920:1080:flags=neighbor -c:v libx264 -preset slow -crf 20 -maxrate 6M -bufsize 12M -pix_fmt yuv420p -movflags +faststart $O/$n-flying-in.mp4; rm $O/$n.rgb; ffprobe -v error -show_entries format=duration,size -of csv=p=0 $O/$n-flying-in.mp4; done
