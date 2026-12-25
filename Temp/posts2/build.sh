# The march with other clouds, C to WebAssembly to text: bash Temp/posts2/build.sh FA FAY PA QA FB (GitHub's Linux has clang)
set -e
f="$(node Temp/posts2/folds.cjs $*) $EXTRA"; echo "FLAGS $f"; sed "s/-nostdlib/-nostdlib $f/" Temp/posts/build-haze.sh > Temp/posts/build-one.sh; bash Temp/posts/build-one.sh; rm Temp/posts/build-one.sh
