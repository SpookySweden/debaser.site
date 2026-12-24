# The kernels to WebAssembly on GitHub's computer (clang is there; nothing is installed at home): bash Temp/FAST/build.sh
set -e
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}; $C --version | head -1; mkdir -p Temp/shots/fast-built
for k in gas grains land; do
  $C --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -c Temp/FAST/$k.c -o /tmp/$k.o && wasm-ld-$V --no-entry --export-memory --max-memory=268435456 /tmp/$k.o -o Temp/FAST/$k.wasm && cp Temp/FAST/$k.wasm Temp/shots/fast-built/ && ls -l Temp/FAST/$k.wasm
done
node Temp/FAST/land.cjs --times 5; if node Temp/FAST/land.cjs --times 1 --plant; then echo "PLANT NOT SEEN"; exit 1; else echo "the planted fault is seen"; fi
