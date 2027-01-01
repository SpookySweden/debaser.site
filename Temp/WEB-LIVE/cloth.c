/* ONE PICTURE OF THE CLOTH, as the film lays it (look.py: thick, through, lay), for plain code: C to WebAssembly, four numbers at a time.
   Blocks come in as 9 numbers a dot: x y z (of W, from the eye, in the eye's own ways), vx vy vz, heat, share (how much lies there, without what is thinned by the way), left. */
#include <wasm_simd128.h>
#define EX(n) __attribute__((export_name(#n)))
typedef unsigned char u8;
extern u8 __heap_base;
static u8 *top; 
EX(room) void *room(int n){ if(!top) top=&__heap_base; top=(u8*)(((unsigned long)top+15)&~15ul); u8*p=top; top+=n; unsigned long need=((unsigned long)top+65535)>>16, have=__builtin_wasm_memory_size(0); if(need>have) __builtin_wasm_memory_grow(0,need-have); return p; }
EX(back) void back(void*p){ top=(u8*)p; }
static inline float mx(float a,float b){return a>b?a:b;} static inline float mn(float a,float b){return a<b?a:b;}
static inline float sq(float x){return __builtin_sqrtf(x);}
static inline float hy(float a,float b){return sq(a*a+b*b);}
static inline int up(float x){ return (int)__builtin_ceilf(x); }
/* fast log2, good to 1e-4 */
static inline float lg(float x){ union{float f;unsigned i;}u={x}; int e=(int)(u.i>>23)-127; u.i=(u.i&0x7fffff)|0x3f800000; float m=u.f; float y=(m-1)/(m+1),y2=y*y; return e+2.885390082f*y*(1+y2*(0.333333f+y2*(0.2f+y2*0.142857f))); }
static inline float ex(float x){ if(x<-60) return 0; float y=x*1.44269504f; float f=__builtin_floorf(y); float r=(y-f)*0.69314718f; union{unsigned i;float f;}u={(unsigned)((int)f+127)<<23}; return u.f*(1+r*(1+r*(0.5f+r*(0.1666667f+r*(0.0416667f+r*0.0083333f))))); }
/* from places about the eye to squares and steps: X Y Z on the picture */
EX(places) void places(const float*a,float*o,int n,float W,float H,float lens,float first,float every){ float k=1/lg(every), l0=lg(first);
  for(int i=0;i<n;i++,a+=9,o+=8){ float d=sq(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]), nr=lens/mx(a[2],.02f); o[0]=a[0]*nr*W+W/2; o[1]=a[1]*nr*W+H/2; o[2]=(lg(mx(d,first))-l0)*k; o[3]=a[7]; o[4]=a[3];o[5]=a[4];o[6]=a[5]; o[7]=a[6]; } }
/* thick: into G (steps, ch, cw) */
EX(thick) void thick(const float*P,int ny,int nx,float weight,int f,int cw,int ch,int n,float*G,float fine){ float q=1.f/f, last=n-1.001f;
  for(int r=0;r<ny-1;r++) for(int c=0;c<nx-1;c++){ const float*a=P+(r*nx+c)*8,*b=a+8,*d=a+nx*8,*e=d+8; if(a[3]<=0) continue;
    float ax=a[0]*q,ay=a[1]*q,bx=b[0]*q,by=b[1]*q,dx=d[0]*q,dy=d[1]*q,ex_=e[0]*q,ey=e[1]*q;
    if(mx(mx(ax,bx),mx(dx,ex_))<0||mn(mn(ax,bx),mn(dx,ex_))>=cw||mx(mx(ay,by),mx(dy,ey))<0||mn(mn(ay,by),mn(dy,ey))>=ch) continue;
    int nu=up(fine*mx(hy(bx-ax,by-ay),hy(ex_-dx,ey-dy))),nv=up(fine*mx(hy(dx-ax,dy-ay),hy(ex_-bx,ey-by))); if(nu<1)nu=1; if(nv<1)nv=1; if(nu>500)nu=500; if(nv>500)nv=500;
    float each=weight*a[3]/((float)nu*nv*f*f), iu=1.f/nu, iv=1.f/nv;
    for(int j=0;j<nv;j++){ float v=(j+.5f)*iv; float lx=ax+(dx-ax)*v,ly=ay+(dy-ay)*v,lz=a[2]+(d[2]-a[2])*v,rx=bx+(ex_-bx)*v-lx,ry=by+(ey-by)*v-ly,rz=b[2]+(e[2]-b[2])*v-lz;
      for(int i=0;i<nu;i++){ float u=(i+.5f)*iu,x=lx+rx*u,y=ly+ry*u; if(x<0||y<0||x>=cw||y>=ch) continue; float z=mx(0,mn(last,lz+rz*u)); int iz=(int)z; z-=iz; float*g=G+((iz*ch+(int)y)*cw+(int)x); g[0]+=each*(1-z); g[cw*ch]+=each*z; } } } }
