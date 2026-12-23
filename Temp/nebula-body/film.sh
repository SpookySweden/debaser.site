# The film, on GitHub's Linux computer: the same zoom, BEFORE beside NEW: bash Temp/nebula-body/film.sh
set -e
O=Temp/shots/nebula-body; mkdir -p $O
(sudo apt-get install -y -q ffmpeg fonts-dejavu-core > /dev/null 2>&1) &
node Temp/nebula-body/film.cjs $O name=before on=0 &
node Temp/nebula-body/film.cjs $O name=mended on=0 cure=stay,ownhollow &
node Temp/nebula-body/film.cjs $O name=next on=1 tree=proto &
wait
F=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
IN="-f rawvideo -pix_fmt rgb24 -s 480x270 -r 30"
side() { ffmpeg -v error -y $IN -i $O/$1.rgb $IN -i $O/$2.rgb -filter_complex "[0]scale=1440:810:flags=neighbor,pad=1456:950:0:140:0x202020,drawtext=fontfile=$F:text='BEFORE':fontsize=96:fontcolor=white:x=(1440-tw)/2:y=26[a];[1]scale=1440:810:flags=neighbor,pad=1456:950:16:140:0x202020,drawtext=fontfile=$F:text='$4':fontsize=96:fontcolor=0xffd84a:x=16+(1440-tw)/2:y=26[b];[a][b]hstack" -c:v libx264 -preset slow -crf 21 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -movflags +faststart $O/$3.mp4; }
side before next nebula-before-and-new "NEW" &
side before mended nebula-before-and-mended "NEW" &
wait
for t in 3 7 11 15 19 23 27 31; do ffmpeg -v error -y -ss $t -i $O/nebula-before-and-new.mp4 -frames:v 1 -vf scale=1456:-1 $O/still-$t.png; done
rm $O/*.rgb
for f in $O/*.mp4; do ffprobe -v error -show_entries format=duration,size -of csv=p=0 $f; done
