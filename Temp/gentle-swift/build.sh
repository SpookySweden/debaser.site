# The slide's kernel, C to WebAssembly to text: bash Temp/gentle-swift/build.sh (GitHub's Linux has clang)
set -e
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}
$C --target=wasm32 -O3 -msimd128 -ffp-contract=off -nostdlib -ffreestanding -mbulk-memory -c Temp/gentle-swift/slide.c -o /tmp/slide.o
wasm-ld-$V --no-entry --export-memory --strip-all --max-memory=268435456 /tmp/slide.o -o /tmp/slide.wasm
node -e '
const b = require("fs").readFileSync("/tmp/slide.wasm"), t = b.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
require("fs").writeFileSync("app/lib/backdrops/cyclical/slide-kernel.ts", `/** The slide of the web\x27s specks (\`darkmatter.ts\`) as WebAssembly: our own few sums, no library. Made from \`Temp/gentle-swift/slide.c\` by \`Temp/gentle-swift/build.sh\`; never edited by hand. */\nexport const SLIDE =\n${t};\n`);
console.log("KERNEL", b.length, "bytes"); console.log(t.split("\n").map((l) => "TEXT " + l).join("\n"));'
