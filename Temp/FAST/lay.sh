# Built, then both proofs: bash Temp/FAST/lay.sh
set -e; bash Temp/FAST/compile.sh; cp Temp/shots/fast-built/web.wasm Temp/FAST/; node Temp/FAST/lay.cjs Temp/shots/lay-flat; node --max-old-space-size=6000 Temp/FAST/lay.cjs Temp/shots/lay-block --block --dots 256
