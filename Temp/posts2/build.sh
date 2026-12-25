# The march with one way of stopping or another, C to WebAssembly to text: bash Temp/posts2/build.sh -DPLANES -DMOST_=34 (GitHub's Linux has clang)
set -e
sed "s/-nostdlib/-nostdlib $*/" Temp/posts/build-haze.sh > Temp/posts/build-one.sh; bash Temp/posts/build-one.sh; rm Temp/posts/build-one.sh
