# A galaxy's clouds, C to WebAssembly to text: bash Temp/arms/build.sh (GitHub's Linux has clang)
set -e
cd "$(dirname "$0")/../.."
T=$(mktemp -d)
clang --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -c Temp/arms/clouds.c -o $T/a.o
$(ls /usr/bin/wasm-ld* | sort -V | tail -1) --no-entry --export-memory --strip-all --max-memory=536870912 $T/a.o -o $T/a.wasm
OUT="$T/a.wasm" node -e '
const b = require("fs").readFileSync(process.env.OUT), t = b.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
require("fs").writeFileSync("app/lib/backdrops/starfieldplus/arms-kernel.ts", `/** A galaxy\x27s clouds (\`arms-clouds.ts\`) as WebAssembly: our own few sums, no library. Made from \`Temp/arms/clouds.c\` by \`Temp/arms/build.sh\`; never edited by hand. */\nexport const ARMS_KERNEL =\n${t};\n`);
console.log("KERNEL", b.length, "bytes");'
rm -r $T
