# The kernel that looks at a cloud, C to WebAssembly to text: bash Temp/clouds-quick/build-looking.sh (GitHub's Linux has clang). The page's in numbers half as long, and beside this script the same text in whole-length ones, for the check.
set -e
cd "$(dirname "$0")/../.."
C=$(ls /usr/bin/clang-[0-9]* | grep -E 'clang-[0-9]+$' | sort -V | tail -1); V=${C##*-}; O=$(mktemp -d)
FLAGS="--target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -mnontrapping-fptoint -Wno-psabi"
$C $FLAGS -c Temp/clouds-quick/looking.c -o $O/half.o & $C $FLAGS -DDOUBLES -c Temp/clouds-quick/looking.c -o $O/whole.o & wait
for n in half whole; do wasm-ld-$V --no-entry --export-memory --strip-all $O/$n.o -o $O/$n.wasm; done
node -e '
const fs = require("fs"), [half, whole] = process.argv.slice(1).map((f) => fs.readFileSync(f)), text = half.toString("base64").match(/.{1,190}/g).map((l) => `  \x27${l}\x27`).join(" +\n");
fs.writeFileSync("app/lib/backdrops/starfieldplus/nebula/looking-kernel.ts", `/** A nebula looked at, four lines of sight at a time (\`looking.ts\`), as WebAssembly: our own few sums, no library. Made from \`Temp/clouds-quick/looking.c\` by \`Temp/clouds-quick/build-looking.sh\`; never edited by hand. */\nexport const LOOKING =\n${text};\n`);
fs.writeFileSync("Temp/clouds-quick/looking-double.wasm.txt", whole.toString("base64").match(/.{1,190}/g).join("\n") + "\n");
console.log("KERNEL", half.length, "bytes; in whole-length numbers", whole.length);' $O/half.wasm $O/whole.wasm
rm -r $O
