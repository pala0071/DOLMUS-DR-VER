// Four orthographic views of the same vehicle. Chase camera uses the rear view.
globalThis.DDVan=(()=>{
 const atlas=new Image(),painted=document.createElement('canvas');
 let paint='',view=2;
 atlas.src='assets/van13.webp';
 const crops=[[145,10,480,540],[940,10,424,540],[8,593,752,373],[776,593,752,373]];
 function texture(color){
  if(color==='#18b5ca')return atlas;
  if(paint===color)return painted;
  painted.width=atlas.width;painted.height=atlas.height;
  const c=painted.getContext('2d'),rgb=color.slice(1).match(/../g).map(x=>parseInt(x,16));
  c.drawImage(atlas,0,0);const pixels=c.getImageData(0,0,atlas.width,atlas.height),d=pixels.data;
  for(let i=0;i<d.length;i+=4){
   const blue=d[i+2],weight=Math.min(1,(Math.min(d[i+1],blue)-d[i]-12)/45);
   if(weight<=0||!d[i+3])continue;
   for(let j=0;j<3;j++)d[i+j]=d[i+j]*(1-weight)+weight*(rgb[j]*blue/234+Math.max(0,blue-222)*1.6);
  }
  c.putImageData(pixels,0,0);paint=color;return painted
 }
 function draw(c,id,cfg,route,state,now){
  const [x,y,w,h]=crops[id];c.drawImage(texture(cfg.paint),x,y,w,h,0,0,w,h);
  function label(s,u,v,size,width,col='#121b23'){c.fillStyle=col;c.font='900 '+size+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,u-x,v-y,width)}
  if(id<2){
   label(route.name.split('–').pop().trim().toLocaleUpperCase('tr-TR'),id?1152:384,40,15,92);
   label(cfg.plate,id?1072:385,id?428:459,18,100);
   if(!id){label(cfg.nickname,384,120,16,220,'white');route.stops.slice(0,5).forEach((s,i)=>label(s,282,167+i*16,13,95,'#eee'))}
   if(id&&state){
    const blink=Math.floor(now/350)%2;
    c.save();c.shadowBlur=15;
    for(const side of [-1,1]){
     const u=1152+side*187-x;
     if(state.lights||state.braking){c.fillStyle=c.shadowColor=state.braking?'#ff2716':'#d30c0c99';c.fillRect(u-8,284,16,19)}
     if(blink&&(state.hazard||state.signal===side)){c.fillStyle=c.shadowColor='#ffad12';c.fillRect(u-10,315,20,12)}
    }
    if(state.braking){c.fillStyle=c.shadowColor='#ff2915';c.fillRect(180,61,64,6)}c.restore()
   }
  }else{
   label(route.name,id===2?473:1064,646,10,66);
   if(id===2)route.stops.slice(0,7).forEach((s,i)=>label(s,394,747+i*11,9,42,'white'))
   if(cfg.tint!=='Orta'){c.fillStyle=cfg.tint==='Koyu'?'#02070aba':'#aac8d326';c.fillRect((id===2?47:1049)-x,101,440,99)}
   if(cfg.rim==='Siyah'){c.fillStyle='#10151acf';for(let u of id===2?[174,641]:[896,1362]){c.beginPath();c.arc(u-x,310,35,0,7);c.fill()}}
  }
 }
 function preview(cfg,route){
  const el=document.getElementById('vanCanvas');if(!el||!atlas.naturalWidth)return;
  const c=el.getContext('2d'),[,,w,h]=crops[view],k=Math.min(740/w,384/h);
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,760,400);c.translate(380-w*k/2,200-h*k/2);c.scale(k,k);
  draw(c,view,cfg,route)
 }
 // Body axes in metres. The camera follows the road with a spring delay.
 function motion(s,world,dt,oldSpeed){
  const road=Math.atan(world?.slope(s.z)||0),v=s.speed/3.6;
  const m=s.rig??={heading:road,follow:road+.23,roll:0,dive:0,rollRate:0,diveRate:0,travel:0,dist:9};
  m.heading+=(road+s.steer*Math.min(.37,v*.082)-m.heading)*(1-Math.exp(-dt*9));
  m.follow+=(road+.23+s.steer*Math.min(.13,v*.03)-m.follow)*(1-Math.exp(-dt*3.6));
  m.dist+=(9+Math.min(1.6,v*.055)-m.dist)*(1-Math.exp(-dt*3));
  const accel=Math.max(-11,Math.min(6,(s.speed-oldSpeed)/(3.6*dt)));
  for(const [key,target] of [['roll',s.steer*Math.min(.066,v*.005)],['dive',accel*.005]]){
   const rate=key+'Rate';m[rate]+=((target-m[key])*120-m[rate]*15)*dt;m[key]+=m[rate]*dt
  }
  m.travel=s.z;
 }
 function camera(s,road){
  const yaw=(s.rig?.follow??road+.23)+(s.orbit||0),d=s.rig?.dist??9;
  return {yaw,d,eye:[s.x-Math.sin(yaw)*d,3.85,s.z-Math.cos(yaw)*d],pitch:.207}
 }
 // Project each face separately. Wheels have their own steering and axle transforms.
 function chase(c,s,cfg,route,now,world){
  if(!s.rig)motion(s,world,.016,s.speed);
  const m=s.rig,cam=camera(s,m.heading),a=m.heading-cam.yaw;
  const ca=Math.cos(a),sa=Math.sin(a),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
  const f=c.canvas.height*(world?.gl?.71:.81),cx=c.canvas.width/2,cy=c.canvas.height/2;
  const bob=.009*Math.min(1,s.speed/25)*(Math.sin(m.travel*1.7)+.45*Math.sin(m.travel*3.1));
  function point(x,y,z,sprung=true){
   if(sprung){x-=(y-.52)*m.roll;y+=(s.bounce||0)+bob+x*m.roll+z*m.dive;z-=(y-.52)*m.dive}
   const X=x*ca+z*sa,Z=cam.d+z*ca-x*sa,Y=y-3.85,k=f/(Z*cp-Y*sp);
   return [cx+X*k,cy-(Y*cp+Z*sp)*k]
  }
  c.save();c.resetTransform();c.lineJoin='round';
  function face(points,col,edge,width=1){
   c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.closePath();
   if(col){c.fillStyle=col;c.fill()}if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
  }
  const side=sa<0?-1:1,body=cfg.paint==='#18b5ca'?'#00bde5':cfg.paint;
  const panel=(x,y,z,Y,Z,color,edge)=>face([point(x,y,z),point(x,Y,z),point(x,Y,Z),point(x,y,Z)],color,edge);
  const roof=(x,y,z,X,Z,color,edge)=>face([point(x,y,z),point(X,y,z),point(X,y,Z),point(x,y,Z)],color,edge);
  for(const k of [1.17,1.1,1.03])face([[-k,-2.95],[k,-2.95],[k,3.1],[-k,3.1]].map(([x,z])=>point(x,.01,z,false)),'#07141f38');
  panel(side*.95,.32,-2.93,1.36,2.98,body);
  panel(side*.96,.39,-2.94,.57,2.95,'#9ca6a9','#384048');
  panel(side*.96,.33,-2.92,.4,2.95,'#18212b');
  const outline=[[-2.94,1.18],[-2.86,2.44],[-2.72,2.53],[1.77,2.53],[2.56,1.35],[2.95,1.13],[2.95,.97],[-2.95,.97]];
  face(outline.map(([z,y])=>point(side*.95,y,z)),body,'#114c5b');
  const glass=c.createLinearGradient(0,cy,0,cy+f*.22);glass.addColorStop(0,'#547283');glass.addColorStop(.45,'#192630');glass.addColorStop(1,'#050b12');
  for(const [z,Z] of [[-2.81,-1.52],[-1.48,-.34],[-.3,.7],[.74,1.56]])panel(side*.966,1.26,z,2.36,Z,glass,'#121b23');
  face([[1.65,1.25],[1.65,2.35],[1.8,2.35],[2.47,1.32]].map(([z,y])=>point(side*.97,y,z)),glass,'#0e2029');
  panel(side*.98,1.04,1.71,1.09,1.98,'#17262d');
  if(side>0)for(const z of [-.34,.18,.7])panel(.98,.35,z,2.37,z+.04,'#151d20');
  panel(side*1.18,1.19,2.13,1.59,2.32,'#adc0cb','#142631');
  panel(side*1.01,.58,.95,.63,1.09,'#ff9926');
  for(const z of [-1.81,1.93]){
   const far=-side*.85;
   face([[far-.105,.04],[far+.105,.04],[far+.105,.38],[far-.105,.38]].map(([x,y])=>point(x,y,z,false)),'#121419')
  }
  for(const z of [-1.81,1.93]){
   const steer=z>0?s.steer*.48:0;
   function hub(t,r,depth=0){const l=Math.sin(t)*r;return point(side*(1+depth)+l*Math.sin(steer),.393+r*Math.cos(t),z+l*Math.cos(steer),false)}
   function disc(r,color,depth=0){face(Array.from({length:24},(_,i)=>hub(i*Math.PI/12,r,depth)),color)}
   disc(.425,'#07111a');disc(.39,'#212328',.025);disc(.273,'#b5bdc2',.03);disc(.224,'#26303a',.035);
   for(let n=0;n<8;n++){let t=n*Math.PI/4-m.travel/.393;face([hub(t,.06,.04),hub(t-.18,.24,.04),hub(t+.18,.24,.04)],cfg.rim==='Siyah'?'#424850':'#e1e2dc')}
   disc(.09,'#7d858f',.045)
  }
  roof(-.9,2.5,-2.85,.9,1.84,body,'#09485a');
  for(let i=-3;i<=3;i++)roof(i*.21,2.515,-2.62,i*.21+.045,1.55,'#ffffff35','#07394b38');
  roof(-.4,2.72,1.19,.4,1.64,'#ecedef','#647177');
  face([point(-.4,2.52,1.19),point(-.4,2.72,1.19),point(.4,2.72,1.19),point(.4,2.52,1.19)],'#f8f6ed','#46606a');
  const sign=point(0,2.59,1.19);c.fillStyle='#101827';c.textAlign='center';c.font='bold '+Math.max(7,f*.012)+'px sans-serif';c.fillText(route.name.split('–').pop().trim().toLocaleUpperCase('tr-TR'),...sign,f*.065);
  // Rear door texture is UV mapped onto the rear plane in perspective strips.
  const img=texture(cfg.paint);
  if(cfg.led)panel(side*.98,.42,-2.89,.46,2.88,'#a2ffff');
  if(cfg.tint!=='Orta')panel(side*.968,1.28,-2.8,2.34,1.55,cfg.tint==='Koyu'?'#000b':'#93ced854');
  if(s.dirt)panel(side*.99,.44,-2.89,.98,2.85,'rgba(104,78,47,'+s.dirt/245+')');
  if(ca<0){
   const front=(x,y,X,Y,col,z=2.98)=>face([[x,y],[X,y],[X,Y],[x,Y]].map(([u,v])=>point(u,v,z)),col);
   const windshield=(x,y)=>point(x,y,2.55-(y-1.3)*.66);
   face([windshield(-.96,1.27),windshield(.96,1.27),windshield(.93,2.47),windshield(-.93,2.47)],glass,'#19232c');
   roof(-.95,1.27,2.54,.95,2.98,body);
   roof(-.31,1.29,2.55,.31,2.99,'#e92b32');
   front(-.96,.32,.96,1.28,body);front(-.57,.62,.57,1.07,'#111d26');
   for(let j=0;j<3;j++)front(-.53,.71+j*.13,.53,.745+j*.13,'#97a5ae');
   for(const k of [-1,1]){
    front(.6*k,.77,.91*k,1.1,s.lights||s.flash>now?'#ffffdd':'#b9cdd4');
    for(let j of [.36,.72])front(j*k,.45,(j+.14)*k,.57,'#f8f8dc')
   }
   front(-.27,.41,.27,.56,'#fff');c.font='bold '+Math.max(7,f*.011)+'px sans-serif';c.fillText(cfg.plate,...point(0,.45,3),f*.06);
   if(cfg.led)front(-.88,.33,.88,.36,'#adffff');
   c.restore();return
  }
  face([point(-.95,.30,-2.92),point(.95,.30,-2.92),point(.95,2.51,-2.92),point(-.95,2.51,-2.92)],body);
  face([point(-.92,.29,-2.94),point(.92,.29,-2.94),point(.92,.37,-2.94),point(-.92,.37,-2.94)],'#1b282c');
  for(let i=0;i<32;i++){
   const x=-1+i/16,p=point(x,2.53,-2.93),q=point(x+1/16,2.53,-2.93),r=point(x,.29,-2.93);
   c.save();c.transform(q[0]-p[0],q[1]-p[1],r[0]-p[0],r[1]-p[1],...p);
   c.drawImage(img,946+i*12.875,63,12.88,423,0,0,1.09,1);c.restore()
  }
  function rear(x,y,X,Y,color){face([[x,y],[X,y],[X,Y],[x,Y]].map(([u,v])=>point(u,v,-2.95)),color)}
  if(cfg.bumper==='Krom')rear(-.93,.28,.93,.4,'#c5cfd3');
  if(cfg.led)rear(-.91,.4,.91,.432,'#76f7ff');
  if(cfg.exhaust==='Çift')for(let x of [-.82,.68]){rear(x,.19,x+.14,.29,'#afbbc4');rear(x+.02,.21,x+.12,.27,'#182022')}
  if(s.dirt)for(let i=0;i<s.dirt*3;i++){
   let x=Math.sin(i*823)*.9,y=.32+(.5+.5*Math.cos(i*314))**3*.7;
   rear(x,y,x+.04,y+.023,'#67472277')
  }
  if(cfg.weather==='Gece')rear(-.91,.3,.91,2.43,'#07142a60');
  rear(-.65,.517,-.125,.657,'#f3f3ed');const plate=point(-.388,.555,-2.96);
  c.fillStyle='#101820';c.font='bold '+Math.max(7,f*.014)+'px sans-serif';c.fillText(cfg.plate,...plate,f*.076);
  for(const side of [-1,1]){
   c.save();c.shadowBlur=10;
   if(s.braking||s.lights){c.shadowColor='#ff1300';rear(side*.85,1.18,side*.94,1.32,s.braking?'#ff361f':'#bf1512')}
   if((s.hazard||s.signal===side)&&Math.floor(now/350)%2){c.shadowColor='#ff9b09';rear(side*.857,1.045,side*.966,1.15,'#ffb229')}
   c.restore()
  }
  if(s.braking)rear(-.15,2.445,.15,2.48,'#ff2b17');
  c.restore()
 }
 return {motion,camera,get ready(){return atlas.naturalWidth>0},preview,chase,select(i){view=i},get view(){return view},onload(fn){atlas.onload=fn}}
})();
