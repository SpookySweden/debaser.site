/* A part of a tile (n pieces a side) to dots on the picture. T: the tile's numbers, 16 a dot, 65 a row, from the part's first dot on.
   q: 0-2 middle about the eye, 3-11 its ways times one step (row by row), 12 lens, 13 depth, 14 wide, 15 W, 16 W/2, 17 H/2, 18 first row, 19 first column, 20 stride, 21 rows, 22 cols, 23 gap, 24 weight times the part, 25 26 comes, 27 next, 28 29 hole, 30 speed's step, 31 heat's step, 32 nearest, 33 farthest, 34 deep, 35 thick, 36 first, 37 every, 38 swap */
static inline float cl(float x){ return x<0?0:x>1?1:x; }
EX(dots) int dots(const short*T,float*o,int n,const float*q){ float k4=.5f, lw=lg(q[12]), ke=1/lg(q[37]), l0=lg(q[36]); int any=0; float*start=o; float rs=(q[21]-1)*.5f, cs=(q[22]-1)*.5f;
  for(int y=0;y<=n;y++,T+=65*16){ float row=mn(q[18]+y*q[20],q[21]-1),row1=mn(row+q[20],q[21]-1),y0=(row-rs)*q[23],y1=(row1-rs)*q[23],uy=y1>y0?mx(0,mn(y1,q[29])-mx(y0,-q[29]))/(y1-y0):0,r=__builtin_fabsf(row+.5f-q[21]*.5f)*q[23]; const short*t=T;
    for(int x=0;x<=n;x++,t+=16,o+=9){ float e[3],f[3]; for(int c=0;c<3;c++){ const float*m=q+3+c*3; e[c]=q[c]+m[0]*t[0]+m[1]*t[1]+m[2]*t[2]; f[c]=q[c]+m[0]*t[8]+m[1]*t[9]+m[2]*t[10]; }
      float d=q[13]-(lg(mx(sq(f[0]*f[0]+f[1]*f[1]+f[2]*f[2]),q[32]))-lw)*k4,g=cl((d-q[25])/(q[26]-q[25])); g=g*g*(3-2*g); float there=cl((d-q[25])/q[38]),gone=q[27]>90?0:cl((q[13]-(lg(mx(sq(e[0]*e[0]+e[1]*e[1]+e[2]*e[2]),q[32]))-lw)*k4-q[27])/q[38]);
      for(int c=0;c<3;c++) e[c]=f[c]+(e[c]-f[c])*g; float dist=sq(e[0]*e[0]+e[1]*e[1]+e[2]*e[2]),near=q[12]/mx(e[2],.02f),lit=cl(dist/q[32]-1)*cl((q[33]-dist)*.5f);
      float col=mn(q[19]+x*q[20],q[22]-1),col1=mn(col+q[20],q[22]-1),x0=(col-cs)*q[23],x1=(col1-cs)*q[23],ux=x1>x0?mx(0,mn(x1,q[28])-mx(x0,-q[28]))/(x1-x0):0;
      float z=1.0471976f/q[35]*r/(mx(dist/q[12],1)*q[14]); z*=z; float here=sq((1+z)/(1+z/(q[34]*q[34])))*lit*near*near*(row1-row)*(col1-col)*(1-ux*uy*gone)*there*q[24];
      o[0]=e[0]*near*q[15]+q[16]; o[1]=e[1]*near*q[15]+q[17]; o[2]=(lg(mx(dist,q[36]))-l0)*ke; o[3]=e[2]<.3f*dist?-1:here; any|=here>0;
      for(int c=0;c<3;c++) o[4+c]=(t[12+c]+(t[4+c]-t[12+c])*g)*q[30]; float h0=t[11]*q[31],h1=t[3]*q[31]; h0*=h0; h1*=h1; o[7]=h0+(h1-h0)*g; float l=mn(1,q[12]/mx(dist,1e-9f)); o[8]=l*l; } }
  /* (beside or behind the eye: no piece with such a corner) */
  if(any){ int s=n+1; for(int y=0;y<n;y++) for(int x=0;x<n;x++){ float*a=start+(y*s+x)*9; if(a[3]>0&&(a[9+3]<0||a[s*9+3]<0||a[s*9+9+3]<0)) a[3]=0; } }
  return any; }
