# Joins claude/land-record into claude/round-ground where git can't (their lines are hundreds of letters long). In a checkout with the merge begun: python3 Temp/land-board/join-record.py <checkout>
# Both files under terrain/round/: the ground line's side is kept whole, and what the record adds is put in. Fails loudly when either side has moved on.
import re,sys
D=sys.argv[1]+'/app/lib/backdrops/starfieldplus/terrain/round/'
def once(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:80]); return s.replace(a,b)
def hunks(s,fs):
    it=iter(fs); r=re.sub(r'<<<<<<< HEAD\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n',lambda m: next(it)(m.group(1),m.group(2)),s,flags=re.S); assert '<<<<<<<' not in r; return r
w=open(D+'words.ts').read()
def h1(o,t): o=once(o,'uniform sampler2DArray uA, uB, uW;','uniform sampler2DArray uA, uB, uW, uK, uCut; uniform vec3 uKinds[5]; /* (THE LAND\'S RECORD: the inks of meadow, wood, bare, dry, water) */'); return o
def h2(o,t):  # the record's lines for which skin a cell reads, its kind and its river's cut; then the ground line's own grain
    o=o.split('\n'); t=t.split('\n'); i=next(k for k,l in enumerate(o) if l.startswith('  if (uGrain > 0.0) {')); j=next(k for k,l in enumerate(t) if l.startswith('  { vec2 dx')); return '\n'.join(t[:j]+o[i:])
def h3(o,t): return once(o,'river: [riverV, riverF],','river: [riverV, riverF], cut: [riverV, cutF],')
w=hunks(w,[h1,h2,h3]); open(D+'words.ts','w').write(w)
r=open(D+'round.ts').read()
def g1(o,t): return once(o,'lays: WebGLTexture[];',"/** The rivers' cuts (THE LAND'S RECORD): being made, and every skin's; and the frame it is made in. */ cut: WebGLTexture; cuts: WebGLTexture; cutFrame: WebGLFramebuffer; lays: WebGLTexture[];")
def g2(o,t):
    o=once(o,'skin = [0, 1].map(','skin = [0, 1, 2].map('); o=once(o,'.map((s) => [0, 1].map(','.map((s) => [0, 1, 2].map(')
    o=once(o,'wets = tex(T2, 1, gl.RGBA8, SKIN, SKIN, 0, N, N);','wets = tex(T2, 1, gl.RGBA8, SKIN, SKIN, 0, N, N), cut = tex(T2, 1, gl.RG8, SKIN, SKIN, 0, N, N), cuts = tex(T3, 1, gl.RG8, SKIN, SKIN, layers, L, L);')
    o=once(o,'frame(...t, wets)','frame(t[0], t[1], wets, t[2])'); return once(o,'riverFrame: frame(river),','riverFrame: frame(river), cut, cuts, cutFrame: frame(cut),')
def g3(o,t):
    i=t.index('gl.activeTexture(gl.TEXTURE7)'); j=t.index("/* (THE LAND'S RECORD) */"); return once(o,'gl.uniform1i(at.uW, 3);','gl.uniform1i(at.uW, 3); '+t[i:j]+"/* (THE LAND'S RECORD) */")
r=hunks(r,[g1,g2,g3]); open(D+'round.ts','w').write(r)
