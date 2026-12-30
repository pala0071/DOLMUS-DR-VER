'use strict';
function bayWidth(stops,z){
 for(const p of stops||[]){const d=Math.abs(p.z-z);if(d<40)return Math.min(3.5,(40-d)*.175)}
 return 0
}
function clearStreet(stops,z){return (stops||[]).some(p=>Math.abs(p.z-z)<54)}
globalThis.DDStreet=(()=>{
 const load=src=>{if(typeof Image==='undefined')return {};const img=new Image();img.src='assets/'+src+'.webp';return img};
 const people=load('people'),places=load('places');
 const sights=[
 [[0,0,'Viaport AVM',18], [2,6,'Sultanbeyli Gölet',12],[3,1,'Sancaktepe Saat Kulesi',19]],
 [[3,2,'Haydarpaşa Garı',23]],[[0,3,'Kız Kulesi',17]],[[2,4,'Ortaköy Camii',22]],[[4,5,'Galata Kulesi',25]]];
 function draw(c,s,w,stops,cfg,now){
  const gl=!!w.gl,cam=s.camera===1?DDVan.camera(s,Math.atan(w.slope(s.z))):null;
  const [ex,ey,ez]=cam?cam.eye:[s.x,s.camera===2?2.24:1.89,s.z+(s.camera===2?2.4:0)];
  const yaw=cam?cam.yaw:Math.atan(w.slope(s.z))+s.steer*.095,pitch=cam?cam.pitch:s.camera===2?.15:.165;
  const a=Math.cos(yaw),b=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const f=c.canvas.height*(gl?.71:.81),cx=c.canvas.width*.5,cy=c.canvas.height*.5;
  function P(l,h,z){let x=w.center(z)+l-ex,k=z-ez,d=k*a+x*b,r=d*cp-(h-ey)*sp;
   if(r<1.2)return null;return [cx+(x*a-k*b)*f/r,cy-((h-ey)*cp+d*sp)*f/r,f/r]}
  function tag(p,title){
   if(!p)return;const size=Math.max(11,Math.min(20,p[2]*.66));c.font='bold '+size+'px system-ui';c.textAlign='center';let width=c.measureText(title).width+16;
   c.fillStyle='#0b353cef';c.fillRect(p[0]-width/2,p[1]-size,width,size*1.6);
   c.fillStyle='#ffdc80';c.fillText(title,p[0],p[1]+size*.16)
  }
  function oval(p,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(p[0],p[1],p[2]*rx,p[2]*ry,0,0,Math.PI*2);c.fill()}
  function person(l,z,i){
   const p=P(l,.16,z);if(!p||!people.naturalWidth||p[2]>f*.42)return;
   const h=p[2]*(1.77+(i%3)*.06);
   oval(p,.28,.055,'#15273260');c.drawImage(people,(i%4)*384,Math.floor(i/4)*512,384,512,p[0]-h*.375,p[1]-h*.97,h*.75,h)
  }
  c.save();c.resetTransform();
  if(cfg.weather==='Gece')c.globalAlpha=.75;
  for(const [n,i,label,size] of sights[cfg.route]){
   let z=stops[n].z+24,d=z-ez;if(d<4||d>260)continue;
   let l=i===0?22:i===2?25:i===3?24:18,p=P(l,0,z);if(!p)continue;
   const h=size*p[2];c.save();c.globalAlpha*=Math.min(1,(260-d)/70);
   if(i===6||i===3){
    const water=P(26,0,z);if(water){
     oval(water,14,3.6,'#658760');oval(water,13.6,3.35,'#3e99ac');
     for(let j=0;j<34;j++){const t=j*2.4;c.fillStyle='#b6f3ef9c';c.fillRect(water[0]+(Math.cos(t)*10+.33*Math.sin(now*.002+j))*p[2],water[1]+Math.sin(t*3)*p[2]*1.9,p[2]*.84,1)}
     if(i===6)for(let j=-4;j<=4;j++){const q=[water[0]+j*p[2]*2.7,water[1]-p[2]*3,p[2]];c.fillStyle='#625038';c.fillRect(q[0],q[1]-2*p[2],.22*p[2],2*p[2]);q[1]-=p[2]*2.5;oval(q,1.45,1.8,j%2?'#467638':'#659445')}
    }
   }
   if(i!==6&&places.naturalWidth)c.drawImage(places,i%3*512+2,Math.floor(i/3)*512+2,508,508,p[0]-h/2,p[1]-h*.96,h,h);
   if(d<148)tag(P(l,i===6?5:1.4,z),label);
   c.restore()
  }
  for(let z=Math.floor((ez+68)/20)*20;z>ez+2;z-=20){
   if(z<0)continue;let j=(z/20+cfg.route*3)%8;
   if(!clearStreet(stops,z))person(8.1,z+3*Math.sin(s.time*.45+j),j);
   person(-8.2,z+3+Math.sin(s.time*.38+j)*4,(j+4)%8)
  }
  function board(l,z,h,width,height,color){
   const p=P(l,h,z);if(!p||p[2]>f*.32)return;
   c.fillStyle=color;c.fillRect(p[0]-width*p[2]/2,p[1]-height*p[2],width*p[2],height*p[2])
  }
  function paint(l,r,z,d,color){
   let points=[P(l,.03,z),P(r,.03,z),P(r,.03,z+d),P(l,.03,z+d)];
   if(points.some(p=>!p))return;
   c.fillStyle=color;c.beginPath();for(const p of points)c.lineTo(p[0],p[1]);c.closePath();c.fill()
  }
  for(let n=Math.floor(s.z/210);n<=Math.floor(s.z/210)+1;n++){
   for(let j=0;j<12;j++)paint(j*.56,j*.56+.55,n*210+88,1.35,j%2?'#f3b52c':'#353939');
   paint(4.2,5.4,n*210+154,1.6,'#384048')
  }
  for(const t of traffic)if(t.z>s.z&&t.z-s.z<65){
   if(t.rival)tag(P(t.lane,2.7,t.z),'DOLMUŞ');
   if(cfg.weather==='Gece')for(const x of [-.65,.65]){let p=P(t.lane+x,.78,t.z-2);if(p)oval(p,.17,.1,t.dir<0?'#fff4ba':'#ff4141')}
  }
  if(cfg.weather==='Gece')for(let z=Math.floor(s.z/24)*24;z<s.z+100;z+=24){
   for(let k of [-1,1]){
    board(k*7.4,z,0,.1,5,'#252e36');
    let p=P(k*7.4,5,z);if(p){oval(p,1.2,1.2,'#fff49c23');oval(p,.24,.19,'#ffe8a1')}
    board(k*11,z,2,2,.85,'#ffd487c0')
   }
  }
  for(const [i,stop] of stops.entries()){
   const light=stop.z+175,station=stop.z+85,check=stop.z+290;
   if(station-ez<135&&station>ez+2){
    for(let x of [8.7,11.8]){board(x,station,0,.2,4,'#bfc5c5');board(x,station,0,.83,1.7,'#087470');board(x,station,.9,.6,.5,'#fff')}
    board(10.3,station,4,5,.6,'#ed9824');tag(P(10.3,4.15,station),'MOTORİN · '+price()+' TL')
   }
   if(light-ez<115&&light>ez+2){
    const color=signal(light);
    board(7.1,light,0,.13,4.6,'#273033');board(7.1,light,2.5,.78,2.22,'#11191b');
    for(const [j,name,hex] of [[0,'Yeşil','#28f88a'],[1,'Sarı','#ffc331'],[2,'Kırmızı','#ff3838']]){
     const p=P(7.1,2.91+j*.69,light);if(p)oval(p,.273,.273,color===name?hex:'#394447')
    }
    paint(0,6.8,light,.22,'#ffffff');
    for(let j=-8;j<=8;j++)paint(j*.8,j*.8+.44,light+2,3,'#eeeeed');
    if(color==='Kırmızı')person(8.2-(marshal(light)-19)*1.28,light+3,i);
    if(light-ez>12)tag(P(7.6,5.1,light),color)
   }
   if(check-ez<125&&check>ez+2){
    board(8,check,0,2.8,1.26,'#f1f4f8');board(8,check,.55,2.8,.36,'#2160b4');
    board(8,check,1.25,.9,.22,Math.floor(now/350)%2?'#ff4242':'#289dff');
    tag(P(8,2.5,check),'POLİS · 70');person(7,check-2,3);
    tag(P(7.8,4.2,check-37),(cfg.route===0?'TEM · ':cfg.route===1?'E-5 · ':'')+routes[cfg.route].stops[(i+1)%stops.length]+' ↑')
   }
   if(s.free)continue;

   const d=stop.z-ez;if(d< -5||d>118)continue;
   for(let j=0;j<Math.min(7,stop.waiting+(stop.alighted||0));j++)person(11.05+j%2*.46,stop.z-1.8+j*1.12,(j+i*3+cfg.route)%8);
   if(d>1)tag(P(11.9,3.16,stop.z),stop.name)
  }
  c.restore()
 }
 return {draw}
})();