/* through: seven cells run together, all that lies nearer by more than `own` steps; exp(-gas/K) */
EX(through) void through(const float*G,float*T,int n,int ch,int cw,int own,float K,float*t1,int half){ int N=ch*cw; float*acc=t1+N*2; for(int i=0;i<N;i++) acc[i]=0; for(int i=0;i<N*own;i++) T[i]=1; float div=1.f/((2*half+1)*(2*half+1)*K);
  for(int s=0;s<n-own;s++){ const float*g=G+s*N;
    for(int y=0;y<ch;y++){ const float*a=g+y*cw; float*o=t1+y*cw; float m=0; for(int i=-half;i<=half;i++) m+=a[i<0?0:i]; for(int x=0;x<cw;x++){ o[x]=m; int i=x+half+1,j=x-half; m+=a[i>=cw?cw-1:i]-a[j<0?0:j]; } }
    float*col=t1+N; for(int x=0;x<cw;x++) col[x]=0; for(int i=-half;i<=half;i++){ const float*a=t1+(i<0?0:i)*cw; for(int x=0;x<cw;x++) col[x]+=a[x]; }
    float*o=T+(s+own)*N; for(int y=0;y<ch;y++){ int i=y+half+1,j=y-half; const float*a=t1+(i>=ch?ch-1:i)*cw,*b=t1+(j<0?0:j)*cw; for(int x=0;x<cw;x++){ float v=acc[y*cw+x]+=mx(0,col[x]); col[x]+=a[x]-b[x]; o[y*cw+x]=ex(-v*div); } } } }
/* lay: into M (h, w, 8): m, vx, vy, vz, mm */
EX(lay) int lay(const float*P,const float*A,int ny,int nx,float weight,int w,int h,const float*T,int n,int f,int cw,int ch,float*M){ float last=n-1.001f; int parts=0; float qf=1.f/f;
  for(int r=0;r<ny-1;r++) for(int c=0;c<nx-1;c++){ const float*a=P+(r*nx+c)*8,*b=a+8,*d=a+nx*8,*e=d+8; if(a[3]<=0) continue;
    float ax=a[0],ay=a[1],bx=b[0],by=b[1],dx=d[0],dy=d[1],ex_=e[0],ey=e[1];
    if(mx(mx(ax,bx),mx(dx,ex_))<0||mn(mn(ax,bx),mn(dx,ex_))>=w||mx(mx(ay,by),mx(dy,ey))<0||mn(mn(ay,by),mn(dy,ey))>=h) continue;
    int nu=up(1.3f*sq(mx((bx-ax)*(bx-ax)+(by-ay)*(by-ay),(ex_-dx)*(ex_-dx)+(ey-dy)*(ey-dy)))),nv=up(1.3f*sq(mx((dx-ax)*(dx-ax)+(dy-ay)*(dy-ay),(ex_-bx)*(ex_-bx)+(ey-by)*(ey-by)))); if(nu<1)nu=1; if(nv<1)nv=1; if(nu>1500)nu=1500; if(nv>1500)nv=1500;
    if(nu>6||nv>6){ float k1=__builtin_fabsf((bx-ax)*(dy-ay)-(by-ay)*(dx-ax)),k2=__builtin_fabsf((bx-ex_)*(dy-ey)-(by-ey)*(dx-ex_)),k3=__builtin_fabsf((bx-ax)*(ey-ay)-(by-ay)*(ex_-ax)),k4=__builtin_fabsf((dx-ax)*(ey-ay)-(dy-ay)*(ex_-ax)),cov=mx(mx(k1,k2),mx(k3,k4)); if(nu>=nv){ int q=up(4*cov/nu); if(q<6)q=6; if(nv>q)nv=q; } else { int q=up(4*cov/nv); if(q<6)q=6; if(nu>q)nu=q; } }
    float each=weight*a[3]*A[(r*nx+c)*9+8]/((float)nu*nv); float v0=a[4],v1=a[5],v2=a[6],e2=v0*v0+v1*v1+v2*v2+a[7]; v128_t one=wasm_f32x4_make(1,v0,v1,v2); float iu=1.f/nu,iv=1.f/nv; parts+=nu*nv;
    for(int j=0;j<nv;j++){ float v=(j+.5f)*iv; float lx=ax+(dx-ax)*v-.5f,ly=ay+(dy-ay)*v-.5f,lz=a[2]+(d[2]-a[2])*v,rx=(bx+(ex_-bx)*v-.5f-lx),ry=(by+(ey-by)*v-.5f-ly),rz=b[2]+(e[2]-b[2])*v-lz;
      for(int i=0;i<nu;i++){ float u=(i+.5f)*iu,x=lx+rx*u,y=ly+ry*u; if(x<0||y<0||x>=w-1||y>=h-1) continue; int ix=(int)x,iy=(int)y; float fx=x-ix,fy=y-iy,z=mx(0,mn(last,lz+rz*u)); int iz=(int)z; int at=(iz*ch+(int)((iy+.01f)*qf))*cw+(int)((ix+.01f)*qf); float t0=T[at],come=t0+(T[at+cw*ch]-t0)*(z-iz); if(come<1e-7f) continue;
        float p=each*come, p11=p*fx*fy,p10=p*fx-p11,p01=p*fy-p11,p00=p-p*fx-p01; float*m=M+(iy*w+ix)*8;
        wasm_v128_store(m,wasm_f32x4_add(wasm_v128_load(m),wasm_f32x4_mul(one,wasm_f32x4_splat(p00)))); m[4]+=p00*e2; wasm_v128_store(m+8,wasm_f32x4_add(wasm_v128_load(m+8),wasm_f32x4_mul(one,wasm_f32x4_splat(p10)))); m[12]+=p10*e2; m+=w*8;
        wasm_v128_store(m,wasm_f32x4_add(wasm_v128_load(m),wasm_f32x4_mul(one,wasm_f32x4_splat(p01)))); m[4]+=p01*e2; wasm_v128_store(m+8,wasm_f32x4_add(wasm_v128_load(m+8),wasm_f32x4_mul(one,wasm_f32x4_splat(p11)))); m[12]+=p11*e2; } } }
  return parts; }
