# The way through the disc, C to WebAssembly to text: bash Temp/posts/build-haze.sh (GitHub's Linux has clang)
set -e
cd "$(dirname "$0")/../.."
T=$(mktemp -d)
clang --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -Wno-unused-variable -c Temp/posts/haze.c -o $T/haze.o
$(ls /usr/bin/wasm-ld* | sort -V | tail -1) --no-entry --export-memory --strip-all --max-memory=268435456 $T/haze.o -o $T/haze.wasm
OUT="$T/haze.wasm" node -e '
const b = require("fs").readFileSync(process.env.OUT), t = b.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
require("fs").writeFileSync("app/lib/backdrops/starfieldplus/posts-haze-kernel.ts", `/** The way through a galaxy\x27s disc (\`posts-haze.ts\`) as WebAssembly: our own few sums, no library. Made from \`Temp/posts/haze.c\` by \`Temp/posts/build-haze.sh\`; never edited by hand. */\nexport const HAZE =\n${t};\n`);
console.log("KERNEL", b.length, "bytes");'
rm -r $T
