# A ride and its sheet, wholly on GitHub's computer: bash Temp/NEAR-WAYS/strip.sh <out folder> <case> <way> <first still> <last still> [every, 1]
set -e
mkdir -p "$1" /tmp/s; NEAR=1 node Temp/NEAR-WAYS/ride.cjs /tmp/s $2 $3 | grep -E "roll (2|6|10|14|18|22) in|stills in" | cut -c1-260
node Temp/NEAR-WAYS/sheet.cjs "$1/new-$2-$3.png" 3 600 $(ls /tmp/s/$2-$3-*.png | sed -n "$4,$5p" | awk -v e=${6:-1} 'NR%e==0'); cp /tmp/s/$2-$3.json "$1/"
