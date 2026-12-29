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
 function chase(c,state,cfg,route,now){
  const aspect=c.canvas.width/c.canvas.height,scale=Math.min(.55,aspect*.34);
  c.save();c.translate(640,623);c.scale(scale*1280/(720*aspect),scale);
  c.fillStyle='#07142166';c.beginPath();c.ellipse(0,-12,236,25,0,0,2*Math.PI);c.fill();
  c.rotate(state.steer*.032);c.translate(-212,-530);
  if(cfg.weather==='Gece')c.filter='brightness(.68)';
  draw(c,1,cfg,route,state,now);c.restore()
 }
 return {get ready(){return atlas.naturalWidth>0},preview,chase,select(i){view=i},get view(){return view},onload(fn){atlas.onload=fn}}
})();