EX(zero) void zero(float*a,int n){ __builtin_memset(a,0,n*4); }
/* cells: thickness and heat of each, for the inks (heat over three squares a side) */
EX(cells) void cells(const float*M,int w,int h,int f,int cw,int ch,float*mo,float*ho,float*t){ /* t: w*h*8 */
  for(int y=0;y<h;y++) for(int x=0;x<w;x++){ int a=x?x-1:0,b=x<w-1?x+1:x; const float*q=M+y*w*8; float*o=t+(y*w+x)*8; v128_t s=wasm_f32x4_add(wasm_f32x4_add(wasm_v128_load(q+a*8),wasm_v128_load(q+x*8)),wasm_v128_load(q+b*8)); wasm_v128_store(o,s); o[4]=q[a*8+4]+q[x*8+4]+q[b*8+4]; }
  for(int i=0;i<cw*ch;i++) mo[i]=ho[i]=0;
  for(int y=0;y<h;y++){ int a=(y?y-1:0)*w*8,b=y*w*8,c=(y<h-1?y+1:y)*w*8; for(int x=0;x<w;x++){ int k=x*8; float m=t[a+k]+t[b+k]+t[c+k]+1e-11f,i=1/m,v0=(t[a+k+1]+t[b+k+1]+t[c+k+1])*i,v1=(t[a+k+2]+t[b+k+2]+t[c+k+2])*i,v2=(t[a+k+3]+t[b+k+3]+t[c+k+3])*i,e=(t[a+k+4]+t[b+k+4]+t[c+k+4])*i; float he=mx(0,e-v0*v0-v1*v1-v2*v2),l=M[(y*w+x)*8]; int o=(y/f)*cw+x/f; mo[o]+=l; ho[o]+=l*he; } }
  float q=1.f/(f*f); for(int i=0;i<cw*ch;i++){ ho[i]/=(mo[i]+1e-11f); mo[i]*=q; } }
/* lay2: the same cloth, laid as a graphics card lays it: each piece of cloth two flat triangles, filled once; what is thinner than a square goes down as a line or a point, so nothing is lost between two squares;
   and what is broad and smooth (longer than `big` squares, and not thin) goes onto a picture of one square a cell (B), not nine. tally: pieces, points, lines, triangles fine, broad; squares filled fine, broad; pieces left out as hidden. */
