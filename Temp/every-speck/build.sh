# The law's kernel, C to WebAssembly to text: bash Temp/every-speck/build.sh (GitHub's Linux has clang)
set -e
cd "$(dirname "$0")/../.."
T=$(mktemp -d)
clang --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -Wno-unused-variable -Wno-unused-function -c Temp/every-speck/crowd.c -o $T/crowd.o
$(ls /usr/bin/wasm-ld* | sort -V | tail -1) --no-entry --export-memory --strip-all --max-memory=268435456 $T/crowd.o -o $T/crowd.wasm
OUT="$T/crowd.wasm" node Temp/every-speck/packed.cjs
rm -r $T
