# Built, then the proof and its planted fault: bash Temp/FAST/body.sh
set -e; bash Temp/FAST/compile.sh; cp Temp/shots/fast-built/body.wasm Temp/FAST/; node Temp/FAST/bodybench.cjs Temp/shots/fast-body; node Temp/FAST/bodybench.cjs Temp/shots/fast-body-plant --plant --frames 40