static inline void put(float*M,int w,int h,float x,float y,float p,v128_t one,float e2){ x-=.5f;y-=.5f; if(x<0||y<0||x>=w-1||y>=h-1) return; int ix=(int)x,iy=(int)y; float fx=x-ix,fy=y-iy,p11=p*fx*fy,p10=p*fx-p11,p01=p*fy-p11,p00=p-p*fx-p01; float*m=M+(iy*w+ix)*8;
  wasm_v128_store(m,wasm_f32x4_add(wasm_v128_load(m),wasm_f32x4_mul(one,wasm_f32x4_splat(p00)))); m[4]+=p00*e2; wasm_v128_store(m+8,wasm_f32x4_add(wasm_v128_load(m+8),wasm_f32x4_mul(one,wasm_f32x4_splat(p10)))); m[12]+=p10*e2; m+=w*8;
  wasm_v128_store(m,wasm_f32x4_add(wasm_v128_load(m),wasm_f32x4_mul(one,wasm_f32x4_splat(p01)))); m[4]+=p01*e2; wasm_v128_store(m+8,wasm_f32x4_add(wasm_v128_load(m+8),wasm_f32x4_mul(one,wasm_f32x4_splat(p11)))); m[12]+=p11*e2; }
static int tri(float*M,int w,int h,float x0,float y0,float x1,float y1,float x2,float y2,float d,v128_t one,float e2){ /* d: how thick it lies */
  float ylo=mn(y0,mn(y1,y2)),yhi=mx(y0,mx(y1,y2)); int a=up(ylo-.5f),b=up(yhi-.5f); if(a<0)a=0; if(b>h)b=h; int n=0; v128_t add=wasm_f32x4_mul(one,wasm_f32x4_splat(d)); float de=d*e2;
  for(int y=a;y<b;y++){ float c=y+.5f,l=1e9f,r=-1e9f; const float E[4][2]={{x0,y0},{x1,y1},{x2,y2},{x0,y0}};
    for(int i=0;i<3;i++){ float ya=E[i][1],yb=E[i+1][1]; if((ya<=c&&yb>c)||(yb<=c&&ya>c)){ float x=E[i][0]+(c-ya)/(yb-ya)*(E[i+1][0]-E[i][0]); l=mn(l,x); r=mx(r,x); } }
    if(r<l) continue; if(l<0)l=0; if(r>w)r=w; int i0=up(l-.5f),i1=up(r-.5f); float*m=M+(y*w+i0)*8; for(int x=i0;x<i1;x++,m+=8){ wasm_v128_store(m,wasm_f32x4_add(wasm_v128_load(m),add)); m[4]+=de; } if(i1>i0) n+=i1-i0; }
  return n; }
