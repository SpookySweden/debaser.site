#!/bin/bash
# All cloths of the flight, by lane C's nested.py: three planes (0, 60, 120) and the three between (30, 90, 150), five depths. Two at a time.
cd "$(dirname "$0")/../WEAVE-C"; B=../WEAVE-B/kept; for k in 1 2; do [ -f $B/n/n$k/web.json ] || node --max-old-space-size=5000 web.cjs $B/n/n$k --deep $k --places one-place.json; done
export NUMBA_NUM_THREADS=2; for a in 0 60 120 30 90 150; do for k in 5 4 3 2 1; do [ -f $B/nest/$k-$a.npz ] || echo $k $a; done; done | xargs -P 2 -L 1 python3 nested.py $B/n $B/nest
