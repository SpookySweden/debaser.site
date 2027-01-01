# The twins' kernel, C to WebAssembly to text: bash Temp/map-at-rest/build.sh (GitHub's Linux has clang)
set -e
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}
$C --target=wasm32 -O3 -msimd128 -ffp-contract=off -nostdlib -ffreestanding -mbulk-memory -Wall -c Temp/map-at-rest/twins.c -o /tmp/twins.o
wasm-ld-$V --no-entry --export-memory --strip-all --max-memory=268435456 /tmp/twins.o -o /tmp/twins.wasm
node -e '
const b = require("fs").readFileSync("/tmp/twins.wasm"), t = b.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
require("fs").writeFileSync("app/lib/backdrops/cyclical/twins-kernel.ts", `/** The twins of the web\x27s specks (\`twins.ts\`) as WebAssembly: our own few sums, no library. Made from \`Temp/map-at-rest/twins.c\` by \`Temp/map-at-rest/build.sh\`; never edited by hand. */\nexport const TWIN =\n${t};\n`);
console.log("KERNEL", b.length, "bytes");'
