/* Original layered cockpit renderer. Window apertures are alpha; scene and controls are live.
 * Keep this separate from the simulation: failure to load art never interrupts driving. */
(function(root){
'use strict';
const W=1280,H=720, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const art={plate:null,wheel:null,ready:false};
if(typeof Image!=='undefined'){
 let count=0;const load=(key,url)=>{let i=new Image();i.onload=()=>{art[key]=i;art.ready=++count===2};i.onerror=()=>{art.ready=false};i.src=url};
 load('plate','assets/cockpit-dd.webp');load('wheel','assets/steering-dd.webp');
}
let mirrorCanvas=null,mirrorWorld=null,mirrorRoute=-1,lastCapture=-Infinity,gearPose={x:0,y:0,gear:null,last:0};
function rounded(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function rect(c,x,y,w,h,r,fill,stroke,sw=1){rounded(c,x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.stroke()}}
function poly(c,pts,fill,stroke,sw=1){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=sw;c.stroke()}}
function line(c,x,y,x2,y2,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()}
function circle(c,x,y,r,fill,stroke,width=1){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function txt(c,x,y,s,size,color='#e8e6e1',align='center',weight=600){c.fillStyle=color;c.font=weight+' '+size+'px system-ui, sans-serif';c.textAlign=align;c.textBaseline='alphabetic';c.fillText(String(s),x,y)}
function gradient(c,x,y,X,Y,stops){const g=c.createLinearGradient(x,y,X,Y);for(const [p,v] of stops)g.addColorStop(p,v);return g}
function spot(c,x,y,r,stops){const g=c.createRadialGradient(x-r*.25,y-r*.28,0,x,y,r);for(const [p,v] of stops)g.addColorStop(p,v);return g}
function meter(c,x,y,r,val,max,step,label,red=false){
 const a0=.77*Math.PI,span=1.46*Math.PI;const cen=spot(c,x,y,r,[[0,'#15191a'],[.8,'#111416'],[1,'#05090a']]);circle(c,x,y,r,cen);
 for(let tick=0;tick<=max*5/step;tick++){const n=tick*step/5;let a=a0+span*n/max,major=Math.abs(n/step-Math.round(n/step))<.001;let out=r-4,inn=out-(major?8.5:3.6);line(c,x+Math.cos(a)*inn,y+Math.sin(a)*inn,x+Math.cos(a)*out,y+Math.sin(a)*out,red&&n>=max*.84?'#df5d44':'#deded9',major?1.65:.72);if(major){let d=r-15;txt(c,x+Math.cos(a)*d,y+Math.sin(a)*d+3,n,8.2,'#e7e7e2','center',600)}}
 let a=a0+span*clamp(val/max,0,1);line(c,x-Math.cos(a)*7,y-Math.sin(a)*7,x+Math.cos(a)*(r-8),y+Math.sin(a)*(r-8),'#a84d10',3.6);line(c,x,y,x+Math.cos(a)*(r-8),y+Math.sin(a)*(r-8),'#ff9c29',1.9);circle(c,x,y,5,spot(c,x,y,5,[[0,'#3d3d39'],[1,'#101111']]),'#6a6a61',.7);txt(c,x,y+r*.43,label,8.2,'#babfbc','center',550)
}
function mirror(state,traffic,cfg,now,stops){
 if(!cfg.liveMirrors||typeof SoftwareWorld==='undefined')return null;
 const interval=({Düşük:200,Orta:120,Yüksek:80,Ultra:65})[cfg.quality]||100;
 if(!mirrorWorld){try{mirrorCanvas=document.createElement('canvas');mirrorWorld=new SoftwareWorld(mirrorCanvas)}catch(e){mirrorWorld=null;return null}}
 if(mirrorRoute!==cfg.route){mirrorRoute=cfg.route;mirrorWorld.reset(cfg.route,cfg.paint,stops);lastCapture=-Infinity}
 if(now-lastCapture>=interval){try{mirrorWorld.frame(state,traffic,{...cfg,rearView:true,quality:'Düşük',mirrorWidth:180,mirrorHeight:220});lastCapture=now}catch(e){return null}}
 return mirrorCanvas;
}
function mirrorFill(c,img,x,y,w,h,r){if(!img)return;c.save();rounded(c,x,y,w,h,r);c.clip();c.translate(x+w,y);c.scale(-1,1);const scale=Math.max(w/img.width,h/img.height),dw=img.width*scale,dh=img.height*scale;c.drawImage(img,(w-dw)/2,(h-dh)/2,dw,dh);c.fillStyle='rgba(160,202,222,.09)';c.fillRect(0,0,w,h);c.restore()}
function hood(c,cfg){poly(c,[[315,397],[420,375],[800,375],[975,403]],gradient(c,0,375,0,402,[[0,cfg.paint],[1,'#1c525a']]));c.save();poly(c,[[541,379],[684,379],[714,397],[519,397]],'#c51820');circle(c,612,387,6.7,'#f9f5ef');circle(c,614.7,386.8,5.3,'#c51820');let a=[];for(let i=0;i<10;i++){let t=-Math.PI/2+i*Math.PI/5,rr=i%2?2:4.6;a.push([625+Math.cos(t)*rr,387+Math.sin(t)*rr])}poly(c,a,'#fff');c.restore()}
function hand(c,x,y,angle,driver,right){
 const skin=driver>=3?'#c7957b':'#b6825d',shade=driver>=3?'#755344':'#76533c',hi='#e4b090';c.save();c.translate(x,y);c.rotate(angle);
 let g=gradient(c,-20,-20,23,100,[[0,hi],[.29,skin],[.7,'#a7765b'],[1,shade]]);
 c.beginPath();c.moveTo(-15,142);c.bezierCurveTo(-19,106,-20,55,-16,25);c.bezierCurveTo(-29,7,-23,-11,-18,-23);c.bezierCurveTo(-14,-33,-3,-34,5,-31);c.bezierCurveTo(14,-29,19,-19,18,-8);c.bezierCurveTo(23,-1,28,8,22,20);c.bezierCurveTo(16,30,18,53,21,78);c.lineTo(29,142);c.closePath();c.fillStyle=g;c.fill();c.strokeStyle=shade;c.lineWidth=.75;c.stroke();
 for(let j=0;j<3;j++){line(c,-11+j*7,-20,-10+j*7,-5,'#896048',1.25);line(c,-12+j*7,-23,-8+j*7,-22,'#f1c1a1',.7)}
 if(!right){rect(c,-21,43,43,19,5,gradient(c,-21,43,22,62,[[0,'#6c777a'],[.24,'#ccd2d2'],[.6,'#899194'],[1,'#444b4c']]),'#36383a');rect(c,-11,38,22,28,5,'#172023','#b9c5ca',2);circle(c,0,52,7,'#141b1c','#9aa5a2',.7);line(c,0,52,3,46,'#daebdb',.8)}
 poly(c,[[-22,112],[29,112],[34,172],[-32,172]],gradient(c,-20,110,30,162,[[0,'#37424a'],[1,'#142029']]),'#253441');c.restore()
}
function gearTarget(g){return [g===0?0:g===1||g===2?-11:g===5?14:2,g===0?0:(g%2===0?8:-8)]}
function gear(c,state,cfg,now){let target=gearTarget(state.gear),dt=gearPose.last?Math.min(.1,Math.max(0,(now-gearPose.last)/1000)):1;gearPose.last=now;if(gearPose.gear===null){gearPose.x=target[0];gearPose.y=target[1]}gearPose.gear=state.gear;let f=1-Math.exp(-dt*16);gearPose.x+=(target[0]-gearPose.x)*f;gearPose.y+=(target[1]-gearPose.y)*f;
 let gx=745+gearPose.x,gy=611+gearPose.y;
 // Folded boot, shaft, knob and real H-pattern; drawn separately from the plate.
 for(let i=0;i<4;i++){let y=663+i*9,w=23+i*10;poly(c,[[gx-w,y+13],[gx-w*.58,y-6],[gx+w*.60,y-6],[gx+w,y+13]],gradient(c,gx-w,y,gx+w,y+14,[[0,'#101315'],[.36,'#4a4a48'],[.6,'#202425'],[1,'#121719']]),'#111416',1)}
 line(c,745,673,gx,gy+15,'#080b0e',15);line(c,745,671,gx,gy+13,'#929b98',9);line(c,747,668,gx+2,gy+13,'#c1c2ba',1.6);circle(c,gx,gy,22,spot(c,gx,gy,23,[[0,'#6c7270'],[.45,'#3d4241'],[.85,'#1a1f20'],[1,'#0c1012']]),'#9a9b94',1.7);circle(c,gx,gy-1,17,'#171d20','#53585a');for(let i=0;i<3;i++)line(c,gx-10+i*10,gy-9,gx-10+i*10,gy+7,'#b7bfba',.7);line(c,gx-10,gy,gx+10,gy,'#b7bfba',.8);txt(c,gx-10,gy-10,'1',6);txt(c,gx,gy-10,'3',6);txt(c,gx+10,gy-10,'5',6);txt(c,gx-10,gy+13,'2',6);txt(c,gx,gy+13,'4',6);txt(c,gx+10,gy+13,'R',6);
 const stress=cfg.driver===0&&state.stress>65;let rx=stress?gx+30:gx+8,ry=stress?gy-22:gy+6;hand(c,rx,ry,-.64,cfg.driver,true);for(let i=0;i<13;i++){let x=gx+27+Math.sin(i*.35+(stress?now*.008:0))*6,y=gy+23+i*5-(stress?15:0);circle(c,x,y,3.4,spot(c,x,y,4,[[0,'#b18b4c'],[.6,'#654329'],[1,'#30231d']]),'#9b7448',.5)}
}
function gps(c,state,world,stops){
 const x=1088,y=560,w=177,h=145;rect(c,x-3,y-3,w+6,h+6,19,'#15191a','#969a91',1.8);rect(c,x,y,w,h,15,'#102332','#060a0c',2);c.save();rounded(c,x+6,y+6,w-12,97,10);c.clip();c.fillStyle='#16354b';c.fillRect(x+6,y+6,w-12,97);
 const lane=state.x-(world?world.center(state.z):0),scale=.38,screenX=z=>x+w*.51+((world?world.center(z):0)-(world?world.center(state.z):0)-lane)*1.35,screenY=z=>y+81-(z-state.z)*scale;
 for(let i=-4;i<=6;i++){let xx=x+i*22+68;line(c,xx,y,xx-23,y+104,'#2c4a52',1.3)}for(let i=0;i<5;i++)line(c,x,y+12+i*20,x+w,y+2+i*20,'#31505b',1.3);
 c.beginPath();for(let dz=-50;dz<=230;dz+=5){let z=state.z+dz;dz===-50?c.moveTo(screenX(z),screenY(z)):c.lineTo(screenX(z),screenY(z))}c.strokeStyle='#7b7f79';c.lineWidth=9;c.lineJoin='round';c.stroke();c.strokeStyle='#ffbe37';c.lineWidth=4;c.stroke();for(const s of stops){if(s.z>=state.z-50&&s.z<=state.z+230)circle(c,screenX(s.z),screenY(s.z),3.4,'#f7f1cf','#0b1720',1)}
 let cx=x+w*.51,cy=y+81;c.save();c.translate(cx,cy);c.rotate(state.steer*.28);poly(c,[[0,-9],[6,7],[0,4],[-6,7]],'#49dcfa','#e8f9ff',1);c.restore();c.restore();
 txt(c,x+12,y+126,Math.round(state.speed),23,'#f4f5f3','left',750);txt(c,x+65,y+126,'km/sa',9,'#eaece8','left',550);line(c,x+120,y+112,x+120,y+132,'#485052',1);txt(c,x+146,y+129,state.gear||'N',24,'#ffc74a','center',800)
}
function glassPath(c){c.beginPath();c.moveTo(177,55);c.lineTo(1242,55);c.lineTo(1197,398);c.lineTo(284,398);c.closePath()}
function draw(c,now,state,traffic,cfg,world,routes,stops){
 if(!art.ready||cfg.cockpitStyle==='Klasik'||state.camera!==0)return false;
 // Original road/traffic renderer remains visible through the transparent glazing.
 hood(c,cfg);c.drawImage(art.plate,0,0,W,H);
 const rear=mirror(state,traffic,cfg,now,stops);mirrorFill(c,rear,35,320,94,194,16);mirrorFill(c,rear,610,82,191,48,9);
 // Seats and passenger silhouettes in interior mirror; rear scene is still live behind them.
 if(rear){c.save();rounded(c,610,82,191,48,9);c.clip();for(let i=0;i<4;i++){let xx=628+i*41;rect(c,xx,107,24,23,5,({Bordo:'#772d39',Lacivert:'#153764',Gri:'#686e77'})[cfg.seat]||'#293b41','#77928d',.8);if(state.passengers.length>i){circle(c,xx+12,106,5,i%2?'#a17f68':'#c99e80')}}c.restore()}
 if(cfg.charm&&cfg.charm!=='Yok'){
  let x=704+state.steer*15+Math.sin(now*.003)*state.speed*.036;
  line(c,704,130,x,163,'#3d321c',1.4);
  if(cfg.charm==='Nazar boncuğu')for(const [r,col] of [[10,'#1044ae'],[7,'white'],[5,'#52ccff'],[3,'#061523']])circle(c,x,166,r,col);
  if(cfg.charm==='Bayrak'){rect(c,x-17,160,34,21,1,'#c8172b');txt(c,x,176,'☪',17,'white')}
  if(cfg.charm==='İsimlik'){rect(c,x-54,160,108,22,4,'#091f28');txt(c,x,175,cfg.nickname.slice(0,14),11,'#ffce62')}
  if(cfg.charm==='Tesbih')for(let i=0;i<24;i++)circle(c,x+10*Math.sin(i*.262),180-18*Math.cos(i*.262),2.7,'#be782b')
 }
 // Analog instrument faces, tied to physics rather than baked into the image.
 meter(c,369,505,51,Math.abs(state.speed),160,20,'km/sa');let rpm=state.engine?clamp(.78+state.speed/(Math.max(1,state.gear)*11+13),.7,6):0;meter(c,513,505,49,rpm,6,1,'×1000 dev/dk',true);
 rect(c,424,478,31,43,3,'#080d0c','#41433b',1);txt(c,439,489,'VİTES',6.5,'#d4a042');txt(c,439,504,state.gear||'N',14,'#ffbb3a','center',800);txt(c,439,514,Math.floor(state.minutes/60)%24+':'+String(Math.floor(state.minutes)%60).padStart(2,'0'),6.8,'#f8b34e');
 if((state.hazard||state.signal)&&Math.floor(now/350)%2)txt(c,439,472,state.hazard?'◀ ▶':state.signal<0?'◀':'▶',12,'#64e281');if(state.lights)txt(c,439,532,'●',9,'#79cff5');
 rect(c,704,451,78,23,2,'#090d0b','#494a41',1);txt(c,743,461,'RADYO',7,'#ffb944');txt(c,743,470,'KAPALI',7,'#ddab45');
 if(state.hazard&&Math.floor(now/300)%2){poly(c,[[750,584],[743,596],[757,596]],'#ff492d','#ffa35d',.8)}
 // Steering wheel is isolated art with transparent spoke gaps and truly rotates with steering.
 c.save();c.translate(426,582);c.rotate(state.steer*1.0);c.scale(1,.94);c.drawImage(art.wheel,-194,-194,388,388);hand(c,-172,-13,-.38,cfg.driver,false);c.restore();
 gear(c,state,cfg,now);
 // Live display replaces static GPS art. Entire simulation remains independent of this rendering.
 if(cfg.showGps)gps(c,state,world,stops);
 c.save();glassPath(c);c.clip();if(cfg.weather==='Yağmur'){for(let i=0;i<105;i++){let xx=(i*83.41+now*.03)%1280,yy=(i*47.9+now*(.06+i%3*.035))%420;line(c,xx,yy,xx-3,yy+9,'#deeff64a',.9);if(i%7===0)circle(c,xx,yy,1.4,'#d4efff37')}}
 for(let i=0;i<2;i++){let x=460+i*367,y=402,a=state.wiper?-1.19+Math.sin(now*.008-i*.12)*.88:-.07-i*.03;let ex=x+Math.cos(a)*244,ey=y+Math.sin(a)*244;line(c,x,y,ex,ey,'#222828',3.8);line(c,ex-96*Math.cos(a),ey-96*Math.sin(a),ex+36*Math.cos(a),ey+36*Math.sin(a),'#0b1113',4.7)}
 if(state.flash>now||state.lights){c.fillStyle=state.flash>now?'#ffffb21c':'#ffffad08';c.fillRect(180,55,1062,347)}c.restore();
 c.save();rect(c,994,118,222,45,5,'#152126a8','#617d8040');txt(c,1105,136,cfg.nickname.toLocaleUpperCase('tr-TR'),15,'#dce7e8','center',850);txt(c,1105,152,routes[cfg.route].name.toLocaleUpperCase('tr-TR'),9,'#e6d8ad','center',700);c.restore();
 if(state.door)poly(c,[[1253,344],[1280,336],[1280,720],[1226,720]],'#0d1921a8');if(cfg.weather==='Gece'){c.fillStyle='#07152668';c.fillRect(0,0,W,H)}return true;
}
root.DolmusCockpit={draw,gearTarget,get ready(){return art.ready}};
})(globalThis);
