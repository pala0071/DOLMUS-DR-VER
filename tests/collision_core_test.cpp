#include "DolmusCollisionCore.h"
#include <cassert>
#include <iostream>
#include <random>
using namespace Dolmus;
void Clean(const std::vector<Body>&b){for(size_t i=0;i<b.size();i++)for(size_t j=i+1;j<b.size();j++)assert(!Overlap(b[i],b[j]));}
int main(){
    auto rear=Solve({MakeBody(-1,5.1,0,-1,0,45),MakeBody(1,5.1,20,1)},1);
    Clean(rear.Bodies);assert(!rear.Contacts.empty()&&Damage(rear.Contacts[0].Impact)>0&&rear.Bodies[0].Z<rear.Bodies[1].Z);
    auto head=Solve({MakeBody(-1,5.1,0,-1),MakeBody(1,5.1,40,7,0,-40)},2);
    Clean(head.Bodies);assert(!head.Contacts.empty());
    auto side=Solve({MakeBody(-1,1.7,0,-1,8,4),MakeBody(1,5.1,0,1,0,4)},1);
    Clean(side.Bodies);assert(!side.Contacts.empty()&&side.Contacts[0].AxisX);
    auto pass=Solve({MakeBody(-1,1.7,0,-1,0,40),MakeBody(1,-1.7,20,1,0,-20)},1);
    Clean(pass.Bodies);assert(pass.Contacts.empty());
    auto queue=Solve({MakeBody(1,5.1,-30,-1,0,60),MakeBody(2,5.1,0,7,0,20),MakeBody(3,5.1,15,1)},1);
    Clean(queue.Bodies);assert(queue.Contacts.size()>=2);
    Traffic t={1,1,1,5.1,5.1,30,13.9,13.9},other={2,1,1,1.7,1.7,25,22.2,22.2};
    assert(!SafeLane(t,1.7,{t,other}));assert(SafeLane(t,1.7,{t}));
    Traffic player={-1,-1,1,5.1,5.1,45,0,0};assert(FollowSpeed(t,{t,player})<t.Speed);
    assert(!SafeSpawn(MakeBody(4,5.1,45,1),{MakeBody(-1,5.1,45,-1)}));assert(Damage(.2)==0);
    std::mt19937 rng(42);std::uniform_real_distribution<double>d(0,1);double lanes[]={-5.1,-1.7,1.7,5.1};
    for(int k=0;k<1000;k++){std::vector<Body>bs;for(int j=0;j<5;j++)bs.push_back(MakeBody(j,lanes[int(d(rng)*4)],j*22-40,j,(d(rng)-.5)*16,(d(rng)-.5)*100));Clean(Solve(bs,.05+d(rng)*.95).Bodies);}
    std::cout<<"PASS portable UE5 collision core: rear, head-on, side, adjacent, pileup, traffic, 1000 random sweeps\n";
}
