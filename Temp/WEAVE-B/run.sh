#!/bin/bash
# One picture: run.sh <name> <depth> [option=value ...]   ->  kept/<name>.png
cd "$(dirname "$0")"; [ weave.c -nt kept/weave ] && gcc -O3 -march=native -ffast-math -fopenmp weave.c -o kept/weave -lm 2>&1 | grep -E "error" | cut -c1-200; n=$1; k=$2; shift 2
L=$(python3 -c "import json;p=json.load(open('kept/places.json'))[$k-1];print('look='+','.join(map(str,p['look'])),'way='+','.join(map(str,p['way'])))")
./kept/weave deep=$k $L out=kept/$n.lit "$@" 2>&1 | tail -1
