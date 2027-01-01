# The floor's kernel into the page's code, where clang is (a cloud computer): bash Temp/WEB-LIVE/build-kernel.sh [out.ts]
set -e
mkdir -p "$(dirname "${1:-x}")"; [ -n "$1" ] && set -- "$(realpath "$1" 2>/dev/null || echo "$PWD/$1")"
cd "$(dirname "$0")"; ROOT=$(cd ../..; pwd); OUT=${1:-$ROOT/app/lib/backdrops/cyclical/cloth-kernel-code.ts}; T=$(mktemp -d); python3 approach.py
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}; $C --version | head -1
$C --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -c approach.c -o "$T/a.o"; wasm-ld-$V --no-entry --export-memory --max-memory=1073741824 --strip-all "$T/a.o" -o "$T/a.wasm"
node -e '
const b=require("fs").readFileSync(process.argv[1]).toString("base64");
require("fs").writeFileSync(process.argv[2], `/** The floor of THE APPROACH (\x60cloth-kernel.ts\x60) as WebAssembly: our own few sums, no library. Made from \x60Temp/WEB-LIVE/approach.py\x60 by \x60Temp/WEB-LIVE/build-kernel.sh\x60; never edited by hand. */\nexport const KERNEL =\n${b.match(/.{1,180}/g).map((l)=>`  \x27${l}\x27`).join(" +\n")};\n`);
console.log("KERNEL "+b.length+" letters")' "$T/a.wasm" "$OUT"
