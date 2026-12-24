# Only the kernels, C to WebAssembly: bash Temp/FAST/compile.sh
set -e
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}; mkdir -p Temp/shots/fast-built
for k in gas grains land fall web body; do [ -f Temp/FAST/$k.c ] || continue; $C --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -c Temp/FAST/$k.c -o /tmp/$k.o && wasm-ld-$V --no-entry --export-memory --max-memory=536870912 /tmp/$k.o -o Temp/shots/fast-built/$k.wasm; done; ls -l Temp/shots/fast-built