EX(lay2) void lay2(const float*P,const float*A,int ny,int nx,float weight,int w,int h,const float*T,int n,int f,int cw,int ch,float*M,float*B,int bw,int bh,float big,float hid,int*tally){ float last=n-1.001f,q3=(float)bw/w; 
  for(int r=0;r<ny-1;r++) for(int c=0;c<nx-1;c++){ const float*a=P+(r*nx+c)*8,*b=a+8,*d=a+nx*8,*e=d+8; if(a[3]<=0) continue;
    float ax=a[0],ay=a[1],bx=b[0],by=b[1],dx=d[0],dy=d[1],ex_=e[0],ey=e[1];
    if(mx(mx(ax,bx),mx(dx,ex_))<0||mn(mn(ax,bx),mn(dx,ex_))>=w||mx(mx(ay,by),mx(dy,ey))<0||mn(mn(ay,by),mn(dy,ey))>=h) continue;
    tally[0]++; float mxx=(ax+bx+dx+ex_)*.25f,myy=(ay+by+dy+ey)*.25f; int tx=(int)mn(w-1,mx(0,mxx))/f,ty=(int)mn(h-1,mx(0,myy))/f; if(tx>=cw)tx=cw-1; if(ty>=ch)ty=ch-1;
    float z=mx(0,mn(last,(a[2]+b[2]+d[2]+e[2])*.25f)); int iz=(int)z; int at=(iz*ch+ty)*cw+tx; float come=T[at]+(T[at+cw*ch]-T[at])*(z-iz);
    float L=sq(mx(mx((bx-ax)*(bx-ax)+(by-ay)*(by-ay),(ex_-dx)*(ex_-dx)+(ey-dy)*(ey-dy)),mx((dx-ax)*(dx-ax)+(dy-ay)*(dy-ay),(ex_-bx)*(ex_-bx)+(ey-by)*(ey-by))));
    float gas=weight*a[3]*A[(r*nx+c)*9+8]; if(come*gas/(1+L*L)<hid){ if(L<30){ tally[7]++; continue; } }
    float v0=a[4],v1=a[5],v2=a[6],e2=v0*v0+v1*v1+v2*v2+a[7]; v128_t one=wasm_f32x4_make(1,v0,v1,v2); float each=gas*come;
    if(L<=1.3f){ tally[1]++; put(M,w,h,mxx,myy,each,one,e2); continue; }
    float s1=.5f*__builtin_fabsf((bx-ax)*(dy-ay)-(by-ay)*(dx-ax)),s2=.5f*__builtin_fabsf((bx-ex_)*(dy-ey)-(by-ey)*(dx-ex_)); float s=s1+s2;
    if(s<L*1.2f){ /* thin: a line down its longer way */ tally[2]++; float hs=(bx-ax)*(bx-ax)+(by-ay)*(by-ay)+(ex_-dx)*(ex_-dx)+(ey-dy)*(ey-dy),vs=(dx-ax)*(dx-ax)+(dy-ay)*(dy-ay)+(ex_-bx)*(ex_-bx)+(ey-by)*(ey-by); float x0,y0,x1,y1; if(hs>=vs){x0=(ax+dx)*.5f;y0=(ay+dy)*.5f;x1=(bx+ex_)*.5f;y1=(by+ey)*.5f;} else {x0=(ax+bx)*.5f;y0=(ay+by)*.5f;x1=(dx+ex_)*.5f;y1=(dy+ey)*.5f;} int k=up(L*1.2f); if(k>1500)k=1500; float i1=1.f/k; for(int i=0;i<k;i++){ float u=(i+.5f)*i1; put(M,w,h,x0+(x1-x0)*u,y0+(y1-y0)*u,each*i1,one,e2); } tally[5]+=k; continue; }
    /* broad and smooth: one square a cell. Its corners may have light of their own (so a great leaf isn't one flat tone): here in four parts if it is long */
    if(L>big&&s>L*2/q3){ tally[4]++; if(s1>1) tally[6]+=tri(B,bw,bh,ax*q3,ay*q3,bx*q3,by*q3,dx*q3,dy*q3,each*.5f/s1,one,e2); if(s2>1) tally[6]+=tri(B,bw,bh,ex_*q3,ey*q3,bx*q3,by*q3,dx*q3,dy*q3,each*.5f/s2,one,e2); continue; }
    tally[3]++; if(s1>.5f) tally[5]+=tri(M,w,h,ax,ay,bx,by,dx,dy,each*.5f/s1,one,e2); else put(M,w,h,(ax+bx+dx)/3,(ay+by+dy)/3,each*.5f,one,e2); if(s2>.5f) tally[5]+=tri(M,w,h,ex_,ey,bx,by,dx,dy,each*.5f/s2,one,e2); else put(M,w,h,(ex_+bx+dx)/3,(ey+by+dy)/3,each*.5f,one,e2); } }
/* B onto M: each square its cell's, run evenly into the next */
EX(join) void join(float*M,const float*B,int w,int h,int f,int cw,int ch){ float q=1.f/f; for(int y=0;y<h;y++){ float v=(y+.5f)*q-.5f; int b=(int)__builtin_floorf(v); float t=v-b; int b1=b+1; if(b<0)b=0; if(b1>=ch)b1=ch-1; for(int x=0;x<w;x++){ float u=(x+.5f)*q-.5f; int a=(int)__builtin_floorf(u); float s=u-a; int a1=a+1; if(a<0)a=0; if(a1>=cw)a1=cw-1;
   const float*p=B+(b*cw+a)*8,*q_=B+(b*cw+a1)*8,*r=B+(b1*cw+a)*8,*o=B+(b1*cw+a1)*8; float w0=(1-s)*(1-t),w1=s*(1-t),w2=(1-s)*t,w3=s*t; float*m=M+(y*w+x)*8; for(int c=0;c<5;c++) m[c]+=p[c]*w0+q_[c]*w1+r[c]*w2+o[c]*w3; } } }
