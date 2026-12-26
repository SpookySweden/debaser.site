# The kernel that lays the clouds evenly, C to WebAssembly to text: bash Temp/evenly/build.sh (GitHub's Linux has clang)
set -e
C=$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1); V=${C##*-}; O=$(mktemp -d)
$C --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -mnontrapping-fptoint -c Temp/evenly/evenly.c -o $O/evenly.o
wasm-ld-$V --no-entry --export-memory --strip-all --max-memory=268435456 $O/evenly.o -o $O/evenly.wasm
node -e '
const b = require("fs").readFileSync(process.argv[1]), t = b.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
require("fs").writeFileSync("app/lib/backdrops/starfieldplus/nebula/evenly-kernel.ts", `/** Clouds laid evenly (\`evenly.ts\`), as WebAssembly: our own few sums, no library. Made from \`Temp/evenly/evenly.c\` by \`Temp/evenly/build.sh\`; never edited by hand. */\nexport const EVENLY =\n${t};\n`);
console.log("KERNEL", b.length, "bytes");' $O/evenly.wasm
rm -r $O
