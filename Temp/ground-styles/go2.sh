#!/bin/sh
# As go.sh, but a picture keeps its folder (out/dusk/x.png comes home as <folder>/dusk/x.png): go2.sh <group> <folder> "cmd" ...
g=$1; f=$2; shift 2
t="Temp/ground-styles/$g.txt"; in="Temp/ground-styles/in-$g"
node scripts/fleet.cjs "$g" --keep Temp/ground-styles/out -- "$@" > "$t" 2>&1; code=$?
id=$(grep -o "runs/[0-9]*" "$t" | tail -1 | cut -d/ -f2)
mkdir -p "$in" "$f"
for n in 1 2 3; do gh run download "$id" -R SpookySweden/debaser.site -D "$in/$n" && break; sleep 5; done
for j in "$in"/*/job-*; do [ -d "$j" ] && cp -r "$j/." "$f/"; done
echo "fleet exit $code, $(find "$f" -name '*.png' | wc -l) pictures" >> "$t"
