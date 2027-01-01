# Lays cloth 90 ready (levels 1 to 6, run 53085405470) and the tools: . load.sh
set -e
cd "$(dirname "${BASH_SOURCE[0]}")"; W=/tmp/w; mkdir -p $W/nest out
find /tmp/taken -name "*-90.npz" -exec mv -t $W/nest {} +; cp "$(find /tmp/taken -name rope.json | head -1)" $W/rope.json; rm -rf /tmp/taken; ls -l $W/nest
pip install -q --break-system-packages numpy numba scipy pillow
