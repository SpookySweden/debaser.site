# Pictures from cloths an earlier run made (node scripts/fleet.cjs ... --take <that run>): bash draw.sh name:key=value,... name:...
set -e
cd "$(dirname "$0")"; W=/tmp/w; mkdir -p $W/nest out
find /tmp/taken -name '*.npz' -exec mv -t $W/nest {} +; cp "$(find /tmp/taken -name rope.json | head -1)" $W/rope.json; ls $W/nest | wc -l
pip install -q --break-system-packages numpy numba scipy pillow
ROOM=1 python3 still.py $W out "$@"
