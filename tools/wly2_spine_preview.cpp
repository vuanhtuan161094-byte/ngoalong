// Internal source idle evaluation adapter; pinned, unmodified Spine 3.6 SFML renderer.
#include <spine/spine-sfml.h>
#include <spine/SkeletonBinary.h>
#include <SFML/Graphics.hpp>
#include <algorithm>
#include <cmath>
#include <fstream>
#include <iostream>
#include <stdexcept>
#include <vector>
#include <string>
extern sf::BlendMode normal, additive, multiply, screen;
struct Bounds {
 float l=1e20f,t=1e20f,r=-1e20f,b=-1e20f;
 void add(float x,float y){if(!std::isfinite(x)||!std::isfinite(y))throw std::runtime_error("nonfinite vertex");l=std::min(l,x);t=std::min(t,y);r=std::max(r,x);b=std::max(b,y);}
};
static void sample(spine::SkeletonDrawable& d,spAnimation* a,float t){
 spSkeleton_setToSetupPose(d.skeleton);
 int events=0;
 spAnimation_apply(a,d.skeleton,-1,t,0,nullptr,&events,1,SP_MIX_POSE_SETUP,SP_MIX_DIRECTION_IN);
 spSkeleton_updateWorldTransform(d.skeleton);
}
static void bounds(spine::SkeletonDrawable& d,Bounds& b,bool& dark){
 for(int i=0;i<d.skeleton->slotsCount;i++){
  auto* s=d.skeleton->drawOrder[i];auto* a=s->attachment;if(!a||s->color.a<=0.001f)continue;
  if(s->darkColor&&(s->darkColor->r>0.001f||s->darkColor->g>0.001f||s->darkColor->b>0.001f))dark=true;
  std::vector<float> v;
  if(a->type==SP_ATTACHMENT_REGION){v.resize(8);spRegionAttachment_computeWorldVertices((spRegionAttachment*)a,s->bone,v.data(),0,2);}
  else if(a->type==SP_ATTACHMENT_MESH){auto* mesh=(spMeshAttachment*)a;int n=mesh->super.worldVerticesLength;if(n<=0||n>65536)throw std::runtime_error("mesh bound");v.resize(n);spVertexAttachment_computeWorldVertices(&mesh->super,s,0,n,v.data(),0,2);}
  else continue;
  for(size_t j=0;j+1<v.size();j+=2)b.add(v[j],v[j+1]);
 }
}
int main(int argc,char**argv){
 try{
  if(argc!=4)throw std::runtime_error("atlas skeleton output arguments");
  using B=sf::BlendMode;
  normal=B(B::SrcAlpha,B::OneMinusSrcAlpha,B::Add,B::One,B::OneMinusSrcAlpha,B::Add);
  additive=B(B::SrcAlpha,B::One,B::Add,B::One,B::OneMinusSrcAlpha,B::Add);
  multiply=B(B::DstColor,B::OneMinusSrcAlpha,B::Add,B::One,B::OneMinusSrcAlpha,B::Add);
  screen=B(B::One,B::OneMinusSrcColor,B::Add,B::One,B::OneMinusSrcAlpha,B::Add);
  sf::RenderTexture rt;if(!rt.create(384,512))throw std::runtime_error("SFML render target");
  auto* atlas=spAtlas_createFromFile(argv[1],nullptr);
  if(!atlas||!atlas->pages||!atlas->pages->rendererObject)throw std::runtime_error("atlas texture unavailable");
  auto* parser=spSkeletonBinary_create(atlas);
  auto* data=spSkeletonBinary_readSkeletonDataFile(parser,argv[2]);
  if(!data)throw std::runtime_error(parser->error?parser->error:"skeleton read failed");
  auto* idle=spSkeletonData_findAnimation(data,"idle");
  if(!idle||!std::isfinite(idle->duration)||idle->duration<=0)throw std::runtime_error("source idle unavailable");
  int n=std::clamp((int)std::ceil(idle->duration*12),2,120);
  Bounds b;bool dark=false;
  {
   spine::SkeletonDrawable d(data);d.setUsePremultipliedAlpha(false);
   for(int i=0;i<n;i++){sample(d,idle,idle->duration*i/n);bounds(d,b,dark);}
   if(!(b.r>b.l&&b.b>b.t)||b.r-b.l>50000||b.b-b.t>50000)throw std::runtime_error("invalid idle bounds");
   float sc=std::max((b.r-b.l)*1.09f/384.f,(b.b-b.t)*1.09f/512.f);
   rt.setView(sf::View(sf::Vector2f((b.l+b.r)/2,(b.t+b.b)/2),sf::Vector2f(384*sc,512*sc)));
   for(int i=0;i<n;i++){
    sample(d,idle,idle->duration*i/n);rt.clear(sf::Color::Transparent);rt.draw(d);rt.display();
    if(!rt.getTexture().copyToImage().saveToFile(std::string(argv[3])+"/"+std::to_string(i)+".png"))throw std::runtime_error("frame write failed");
   }
  }
  std::ofstream f(std::string(argv[3])+"/native.json");
  f<<"{\"frames\":"<<n<<",\"duration\":"<<idle->duration<<",\"bones\":"<<data->bonesCount<<",\"slots\":"<<data->slotsCount<<",\"darkTint\":"<<(dark?"true":"false")<<",\"bounds\":["<<b.l<<","<<b.t<<","<<b.r<<","<<b.b<<"]}";
  spSkeletonData_dispose(data);spSkeletonBinary_dispose(parser);spAtlas_dispose(atlas);return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
