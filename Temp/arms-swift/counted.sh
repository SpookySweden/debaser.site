# The clouds' kernel with counters and a clock in it (Temp only, never the page's): bash Temp/arms-swift/counted.sh <clouds.c> <out.wasm>
set -e
T=$(mktemp -d); python3 - "$1" $T/c.c <<'PY'
import sys
s=open(sys.argv[1]).read()
def once(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
once('static i32 WORK, TILES, DRAWN;','static i32 WORK, TILES, DRAWN; static double CNT[64]; __attribute__((import_module("env"),import_name("now"))) double now_(void); __attribute__((export_name("count"))) double count_(int k) { const double v = CNT[k]; CNT[k] = 0; return v; }')
once('torn(c, w4, w4 - 1); c->did = 1; } laid(c, w4, w4, h4, PART[e]); }','{ const double a_ = now_(); torn(c, w4, w4 - 1); const double b_ = now_() - a_; CNT[0] += b_; CNT[c->lit ? 1 : 2] += b_; CNT[12 + c->step / 2] += b_; { const f32 far_ = c->far, bg = c->long_ * (1 / __builtin_sqrtf(P[6] * P[6] + P[7] * P[7] + P[8] * P[8])) / (far_ > 1e-4f ? far_ : 1e-4f); i32 l = (i32)log2_(bg); l = l < 0 ? 0 : l > 15 ? 15 : l; CNT[16 + l] += b_; i32 mu = (i32)(c->much * 8); CNT[32 + (mu > 7 ? 7 : mu)] += b_; CNT[40 + l] += 1; } } c->did = 1; } { const double a_ = now_(); laid(c, w4, w4, h4, PART[e]); const double b_ = now_() - a_; CNT[3] += b_; CNT[c->lit ? 4 : 5] += b_; } }')
once('WORK += 1; V f1','WORK += 1; CNT[6] += 1; V f1')
once('F(1.5f))), none, may)); continue; }','F(1.5f))), none, may)); if (!wasm_v128_any_true(wasm_f32x4_gt(LOAD(to + j * wide + i), F(-0.12f)))) CNT[7] += 1; continue; }')
once('qq = MAX(q, zero); PUT(to + j * wide + i, much);','qq = MAX(q, zero); PUT(to + j * wide + i, much); if (!wasm_v128_any_true(wasm_f32x4_gt(much, zero))) CNT[7] += 1;')
LOW = 'hid_' if 'if (*coarse <= hid_) continue;' in s else '0.02f'
once('if (*coarse <= ' + LOW + ') continue; V v[4], l[4];','CNT[8] += 1; if (*coarse <= ' + LOW + ') { CNT[9] += 1; continue; } V v[4], l[4];')
open(sys.argv[2],'w').write(s)
PY
clang --target=wasm32 -O3 -msimd128 -ffp-contract=off -fno-math-errno -nostdlib -ffreestanding -mbulk-memory -c $T/c.c -o $T/a.o
$(ls /usr/bin/wasm-ld* | sort -V | tail -1) --no-entry --export-memory --strip-all --allow-undefined --max-memory=536870912 $T/a.o -o "$2"; rm -r $T
