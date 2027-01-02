#include <stdio.h>
int main(){ int k=0; for(int level=1;level<=16;level++) for(int t=9;t<256;t++){ int hit=0; double by=((double)(level*255))/(double)(16*t),left=1-level/16.0;
 for(int page=0;page<256&&!hit;page++) for(int r=0;r<=t;r++){ double p=((double)page*left+(double)r*by)-page; double q=page+(p>0?p:0)+0.5; float v=(float)page*(float)left+(float)r*(float)by; if(v<page)v=page; if((int)q!=(int)(v+0.50005f)){hit=1;break;} } if(hit) printf("%s%d",k++?", ":"",(level<<8)+t);} }
