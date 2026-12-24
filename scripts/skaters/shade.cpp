// Offline orthographic renderer. Input is a sequence of indexed Three.js meshes
// in camera space. Supersample before encoding so fine hair and rims stay clean.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;
typedef float V __attribute__((ext_vector_type(3)));
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V unit(V a){return a/sqrtf(max(1e-15f,dot(a,a)));}
float sat(float a){return min(1.f,max(0.f,a));}
struct Vertex {V p,n,c;};
struct Pixel {V n,c; float z=-1e6;};
float edge(V a,V b){return a.x*b.y-b.x*a.y;}
void triangle(Vertex a,Vertex b,Vertex c,int w,Pixel* pixels){
  V u=b.p-a.p,v=c.p-a.p;
  float det=edge(u,v);
  if(fabs(det)<.00001f)return;
  int x0=max(0,(int)ceilf(min({a.p.x,b.p.x,c.p.x})));
  int x1=min(w-1,(int)floorf(max({a.p.x,b.p.x,c.p.x})));
  int y0=max(0,(int)ceilf(min({a.p.y,b.p.y,c.p.y})));
  int y1=min(w-1,(int)floorf(max({a.p.y,b.p.y,c.p.y})));
  for(int y=y0;y<=y1;y++) for(int x=x0;x<=x1;x++){
    V d=V{float(x),float(y),0}-a.p;
    float j=edge(d,v)/det,k=edge(u,d)/det,i=1-j-k;
    if(min({i,j,k})<-.00001f)continue;
    float z=a.p.z+j*u.z+k*v.z;
    Pixel& p=pixels[y*w+x];
    if(z<=p.z)continue;
    p.z=z;p.c=i*a.c+j*b.c+k*c.c;
    p.n=unit(i*a.n+j*b.n+k*c.n);
    if(p.n.z<0)p.n=-p.n;
  }
}
struct Sample {int dx,dy;float r;};
int main(int argc,char** argv){
  int w=atoi(argv[1]);
  vector<Pixel> image(w*w);
  unsigned sizes[2];
  while(fread(sizes,4,2,stdin)==2){
    vector<Vertex> a(sizes[0]);
    vector<unsigned> indices(sizes[1]);
    vector<float> vertices(sizes[0]*9);
    if(fread(vertices.data(),4,vertices.size(),stdin)!=vertices.size())return 2;
    if(fread(indices.data(),4,indices.size(),stdin)!=indices.size())return 2;
    for(int i=0;i<a.size();i++){
      auto f=&vertices[9*i];
      a[i]={V{f[0]*w-.5f,(1-f[1])*w-.5f,f[2]*w},V{f[3],f[4],f[5]},V{f[6],f[7],f[8]}};
    }
    for(int i=0;i<indices.size();i+=3)triangle(a[indices[i]],a[indices[i+1]],a[indices[i+2]],w,image.data());
  }
  // Spiral depth samples approximate occlusion under brows, locks and folds.
  Sample samples[48];
  for(int i=0;i<48;i++){
    float r=1.8f+w*.063f*powf(float(i)/48,1.8f);
    samples[i]={int(round(r*cos(i*2.399963))),int(round(r*sin(i*2.399963))),r};
  }
  V key=unit(V{-.48,.78,.67}), back=unit(V{.8,.68,-.44}), view=V{0,0,1};
  vector<unsigned char> result(w*w*4);
  for(int y=0;y<w;y++)for(int x=0;x<w;x++){
    Pixel a=image[y*w+x];if(a.z<-1e5)continue;
    V n=a.n,c=a.c;
    float occlusion=0;
    for(Sample s:samples){
      int px=x+s.dx,py=y+s.dy;
      if((unsigned)px>=w||(unsigned)py>=w)continue;
      float dz=image[py*w+px].z-a.z;
      if(fabs(dz)>w*.15f)continue;
      V ray={float(s.dx),float(-s.dy),dz};
      occlusion+=sat(dot(n,unit(ray))-.045f)*sat(1-fabs(dz)/(w*.15f));
    }
    float ao=expf(-.058f*occlusion);
    float light=sat((dot(n,key)+.32f)/1.32f);
    float rim=sat(dot(n,back));
    float spec=sat(dot(n,unit(key+view)));
    float gloss=(c.x<.13f?.16f:.048f);
    V rgb=c*(V{.39,.365,.39}+.91f*light*V{1,.95,.875}+V{.15,.065,.043}*sat(-n.y))
       + V{1,.855,.72}*(gloss*powf(spec,36)+.019f*powf(spec,6))
       + (c+.16f)*V{1,.82,.63}*1.3f*rim*rim;
    rgb*=ao;
    for(int k=0;k<3;k++){
      float f=rgb[k];
      if(f>.82f)f=.82f+.18f*(1-expf(-5.55f*(f-.82f)));
      result[4*(y*w+x)+k]=round(255*powf(sat(f),.45455f));
    }
    result[4*(y*w+x)+3]=255;
  }
  fwrite(result.data(),1,result.size(),stdout);
}
