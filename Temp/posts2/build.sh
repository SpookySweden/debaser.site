# The march told otherwise, C to WebAssembly to text: EXTRA="-DGROUP=1" bash Temp/posts2/build.sh (GitHub has clang)
set -e
f="$EXTRA"; echo "FLAGS $f"; sed "s/-nostdlib/-nostdlib $f/" Temp/posts/build-haze.sh > Temp/posts/build-one.sh; bash Temp/posts/build-one.sh; rm Temp/posts/build-one.sh
