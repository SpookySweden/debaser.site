# The suns one flies among, C to WebAssembly to text: bash Temp/posts2/build-suns.sh (GitHub's Linux has clang)
set -e
cd "$(dirname "$0")/../.."
T=$(mktemp -d)
clang --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -Wno-unused-variable -c Temp/posts2/suns.c -o $T/suns.o
$(ls /usr/bin/wasm-ld* | sort -V | tail -1) --no-entry --export-memory --strip-all --max-memory=268435456 $T/suns.o -o $T/suns.wasm
OUT="$T/suns.wasm" node -e '
const b = require("fs").readFileSync(process.env.OUT), t = b.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
require("fs").writeFileSync("app/lib/backdrops/starfieldplus/arms-suns-kernel.ts", `/** The suns one flies among (\`arms-suns.ts\`) as WebAssembly: our own few sums, no library. Made from \`Temp/posts2/suns.c\` by \`Temp/posts2/build-suns.sh\`; never edited by hand. */\nexport const SUNS =\n${t};\n`);
console.log("KERNEL", b.length, "bytes");'
rm -r $T
