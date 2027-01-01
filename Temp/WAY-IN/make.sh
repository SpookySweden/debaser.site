# The webs and the cloths, made anew on each computer (they come out the same each time): bash make.sh <folder> "<depths>" "<angles>"
set -e
cd "$(dirname "$0")"; W=$1; mkdir -p "$W/nest"
pip install -q --break-system-packages numpy numba scipy pillow
for k in 1 2 3 4 5 6; do
  case " 4 5 $2 " in *" $k "*) node --max-old-space-size=9000 web.cjs "$W/n$k" --deep $k --places one-place.json $([ $k = 6 ] && echo --tiles 11) | tail -2;; esac
done
python3 measure.py "$W"
export NUMBA_NUM_THREADS=2
for k in $2; do for a in $3; do echo "$k $a"; done; done > "$W/todo"
xargs -L 1 python3 nested.py "$W" "$W/nest" < <(head -1 "$W/todo")      # (the first alone: it compiles for the others)
tail -n +2 "$W/todo" | grep -v '^6' | xargs -r -P 3 -L 1 python3 nested.py "$W" "$W/nest"
rm -rf "$W/n4/"low-*                                                 # (room)
NUMBA_NUM_THREADS=4 xargs -r -L 1 python3 nested.py "$W" "$W/nest" < <(grep '^6' "$W/todo" | grep -v across)      # (the sixth is large: one at a time)
free -g | head -2; df -h /tmp | tail -1; du -sh "$W"
if [ -n "$5" ]; then mkdir -p out; mv "$W/nest" "$W/rope.json" out/; fi      # (to be kept: node scripts/fleet.cjs ... --keep Temp/WAY-IN/out --days 7)
