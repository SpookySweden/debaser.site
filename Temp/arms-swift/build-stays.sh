# The disc's suns one by one, C to WebAssembly to text: bash Temp/arms-swift/build-stays.sh (GitHub's Linux has clang)
set -e
cd "$(dirname "$0")/../.."
T=$(mktemp -d)
clang --target=wasm32 -O3 -msimd128 -mnontrapping-fptoint -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -Wall -c Temp/arms-swift/stays.c -o $T/stays.o
$(ls /usr/bin/wasm-ld* | sort -V | tail -1) --no-entry --export-memory --strip-all --max-memory=268435456 $T/stays.o -o $T/stays.wasm
OUT="$T/stays.wasm" node -e '
const b = require("fs").readFileSync(process.env.OUT), t = b.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
require("fs").writeFileSync("app/lib/backdrops/starfieldplus/light-stays-kernel.ts", `/** The disc\x27s suns one by one (\`light-stays.ts\`) as WebAssembly: our own few sums, no library. Made from \`Temp/arms-swift/stays.c\` by \`Temp/arms-swift/build-stays.sh\`; never edited by hand. */\nexport const STAYS_KERNEL =\n${t};\n`);
console.log("KERNEL", b.length, "bytes");'
rm -r $T
