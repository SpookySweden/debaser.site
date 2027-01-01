# The map's own sheet: webs, cloths, pictures. bash own.sh pictures | hour <depth>
set -e
cd "$(dirname "$0")"; W=/tmp/w; mkdir -p $W/nest out; pip install -q --break-system-packages numpy numba scipy pillow
web() { node --max-old-space-size=9000 ../WAY-IN/web.cjs $W/n$1 --deep $1 --places $2 | tail -1; }
web 1 "$PWD/../WAY-IN/one-place.json"; python3 own.py first $W; 
if [ "$1" = pictures ]; then python3 own.py cloth $W 1; for k in 2 3 4 5; do web $k $W/place.json; python3 own.py cloth $W $k; rm -rf $W/n$k; done; python3 own.py draw $W out
else web $2 $W/place.json; python3 own.py hour $W $2 out; fi
