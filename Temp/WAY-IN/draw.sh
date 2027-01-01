# Pictures from cloths an earlier run made (node scripts/fleet.cjs ... --take <that run>): bash draw.sh name:key=value,... name:...
# ONLY="90": only these cloths are laid ready (quicker, and less room). FILM="90 3 32": that share of the film instead (film.py), its pictures one square a cell
set -e
cd "$(dirname "$0")"; W=/tmp/w; mkdir -p $W/nest out
for a in ${ONLY:-*}; do find /tmp/taken $([ -d /tmp/more ] && echo /tmp/more) -name "*-$a.npz" -exec mv -t $W/nest {} +; done; cp "$(find /tmp/taken -name rope.json | head -1)" $W/rope.json; ls $W/nest | wc -l
pip install -q --break-system-packages numpy numba scipy pillow
if [ -n "$FILM" ]; then ROOM=1 python3 film.py $W out $FILM; else ROOM=1 python3 still.py $W out "$@"; fi
