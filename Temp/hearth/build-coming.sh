# The coming disc's kernel, C to WebAssembly to text: bash Temp/hearth/build-coming.sh (GitHub's Linux has clang)
set -e
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}
$C --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -c Temp/hearth/coming.c -o /tmp/coming.o
wasm-ld-$V --no-entry --export-memory --strip-all --max-memory=268435456 /tmp/coming.o -o /tmp/coming.wasm
node -e '
const b = require("fs").readFileSync("/tmp/coming.wasm"), t = b.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
require("fs").writeFileSync("app/lib/backdrops/starfieldplus/hearth-coming-kernel.ts", `/** HEARTH\x27s disc while it comes (\`hearth-coming.ts\`) as WebAssembly: our own few sums, no library. Made from \`Temp/hearth/coming.c\` by \`Temp/hearth/build-coming.sh\`; never edited by hand. */\nexport const COMING =\n${t};\n`);
console.log("KERNEL", b.length, "bytes"); console.log(t.split("\n").map((l) => "TEXT " + l).join("\n"));'
