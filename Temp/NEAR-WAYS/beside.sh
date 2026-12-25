# Today beside the new, by the same hand, wholly on GitHub's computer: bash Temp/NEAR-WAYS/beside.sh <out folder> <case> <first roll> <seconds> [seconds between rolls]
set -e
command -v ffmpeg >/dev/null || { sudo apt-get update -qq; sudo apt-get install -y -qq ffmpeg fonts-dejavu-core >/dev/null; }
O=$1; C=$2; mkdir -p "$O" /tmp/n
export FIRST=$3 SECS=$4 EVERY=${5:-0.32}
node Temp/NEAR-WAYS/ride.cjs /tmp/n $C film > /tmp/n/today.txt 2>&1 &
NEAR=1 node Temp/NEAR-WAYS/ride.cjs /tmp/n $C film > /tmp/n/new.txt 2>&1 || { tail -20 /tmp/n/new.txt; exit 1; }
wait
grep -hE "FILM|LEAPS|BAND" /tmp/n/today.txt /tmp/n/new.txt || true
F=$(ls /usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf 2>/dev/null || fc-list | grep -i bold | head -1 | cut -d: -f1)
ffmpeg -v error -y -i /tmp/n/$C-film-today.mp4 -i /tmp/n/$C-film-new.mp4 -filter_complex "[0:v]scale=900:484:flags=neighbor,pad=904:536:0:52:0x101010,drawtext=fontfile=$F:text='TODAY':x=14:y=10:fontsize=32:fontcolor=0xffd070[a];[1:v]scale=900:484:flags=neighbor,pad=900:536:0:52:0x101010,drawtext=fontfile=$F:text='NEW':x=14:y=10:fontsize=32:fontcolor=0xffd070[b];[a][b]hstack" -c:v libx264 -crf 18 -preset slow -pix_fmt yuv420p -movflags +faststart "$O/$C-today-beside-new.mp4"
ffmpeg -v error -y -i "$O/$C-today-beside-new.mp4" -vf "fps=1,scale=1000:-2:flags=lanczos,tile=2x$(( ($SECS + 1) / 2 ))" -frames:v 1 "$O/$C-beside-sheet.png"
sed "s|C:/DEBASER-TOOLS/ffmpeg/bin/ffmpeg.exe|ffmpeg|" Temp/NEAR-WAYS/film-look.cjs > /tmp/n/look.cjs
for k in today new; do node /tmp/n/look.cjs /tmp/n/$C-film-$k.mp4; done
cp /tmp/n/$C-film-new.mp4 "$O/"
