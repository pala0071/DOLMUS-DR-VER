#pragma once
// Portable Phase 1 collision core, used by UE adapter and host C++ tests.
// The coordinate convention matches the web game: X = lane offset, Z = route distance.
// All distances in metres, velocities in m/s. No Unreal headers needed.
#include <algorithm>
#include <cmath>
#include <cstddef>
#include <limits>
#include <vector>
#include <utility>
namespace Dolmus {
constexpr double Skin=.025, Eps=1e-8;
constexpr int PlayerId=-1, MaxEvents=160;
struct Extent { double X,Z; };
inline Extent Footprint(int Model) {
    if(Model==PlayerId)return {1.43,2.85};
    if(Model%5==0)return {1.14,2.12};
    if(Model%7==0)return {1.51,5.16};
    if(Model%4==0)return {1.39,2.85};
    return {1.19,2.40};
}
struct Body { int Id; double X,Z,HX,HZ,VX,VZ; };
inline Body MakeBody(int Id,double X,double Z,int Model,double VX=0,double VZ=0){
    auto e=Footprint(Model);return {Id,X,Z,e.X,e.Z,VX,VZ};
}
struct Hit { double Time=0,Impact=0; bool AxisX=false; int Normal=1; std::size_t A=0,B=0; };
struct Result { std::vector<Body> Bodies; std::vector<Hit> Contacts; bool InitialOverlap=false,Exhausted=false; };
inline bool Overlap(const Body&a,const Body&b,double Margin=0){
    return std::abs(a.X-b.X)<a.HX+b.HX+Margin-Eps && std::abs(a.Z-b.Z)<a.HZ+b.HZ+Margin-Eps;
}
inline bool Slab(double p,double v,double e,double&entry,double&exit){
    if(std::abs(v)<Eps){entry=-std::numeric_limits<double>::infinity();exit=-entry;return std::abs(p)<=e+Eps;}
    double a=(-e-p)/v,b=(e-p)/v;entry=std::min(a,b);exit=std::max(a,b);return true;
}
inline bool Sweep(const Body&a,const Body&b,double duration,Hit&out){
    double dx=b.X-a.X,dz=b.Z-a.Z,rvx=b.VX-a.VX,rvz=b.VZ-a.VZ,ex,xx,ez,xz;
    if(!Slab(dx,rvx,a.HX+b.HX+Skin,ex,xx)||!Slab(dz,rvz,a.HZ+b.HZ+Skin,ez,xz))return false;
    double entry=std::max(ex,ez),exit=std::min(xx,xz);
    if(entry>exit+Eps||exit<-Eps||entry>duration+Eps||entry<-Eps)return false;
    bool axisX=ex>ez;double time=std::clamp(entry,0.,duration),delta=axisX?dx+rvx*time:dz+rvz*time,rel=axisX?rvx:rvz;int n=delta<0?-1:1;
    if(rel*n>=-Eps)return false;
    out={time,std::max(0.,-rel*n),axisX,n,0,0};return true;
}
inline bool Separate(Body&a,Body&b){
    double px=a.HX+b.HX+Skin-std::abs(a.X-b.X),pz=a.HZ+b.HZ+Skin-std::abs(a.Z-b.Z);
    if(px<=Eps||pz<=Eps)return false;
    bool x=px<pz;double &ap=x?a.X:a.Z,&bp=x?b.X:b.Z;
    double shift=((x?px:pz)/2+Skin*.001)*(bp-ap<0?-1:1);
    ap-=shift;bp+=shift;return true;
}
inline Result Solve(std::vector<Body> bodies,double dt){
    Result result;result.Bodies=std::move(bodies);auto&bs=result.Bodies;
    for(int iter=0;iter<16;iter++){
        bool changed=false;
        for(std::size_t i=0;i<bs.size();i++)for(std::size_t j=i+1;j<bs.size();j++)
            if(Overlap(bs[i],bs[j],Skin)&&Separate(bs[i],bs[j]))changed=result.InitialOverlap=true;
        if(!changed)break;
    }
    auto advance=[&](double t){for(auto& b:bs){b.X+=b.VX*t;b.Z+=b.VZ*t;}};
    double remaining=std::max(0.,dt);int events=0;
    while(remaining>Eps&&events<MaxEvents){
        Hit nearest;bool found=false;
        for(std::size_t i=0;i<bs.size();i++)for(std::size_t j=i+1;j<bs.size();j++){
            Hit hit;if(Sweep(bs[i],bs[j],remaining,hit)&&(!found||hit.Time<nearest.Time-Eps)){hit.A=i;hit.B=j;nearest=hit;found=true;}
        }
        if(!found){advance(remaining);remaining=0;break;}
        if(nearest.Time>0){advance(nearest.Time);remaining-=nearest.Time;}
        auto&a=bs[nearest.A];auto&b=bs[nearest.B];
        if(nearest.AxisX)a.VX=b.VX=0;else a.VZ=b.VZ=0;
        nearest.Time=dt-remaining;result.Contacts.push_back(nearest);events++;
    }
    if(remaining>Eps){result.Exhausted=true;for(auto&b:bs)b.VX=b.VZ=0;}
    return result;
}
struct Traffic {int Id,Model,Direction;double Lane,TargetLane,Z,Speed,Cruise;}; // speed m/s
inline double FollowSpeed(const Traffic&t,const std::vector<Traffic>&all){
   auto me=Footprint(t.Model);double target=t.Cruise;
   for(auto&o:all){
      if(o.Id==t.Id)continue;
      auto s=Footprint(o.Model);
      double l=std::min(t.Lane,t.TargetLane),r=std::max(t.Lane,t.TargetLane),ol=std::min(o.Lane,o.TargetLane),orr=std::max(o.Lane,o.TargetLane);
      if(ol>r+me.X+s.X+.12||orr<l-me.X-s.X-.12)continue;
      double forward=(o.Z-t.Z)*t.Direction;if(forward<=0)continue;
      double gap=forward-me.Z-s.Z;if(gap>140)continue;
      double lead=std::max(0.,o.Speed*o.Direction*t.Direction),ideal=2.5+1.35*t.Speed;
      double controlled=std::max(0.,lead+(gap-ideal)/1.4),braking=std::sqrt(std::max(0.,lead*lead+2*7.8*std::max(0.,gap-2.5)));
      target=std::min({target,controlled,braking});
   }
   return target;
}
inline bool SafeLane(const Traffic&t,double next,const std::vector<Traffic>&all){
    if(next!=1.7&&next!=5.1&&next!=-1.7&&next!=-5.1)return false;
    if((next>0?1:-1)!=t.Direction)return false;
    auto me=Footprint(t.Model);double left=std::min(t.Lane,next)-me.X,right=std::max(t.Lane,next)+me.X,v=t.Direction*t.Speed;
    for(auto&o:all){
        if(o.Id==t.Id)continue;
        auto s=Footprint(o.Model);
        double ol=std::min(o.Lane,o.TargetLane)-s.X,orr=std::max(o.Lane,o.TargetLane)+s.X;if(orr<left||ol>right)continue;
        double ov=o.Direction*o.Speed,rel=o.Z-t.Z,projected=rel+(ov-v)*2.5,limit=me.Z+s.Z+std::max(2.2,1.15*std::abs(ov-v));
        if(std::min(rel,projected)<limit&&std::max(rel,projected)>-limit)return false;
    }
    return true;
}
inline bool SafeSpawn(const Body&candidate,const std::vector<Body>&occupied){
    auto c=candidate;c.HZ+=5.;for(const auto& b:occupied)if(b.Id!=c.Id&&Overlap(c,b,Skin))return false;return true;
}
inline int Damage(double impact){
    return impact<1.25?0:std::clamp(static_cast<int>(std::lround(impact*1.2)),1,40);
}
}
