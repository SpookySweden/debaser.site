# The new look in the page as it is served, a real wheel; one sheet comes home: bash Temp/NEAR-WAYS/page.sh <out folder> <case>
set -e
mkdir -p "$1"; NEAR=1 node Temp/NEAR-WAYS/page.cjs /tmp/p $2 2 | tail -45 | cut -c1-230
ls /tmp/p/*.png | wc -l
node Temp/NEAR-WAYS/sheet.cjs "$1/built-$2.png" 4 480 $(ls /tmp/p/$2-page-*.png | tail -36)
