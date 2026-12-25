# The gas's kernel (gas.c) to WebAssembly and into the page's code, where clang is: bash Temp/hearth/build-gas.sh   (no library; a cloud computer has clang)
set -e
cd "$(dirname "$0")/../.."; T=$(mktemp -d)
clang --version | head -1
clang --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -c Temp/hearth/gas.c -o "$T/gas.o"
wasm-ld --no-entry --export-memory --max-memory=268435456 --strip-all "$T/gas.o" -o "$T/gas.wasm"
node -e '
const b=require("fs").readFileSync(process.argv[1]).toString("base64");
require("fs").writeFileSync("app/lib/backdrops/cyclical/hearth-kernel.ts", `/** The moving part of a galaxy\x27s gas (\x60hearth-gas.ts\x60) as WebAssembly: our own few sums, no library. Made from \x60Temp/hearth/gas.c\x60 by \x60Temp/hearth/build-gas.sh\x60; never edited by hand. */\nexport const KERNEL =\n${b.match(/.{1,180}/g).map((l)=>`  \x27${l}\x27`).join(" +\n")};\n`);
console.log(b.length+" letters")' "$T/gas.wasm"
