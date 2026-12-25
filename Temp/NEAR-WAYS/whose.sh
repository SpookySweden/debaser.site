# Whose light is it: the same seconds of the film with each part off, in one sheet: bash Temp/NEAR-WAYS/whose.sh <out folder> <case> "<parts, one run each>" "<seconds>"
set -e
command -v ffmpeg >/dev/null || { sudo apt-get update -qq; sudo apt-get install -y -qq ffmpeg >/dev/null; }
O=$1; C=$2; mkdir -p "$O"; L=""
for p in $3; do ( mkdir -p /tmp/w-$p; NEAR=1 OFF=$p FIRST=${FIRST:-12} SECS=${SECS:-8} EVERY=0.32 node Temp/NEAR-WAYS/ride.cjs /tmp/w-$p $C film > /tmp/w-$p/log.txt 2>&1 || tail -5 /tmp/w-$p/log.txt ) & done; wait
for p in $3; do grep -hE "FILM|BAND|SUN|LEAPS" /tmp/w-$p/log.txt | sed "s/^/PART off $p /"; for s in $4; do ffmpeg -v error -y -ss $s -i /tmp/w-$p/$C-film-new.mp4 -frames:v 1 -vf scale=600:323:flags=neighbor /tmp/w-$p/at-$s.png; L="$L /tmp/w-$p/at-$s.png"; done; done
node Temp/NEAR-WAYS/sheet.cjs "$O/whose-$C.png" ${COLS:-$(echo $4 | wc -w)} 600 $L
