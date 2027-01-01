# The webs and the cloths, made anew on each computer (they come out the same each time): bash make.sh <folder> "<depths>" "<angles>"
set -e
cd "$(dirname "$0")"; W=$1; mkdir -p "$W/nest"
( while sleep 60; do echo "room $(date -u +%H:%M) $(free -m | awk '/Mem:/{printf "used %s of %s MB, left %s", $3, $2, $7} /Swap:/{printf "; on the disk %s", $3}')"; done ) & trap "kill $!" EXIT      # (so that, if the computer goes, one knows why)
pip install -q --break-system-packages numpy numba scipy pillow
for k in 1 2 3 4 5 6; do
  case " 4 5 ${2//7/6} " in *" $k "*) node --max-old-space-size=9000 web.cjs "$W/n$k" --deep $k --places one-place.json $([ $k = 6 ] && echo --tiles 12) | tail -2;; esac
done
python3 measure.py "$W"
for k in $2; do for a in $3; do echo "$k $a"; done; done | grep -v '6 across' > "$W/todo"
one() { NUMBA_NUM_THREADS=$1 xargs -r -P $2 -L 1 python3 nested.py "$W" "$W/nest"; }
if grep -q '^[1-5]' "$W/todo"; then grep '^[1-5]' "$W/todo" > "$W/small"; head -1 "$W/small" | one 4 1; tail -n +2 "$W/small" | one 2 3; fi      # (the first alone: it compiles for the others)
if grep -q '^7' "$W/todo"; then sudo fallocate -l 14G /more && sudo chmod 600 /more && sudo mkswap /more > /dev/null && sudo swapon /more; free -g | tail -2; fi
if grep -q '^[67]' "$W/todo"; then rm -f "$W/n4/"low-*; grep '^[67]' "$W/todo" | one 4 1; fi      # (the sixth is large: one at a time)
free -g | head -2; df -h /tmp | tail -1; du -sh "$W"
if [ -n "$5" ]; then mkdir -p out; mv "$W/nest" "$W/rope.json" out/; fi      # (to be kept: node scripts/fleet.cjs ... --keep Temp/WAY-IN/out --days 7)
