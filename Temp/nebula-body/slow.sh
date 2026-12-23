# One slow zoom into a new cloud and out, BEFORE beside NEW, on GitHub's Linux computer: bash Temp/nebula-body/slow.sh [nth]
set -e
O=Temp/shots/nebula-slow; mkdir -p $O
(sudo apt-get install -y -q ffmpeg fonts-dejavu-core > /dev/null 2>&1) &
A="pick=new stars=${2:-in} every=14 nth=${1:-0}"; P="${3:+parts=$3}"; A="$A which=${4:-0}"
node Temp/nebula-body/film.cjs $O name=before on=0 $A &
node Temp/nebula-body/film.cjs $O name=next on=1 tree=proto $A $P &
wait
F=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
IN="-f rawvideo -pix_fmt rgb24 -s 480x270 -r 30"
ffmpeg -v error -y $IN -i $O/before.rgb $IN -i $O/next.rgb -filter_complex "[0]scale=1440:810:flags=neighbor,pad=1456:950:0:140:0x202020,drawtext=fontfile=$F:text='BEFORE':fontsize=96:fontcolor=white:x=(1440-tw)/2:y=26[a];[1]scale=1440:810:flags=neighbor,pad=1456:950:16:140:0x202020,drawtext=fontfile=$F:text='NEW':fontsize=96:fontcolor=0xffd84a:x=16+(1440-tw)/2:y=26[b];[a][b]hstack" -c:v libx264 -preset slow -crf 21 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -movflags +faststart $O/slow-zoom-before-and-new.mp4
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $O/slow-zoom-before-and-new.mp4); echo "seconds $D"
[ -n "$D" ] || exit 1; for n in 1 2 3 4 5 6 7 8 9 10 11 12; do T=$(node -p "($D*($n-0.5)/12).toFixed(2)"); ffmpeg -v error -y -ss $T -i $O/slow-zoom-before-and-new.mp4 -frames:v 1 -vf scale=1456:-1 $O/still-$(printf %02d $n).png; done
# Every fifth of a second of the new side, thirty to a sheet: to be looked THROUGH, not sampled.
ffmpeg -v error -y $IN -i $O/next.rgb -vf "fps=6,scale=480:270:flags=neighbor,tile=5x6:padding=4:color=gray" $O/look-%02d.png
rm $O/*.rgb
