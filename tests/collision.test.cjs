const assert=require("node:assert/strict");
const P=require("../dist/collision.js");
let count=0;
function test(name,fun){fun();count++;console.log("PASS",name)}
function clean(bs){for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++)assert(!P.overlap(bs[i],bs[j]),"penetration "+bs[i].id+"/"+bs[j].id)}
function pair(a,b,dt=1){const r=P.solve([a,b],dt);clean(r.bodies);return r}
test("High-speed rear impact stops in front of stationary car",()=>{
 const r=pair(P.box("player",5.1,0,"player",0,45),P.box("car",5.1,20,1),1);
 assert(r.contacts.length);assert(r.bodies[0].z<r.bodies[1].z);assert.equal(r.bodies[0].vz,0);assert(P.damage(r.contacts)>0);
});
test("Stationary player hit by a moving oncoming bus",()=>{
 const r=pair(P.box("player",5.1,0,"player"),P.box("bus",5.1,40,7,0,-40),2);
 assert(r.contacts.length);assert(r.bodies[1].z>r.bodies[0].z);assert(P.damage(r.contacts)>0);
});
test("Side impact while changing lanes",()=>{
 const r=pair(P.box("player",1.7,0,"player",8,4),P.box("car",5.1,0,1,0,4),1);
 assert(r.contacts.some(c=>c.axis==="x"));assert(r.bodies[0].x<r.bodies[1].x);
});
test("Opposite adjacent lanes pass without touching",()=>{
 const r=pair(P.box("player",1.7,0,"player",0,40),P.box("car",-1.7,20,1,0,-20),1);
 assert.equal(r.contacts.length,0);assert(r.bodies[0].z>r.bodies[1].z);
});
test("Vehicle at rest keeps blocking repeated throttle",()=>{
 let a=P.box("player",5.1,0,"player",0,200),b=P.box("car",5.1,12,1);
 for(let i=0;i<400;i++){const r=pair(a,b,.05);a=r.bodies[0];b=r.bodies[1];a.vz=200;assert(a.z<b.z)}
});
test("Three-car pile-up maintains separation",()=>{
 let r=P.solve([P.box("a",5.1,-30,"player",0,60),P.box("b",5.1,0,7,0,20),P.box("c",5.1,15,1)],1);
 clean(r.bodies);assert(r.contacts.length>=2);
});
test("Simultaneous head-on and side collision",()=>{
 let r=P.solve([P.box("player",1.7,0,"player",3,20),P.box("front",1.7,20,0,0,-10),P.box("side",5.1,12,1,-4,4)],1);
 clean(r.bodies);assert(r.contacts.length);
});
test("Initial overlapping bodies are separated",()=>{
 const r=pair(P.box("a",5.1,0,"player"),P.box("b",5.1,1,1),.05);
 assert(r.initialOverlap);clean(r.bodies);
});
test("Lane change prevented by adjacent vehicle",()=>{
 const t={id:1,model:1,lane:5.1,target:5.1,z:30,speed:50,dir:1};
 const o={id:2,model:1,lane:1.7,target:1.7,z:25,speed:80,dir:1};
 assert(!P.safeLane(t,1.7,[t,o],{lane:5.1,z:-100,speed:0}));
 assert(P.safeLane(t,1.7,[t],{lane:5.1,z:-100,speed:0}));
 assert(!P.safeLane(t,-1.7,[t],{lane:5.1,z:-100,speed:0}));
});
test("Traffic brakes for player and will not spawn on occupied location",()=>{
 const t={id:0,model:1,lane:5.1,target:5.1,z:0,speed:60,cruise:60,dir:1},p={lane:5.1,z:17,speed:0,model:"player",dir:1};
 assert(P.followSpeed(t,[t,p])<t.speed/3.6);
 assert(!P.safeSpawn({...t,z:17},[],p));assert(P.safeSpawn({...t,lane:1.7,z:120},[],p));
});
test("Stopped player, AI approach simulation 600 steps",()=>{
 let traffic=[{id:0,model:1,lane:5.1,target:5.1,z:-100,speed:70,cruise:70,dir:1}],p={lane:5.1,z:0,speed:0};
 // Direction-reversed approach from behind, player does not move.
 traffic[0].z=-80;
 for(let i=0;i<600;i++){const r=P.step(traffic,p,{lane:p.lane,z:p.z},.05);p={lane:r.lane,z:r.z,speed:r.speed};clean([P.box("p",p.lane,p.z,"player"),...traffic.map(t=>P.box(t.id,t.lane,t.z,t.model))]);assert(traffic[0].z<p.z)}
 assert(traffic[0].speed<1);
});
test("Damage scales with impact, gentle contact does not drain bodywork",()=>{
 assert.equal(P.damage([{impact:.2}]),0);
 assert(P.damage([{impact:12}])>P.damage([{impact:3}]));
 assert.equal(P.damage([{impact:100}]),40);
});
test("Deterministic 1000 randomized non-overlapping sweeps",()=>{
 let seed=77;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 for(let k=0;k<1000;k++){
  let bs=[];
  for(let j=0;j<5;j++){let b=P.box(j,[-5.1,-1.7,1.7,5.1][Math.floor(rand()*4)],j*22-40,j,(rand()-.5)*16,(rand()-.5)*100);if(bs.every(o=>!P.overlap(b,o)))bs.push(b)}
  let r=P.solve(bs,.05+rand()*.95);clean(r.bodies);
 }
});
test("32-vehicle route simulation, repeated player movement and lane changes",()=>{
 const traffic=Array.from({length:32},(_,i)=>({id:i,model:i%9,z:35+i*18,dir:i%3===0?-1:1,lane:(i%3===0?-1:1)*(i%2?1.7:5.1),target:(i%3===0?-1:1)*(i%2?1.7:5.1),speed:40+i%4*10,cruise:40+i%4*10}));
 let p={lane:5.1,z:0,speed:0};
 for(let i=0;i<1800;i++){const lane=Math.max(-5.1,Math.min(5.1,p.lane+Math.sin(i*.02)*.10));const r=P.step(traffic,p,{lane,z:p.z+Math.min(40,p.speed/3.6+.5)*.05},.05);p={lane:r.lane,z:r.z,speed:r.speed};clean([P.box("p",p.lane,p.z,"player"),...traffic.map(t=>P.box(t.id,t.lane,t.z,t.model))]);assert(!r.exhausted)}
});
console.log("TOTAL",count,"tests passed");
