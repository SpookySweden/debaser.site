# gas.c to WebAssembly on GitHub's computer (clang is there; nothing is installed at home): bash Temp/FAST/build.sh
set -e
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}; $C --version | head -1; ls /usr/bin/wasm-ld* || true
LD=$(ls /usr/bin/wasm-ld-$V /usr/lib/llvm-$V/bin/wasm-ld 2>/dev/null | head -1)
$C --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -c Temp/FAST/gas.c -o /tmp/gas.o
$LD --no-entry --export-memory --max-memory=268435456 /tmp/gas.o -o Temp/FAST/gas.wasm
ls -l Temp/FAST/gas.wasm; mkdir -p Temp/shots/fast-gas; cp Temp/FAST/gas.wasm Temp/shots/fast-gas/
node Temp/FAST/gasfast.cjs Temp/shots/fast-gas --old --times 3
