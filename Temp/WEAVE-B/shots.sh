#!/bin/bash
# The threads of all five stills, a few seconds: shots.sh   (the cloth about them: run.sh c1 1 lines=0, ... with the same view, once)
cd "$(dirname "$0")"; N="share=1 smooth=1 kinks=0.5 along=6 rounds=14"
./run.sh g1 1 $N lines=24000 length=.5 across=2 & ./run.sh g2 2 $N lines=10000 length=.7 across=2 & wait
./run.sh g3 3 $N lines=12000 length=.8 across=1.8 along=5 & ./run.sh g4 4 share=1 smooth=1 lines=16000 across=2.5 along=20 rounds=10 every=2.2e-5 bright=.55 round=20 aside=-.12 below=-.02 & wait
./run.sh g5 5 $N lines=8000 across=4 rounds=20 every=2.2e-4 bright=1.3 round=90 below=.35 aside=.2
