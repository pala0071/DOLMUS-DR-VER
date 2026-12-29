/* Dolmuş Driver – İstanbul | Faz 1
 * Fixed-step, conservative swept rectangle collision in route coordinates.
 * Units: metres and seconds. Speed exposed to gameplay in km/h.
 * Original code; no external engine/assets required by the legacy client.
 */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.DolmusPhysics=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const SKIN=.025, EPS=1e-8, MAX_EVENTS=160;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const size=model=>{
    // Conservative envelope of visible body + turning/road curvature allowance.
    if(model==="player")return {hx:1.43,hz:2.85};
    if(model%5===0)return {hx:1.14,hz:2.12}; // hatch
    if(model%7===0)return {hx:1.51,hz:5.16}; // bus
    if(model%4===0)return {hx:1.39,hz:2.85}; // van
    return {hx:1.19,hz:2.40}; // sedan
  };
  function box(id,x,z,model,vx=0,vz=0){return {id,x,z,...size(model),vx,vz}}
  function overlap(a,b,skin=0){
    return Math.abs(a.x-b.x)<a.hx+b.hx+skin-EPS&&Math.abs(a.z-b.z)<a.hz+b.hz+skin-EPS;
  }
  // Relative-motion slab intersection against a Minkowski-expanded obstacle.
  function sweep(a,b,duration){
    const dx=b.x-a.x,dz=b.z-a.z,rvx=b.vx-a.vx,rvz=b.vz-a.vz;
    const extX=a.hx+b.hx+SKIN,extZ=a.hz+b.hz+SKIN;
    function slab(p,v,e){
      if(Math.abs(v)<EPS)return Math.abs(p)<=e+EPS?[-Infinity,Infinity]:null;
      const t1=(-e-p)/v,t2=(e-p)/v;return [Math.min(t1,t2),Math.max(t1,t2)];
    }
    const sx=slab(dx,rvx,extX),sz=slab(dz,rvz,extZ);
    if(!sx||!sz)return null;
    const entry=Math.max(sx[0],sz[0]),exit=Math.min(sx[1],sz[1]);
    if(entry>exit+EPS||exit<-EPS||entry>duration+EPS||entry<-EPS)return null;
    const time=clamp(entry,0,duration),axis=sx[0]>sz[0]?"x":"z";
    const delta=axis==="x"?dx+rvx*time:dz+rvz*time;
    const normal=delta<0?-1:1,relative=axis==="x"?rvx:rvz;
    if(relative*normal>=-EPS)return null;
    return {time,axis,normal,impact:Math.max(0,-relative*normal)};
  }
  // Only needed if a newly loaded state already intersects. Split the smallest
  // penetration, including a skin gap. A stable id fallback avoids random motion.
  function separate(a,b){
    const px=a.hx+b.hx+SKIN-Math.abs(b.x-a.x),
      pz=a.hz+b.hz+SKIN-Math.abs(b.z-a.z);
    if(px<=EPS||pz<=EPS)return false;
    const axis=px<pz?"x":"z",d=b[axis]-a[axis],s=d<0?-1:1;
    const shift=(axis==="x"?px:pz)/2+SKIN*.001;
    a[axis]-=s*shift;b[axis]+=s*shift;
    return true;
  }
  function solve(bodies,duration){
    const bs=bodies.map(b=>({...b})),contacts=[];
    let initialOverlap=false;
    for(let iteration=0;iteration<16;iteration++){
      let corrected=false;
      for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){
        if(overlap(bs[i],bs[j],SKIN)&&separate(bs[i],bs[j])){corrected=true;initialOverlap=true}
      }
      if(!corrected)break;
    }
    let remaining=duration,events=0;
    function advance(dt){for(const b of bs){b.x+=b.vx*dt;b.z+=b.vz*dt}}
    while(remaining>EPS&&events<MAX_EVENTS){
      let hit=null;
      for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){
        const h=sweep(bs[i],bs[j],remaining);
        if(h&&(!hit||h.time<hit.time-EPS))hit={...h,i,j};
      }
      if(!hit){advance(remaining);remaining=0;break}
      if(hit.time>0){advance(hit.time);remaining-=hit.time}
      const a=bs[hit.i],b=bs[hit.j],axis=hit.axis,vel=axis==="x"?"vx":"vz";
      // Kinematic inelastic response: stop closing motion, preserve tangential movement.
      // Never advance a body through another even if it is already stationary.
      a[vel]=0;b[vel]=0;
      contacts.push({a:a.id,b:b.id,axis,impact:hit.impact,time:duration-remaining});
      events++;
    }
    // A pathological pile-up freezes the unprocessed fraction instead of tunneling.
    if(remaining>EPS)for(const b of bs){b.vx=0;b.vz=0}
    return {bodies:bs,contacts,initialOverlap,exhausted:remaining>EPS};
  }
  function snapshot(traffic,player){
    return [box("player",player.lane,player.z,"player",0,player.speed/3.6),
      ...traffic.map((t,i)=>box(t.id??i,t.lane,t.z,t.model,0,t.dir*t.speed/3.6))];
  }
  function safeLane(t,next,traffic,player){
    if(![1.7,5.1,-1.7,-5.1].includes(next)||Math.sign(next)!==t.dir)return false;
    const me=size(t.model),horizon=2.5,v=t.dir*t.speed/3.6;
    const left=Math.min(t.lane,next)-me.hx,right=Math.max(t.lane,next)+me.hx;
    const others=[{...player,model:"player",dir:1,target:player.lane},...traffic.filter(o=>o!==t)];
    for(const o of others){
      const s=size(o.model);
      const ol=Math.min(o.lane,o.target??o.lane)-s.hx,or=Math.max(o.lane,o.target??o.lane)+s.hx;
      if(or<left||ol>right)continue;
      const ov=o.dir*o.speed/3.6,rel=o.z-t.z,projected=rel+(ov-v)*horizon;
      const limit=me.hz+s.hz+Math.max(2.2,1.15*Math.abs(ov-v));
      if(Math.min(rel,projected)<limit&&Math.max(rel,projected)>-limit)return false;
    }
    return true;
  }
  function followSpeed(t,all){
    const my=size(t.model),speed=t.speed/3.6,desired=(t.cruise??t.speed)/3.6;
    let target=desired;
    for(const o of all){
      if(o===t)continue;
      const s=size(o.model),l=Math.min(t.lane,t.target??t.lane),r=Math.max(t.lane,t.target??t.lane);
      const ol=Math.min(o.lane,o.target??o.lane),or=Math.max(o.lane,o.target??o.lane);
      if(ol>r+my.hx+s.hx+.12||or<l-my.hx-s.hx-.12)continue;
      const forward=(o.z-t.z)*t.dir;
      if(forward<=0)continue;
      const gap=forward-my.hz-s.hz;
      if(gap>140)continue;
      const lead=Math.max(0,o.speed/3.6*o.dir*t.dir);
      const idealGap=2.5+1.35*speed;
      const controlled=Math.max(0,lead+(gap-idealGap)/1.4);
      const braking=Math.sqrt(Math.max(0,lead*lead+2*7.8*Math.max(0,gap-2.5)));
      target=Math.min(target,controlled,braking);
    }
    return target;
  }
  function safeSpawn(candidate,traffic,player){
    const c=box("candidate",candidate.lane,candidate.z,candidate.model);
    return snapshot(traffic,player).every(o=>!overlap({...c,hz:c.hz+5},o,SKIN));
  }
  function recycle(traffic,player){
    for(const t of traffic){
      const behind=t.z<player.z-115,far=t.z>player.z+470;
      if(!behind&&!far)continue;
      const lane=t.dir*(t.model%2?1.7:5.1);
      // Departed traffic is recycled only at distant, verified vacant points.
      // Oncoming cars enter ahead, same-direction cars enter either far end.
      const forward=behind||t.dir<0;
      for(let i=0;i<12;i++){
        const candidate={...t,lane,target:lane,z:player.z+(forward?260+i*15:-90-i*12)};
        if(safeSpawn(candidate,traffic.filter(o=>o!==t),player)){
          t.z=candidate.z;t.lane=lane;t.target=lane;t.speed=t.cruise??t.speed;break;
        }
      }
    }
  }
  function step(traffic,player,desired,dt){
    dt=clamp(dt,0,0.25);
    if(dt===0)return {lane:player.lane,z:player.z,speed:player.speed,contacts:[]};
    const car={...player,model:"player",dir:1,target:desired.lane};
    recycle(traffic,player);
    const all=[car,...traffic],bodies=[box("player",player.lane,player.z,"player",(desired.lane-player.lane)/dt,(desired.z-player.z)/dt)];
    traffic.forEach((t,i)=>{
      t.id??=i;t.cruise??=t.speed;
      const current=t.speed/3.6,target=followSpeed(t,all);
      const v=clamp(target,current-9.5*dt,current+2.3*dt);
      const lateral=Math.abs(t.target-t.lane)>0.015&&safeLane(t,t.target,traffic,car)
        ?clamp((t.target-t.lane)*.9,-1.65,1.65):0;
      bodies.push(box(t.id,t.lane,t.z,t.model,lateral,Math.max(0,v)*t.dir));
    });
    const result=solve(bodies,dt),p=result.bodies[0];
    for(let i=0;i<traffic.length;i++){
      const t=traffic[i],b=result.bodies[i+1];t.lane=b.x;t.z=b.z;t.speed=Math.max(0,b.vz*t.dir*3.6);
    }
    return {lane:p.x,z:p.z,speed:Math.max(0,p.vz*3.6),contacts:result.contacts.filter(c=>c.a==="player"||c.b==="player"),exhausted:result.exhausted};
  }
  function damage(contacts){
    return contacts.reduce((sum,c)=>sum+(c.impact>=1.25?clamp(Math.round(c.impact*1.2),1,40):0),0);
  }
  return {size,box,overlap,sweep,solve,safeLane,followSpeed,safeSpawn,recycle,step,damage};
});
