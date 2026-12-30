"use strict";
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), fmt=n=>Math.round(n).toLocaleString("tr-TR");
const routes=[
 {name:"Kurtköy – Sancaktepe",stops:["Viaport","Kurtköy","Sultanbeyli","Sancaktepe Saat Kulesi"],kind:"Otoban ve geniş caddeler",gap:540},
 {name:"Kartal – Kadıköy",stops:["Kartal","Maltepe","Bostancı","Kadıköy"],kind:"Marmara sahili",gap:500},
 {name:"Üsküdar – Beykoz",stops:["Üsküdar","Çengelköy","Kanlıca","Paşabahçe","Beykoz"],kind:"Boğaz kıyısı ve virajlar",gap:470},
 {name:"Sarıyer – Beyoğlu",stops:["Sarıyer","Emirgan","Ortaköy","Beşiktaş","Taksim"],kind:"Sahil ve şehir merkezi",gap:490},
 {name:"Sirkeci – Galata",stops:["Sirkeci","Eminönü","Galata Köprüsü","Karaköy","Galata"],kind:"Tarihi İstanbul",gap:400}
];
const drivers=[{name:"Dayı",age:45,icon:"👨🏻",info:"Pala bıyıklı, sert ve tecrübeli. Tesbih animasyonu.",say:"Hayırlı işler, arkaya ilerleyelim!"},{name:"Mert",age:27,icon:"🧔🏻",info:"Genç, modifiye tutkunu.",say:"Haydi kaptan, sefere çıkıyoruz!"},{name:"Serkan",age:36,icon:"👨🏽",info:"Sakin, deneyimli.",say:"Herkese iyi yolculuklar."},{name:"Ece",age:29,icon:"👩🏻",info:"Enerjik, güler yüzlü.",say:"Hoş geldiniz, nereye kadar?"},{name:"Zeynep",age:34,icon:"👩🏽",info:"Disiplinli ve kararlı.",say:"Ücretleri öne uzatalım lütfen."}];
const actions={clutch:["Debriyaj","ShiftLeft","D",50,83,true],career:["Kaptan defteri","KeyJ","★",40,42],recenter:["Kamerayı ortala","KeyO","◎",40,56],gas:["Gaz","KeyW","▲",84,83,true],brake:["Fren","KeyS","▼",94,83,true],left:["Sola dön","KeyA","⟵",13,76,true],right:["Sağa dön","KeyD","⟶",25,76,true],down:["Vites düşür","KeyQ","−",73,72],up:["Vites yükselt","KeyE","+",84,68],horn:["Havalı korna","KeyH","♬",94,57],flash:["Selektör","KeyF","☼",84,54],hazard:["Dörtlü","KeyB","△",73,55],door:["Yolcu kapısı","KeyK","▥",94,43],lights:["Far","KeyL","◉",84,41],leftSignal:["Sol sinyal","KeyZ","←",13,58],rightSignal:["Sağ sinyal","KeyC","→",25,58],wiper:["Silecek","KeyP","⌁",73,41],handbrake:["El freni","Space","P",62,85,true],ignition:["Kontak","KeyI","⏻",62,70],camera:["Kamera","KeyV","◫",62,55],map:["Harita","KeyM","⌖",11,42],pause:["Duraklat / menü","Escape","Ⅱ",23,42],boost:["5 → 3 turbo","KeyX","⚡",94,29],refuel:["Yakıt doldur","KeyR","⛽",62,41]};
const defaults={xp:0,reputation:75,permit:3,fleet:1,staff:0,fleetTime:0,manualClutch:false,cycle:false,faults:true,shake:true,adaptive:true,spring:"Standart",exhaust:"Standart",bumper:"Standart",led:false,charm:"Nazar boncuğu",seat:"Bordo",steering:"Yön tuşları",hiddenKeys:[],quality:"Ultra",cockpitStyle:"Detaylı",liveMirrors:true,showGps:true,weather:"Güneşli",unlimited:false,volume:55,speech:true,auto:false,sensitivity:55,touchSize:60,showTouch:"Otomatik",fps:60,route:2,driver:0,paint:"#18b5ca",nickname:"DAYI",plate:"34 DD 001",horn:"Çift tonlu havalı",rim:"Krom",tint:"Orta",bank:50000,keys:Object.fromEntries(Object.entries(actions).map(([a,v])=>[a,v[1]])),layout:Object.fromEntries(Object.entries(actions).map(([a,v])=>[a,[v[3],v[4]]]))};
let cfg;try{const saved=JSON.parse(localStorage.getItem("dolmus-driver-v1")||"{}");cfg={...defaults,...saved,keys:{...defaults.keys,...saved.keys},layout:{...defaults.layout,...saved.layout}}}catch{cfg=structuredClone(defaults)};function save(){try{localStorage.setItem("dolmus-driver-v1",JSON.stringify(cfg))}catch{}}
let state,traffic=[],stops=[],world,paused=true,editing=false,activePanel="menu",tab="game",capture=null,messageTimer=0,flashTimes=[],activeInputs=new Set(),lastFrame=performance.now(),audioCtx,engineOsc,engineGain,engineFilter,boostUntil=0,lastBoost=-999,lastCollision=0,loaded=false,gamepadPrev={},nextHud=0;
let canvas=$("world"),cock=$("cockpit"),ctx=cock.getContext("2d");
try{world=new DriveWorld(canvas);loaded=true}catch(e){console.info("Yazılımsal 3D görüntüleme kullanılıyor.");try{world=new SoftwareWorld(canvas);loaded=true}catch(e2){console.error(e2);$("fatal").hidden=false}}
function dayKey(){return new Date().toLocaleDateString("tr-TR",{timeZone:"Europe/Istanbul"})}
function daily(){
 if(cfg.daily?.date!==dayKey())cfg.daily={date:dayKey(),people:0,cash:0,meters:0,paid:{}};
 return cfg.daily
}
function recordTrip(){
 try{localStorage.setItem("dd-trip",JSON.stringify({route:cfg.route,state,traffic,stops}))}catch{}
}
function resumeTrip(){
 let data;try{data=JSON.parse(localStorage.getItem("dd-trip"))}catch{}
 if(!data?.state||!routes[data.route]||!data.traffic||!data.stops)return notify("Kayıt bulunamadı.");
 cfg.route=data.route;reset();state=data.state;traffic=data.traffic;stops=data.stops;state.flash=0;
 world?.reset(cfg.route,cfg.paint,stops);save();startDrive();updateHud()
}
function charge(amount){
 if(cfg.unlimited)return true;
 if(cfg.bank<amount){notify("Bakiye yetersiz.");return false}
 cfg.bank-=amount;return true
}
function fine(label,fee){
 cfg.reputation=Math.max(0,cfg.reputation-4);
 if(!cfg.unlimited)cfg.bank=Math.max(0,cfg.bank-fee);
 notify(label+" • "+fee+" TL ceza");save()
}
const jobs=[["people","Yolcu taşı",8,600],["cash","Bilet geliri (TL)",500,400],["meters","Mesafe (m)",2000,500]];
function career(){
 const d=daily(),s=state;
 return panelHead("Kaptan defteri")+'<div class="split"><div><h3>Seviye '+(1+Math.floor(cfg.xp/250))+' · '+cfg.xp+' TP</h3><p>İtibar '+cfg.reputation+'/100 · '+fmt(cfg.bank)+' TL</p><h3>Günlük görevler</h3>'+jobs.map(([k,name,n,bonus])=>'<p>'+name+' · '+Math.min(n,Math.floor(d[k]))+' / '+n+' · '+(d.paid[k]?'✓':bonus+' TL')+'</p><progress max="'+n+'" value="'+d[k]+'"></progress>').join("")+
 '</div><div><h3>Filo ve bakım</h3><p>'+cfg.fleet+' minibüs · '+cfg.staff+' şoför · '+cfg.staff*90+' TL / sürüş dakikası</p><div class="menuActions">'+
 [['buy','Minibüs al · 30.000 TL'],['hire','Şoför tut · 5.000 TL'],['repair','Tamir · '+(cfg.bank<500?'Yol yardımı': '500 TL')],['wash','Yıka · 80 TL'],['permit','Evrak yenile · 150 TL'],['saveTrip','Konumu kaydet']].map(([id,label])=>'<button data-service="'+id+'">'+label+'</button>').join('')+
 '</div><p class="small">Hararet '+Math.round(s.temp)+' °C · '+(s.flat?'Lastik patlak':'Lastikler sağlam')+' · Kir %'+Math.round(s.dirt)+' · Evrak '+cfg.permit+' kontrol</p></div></div><button data-open="menu">Ana menü</button>'
}
function service(id){
 if(id==='saveTrip'){recordTrip();closePanel();notify("Konum kaydedildi.");return}
 if(id==='buy'&&charge(30000))cfg.fleet++;
 if(id==='hire'){
  if(cfg.staff>=cfg.fleet-1){closePanel();notify("Önce boş bir minibüs satın al.");return}
  if(charge(5000))cfg.staff++
 }
 if(id==='permit'&&charge(150))cfg.permit=5;
 if(id==='wash'&&charge(80))state.dirt=0;
 if(id==='repair'){
  const aid=!cfg.unlimited&&cfg.bank<500;charge(aid?cfg.bank:500);
  Object.assign(state,{temp:78,health:aid?40:100,flat:false,engine:true,gear:1})
 }
 save();recordTrip();renderPanel()
}
function price(){return 43+((cfg.route*7+Math.floor(state.minutes/10))%9)}
function pump(){
 if(state.speed>.5)return notify("Yakıt için dur.");
 let at=stops.some(p=>Math.abs(p.z+85-state.z)<19)&&state.x-world.center(state.z)>3;
 let fee=Math.ceil((100-state.fuel)*.7*price())+(at?0:350);
 if(state.fuel>=99.99)return notify("Depo dolu.");
 if(!charge(fee)){
  if(state.fuel<1){state.fuel=5;notify("Yol yardımı • 3,5 litre motorin")}
  return
 }
 state.fuel=100;save();notify((at?"İstasyon":"Mobil yakıt")+" • "+(cfg.unlimited?0:fee)+" TL")
}
function marshal(z){return (state.time+Math.round(z/100)*3)%32}
function signal(z){let t=marshal(z);return t<16?"Yeşil":t<19?"Sarı":"Kırmızı"}
function weatherNow(){
 const h=state.minutes%1440;
 return cfg.cycle&&(h<360||h>=1140)?"Gece":cfg.weather==="Dinamik"?["Güneşli","Yağmur","Sis","Kar"][Math.floor(state.time/85)%4]:cfg.weather
}
function weatherOptions(){return {...cfg,weather:weatherNow()}}
function starter(){
 if(!audioCtx?.createOscillator)return;
 const o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime;
 o.type='sawtooth';o.frequency.setValueAtTime(32,t);o.frequency.exponentialRampToValueAtTime(115,t+.54);
 g.gain.value=cfg.volume*.001;g.gain.exponentialRampToValueAtTime(.0001,t+.7);
 o.connect(g).connect(audioCtx.destination);o.start();o.stop(t+.72)
}
function passenger(line){
 if(!cfg.speech||!window.speechSynthesis)return;
 const u=new SpeechSynthesisUtterance(line);u.lang='tr-TR';u.pitch=1.16;u.volume=cfg.volume/100;speechSynthesis.speak(u)
}
function rules(dt,oldZ,gas,brake){
 let s=state,dz=Math.max(0,s.z-oldZ);s.time+=dt;
 const wet=weatherNow();
 if(wet!==s.sky){s.sky=wet;styleSky()}
 s.dirt=Math.min(100,s.dirt+dz*(wet==="Yağmur"?.065:.018));
 s.temp=clamp(s.temp+dt*(s.engine?(gas&&s.speed>85?1.6:(84-s.temp)*.04):-1),30,125);
 if(cfg.faults&&s.temp>115&&s.engine){s.engine=false;notify("Hararet! Kaptan defterinden tamir et.")}
 if(cfg.faults&&!s.flat&&s.health<45){s.flat=true;notify("Lastik patladı • Kaptan defteri → Tamir")}
 if(s.flat)s.speed=Math.min(22,s.speed);
 const phase=s.z%210;
 s.bump=Math.sin(Math.PI*clamp((phase-88)/3,0,1))*.10-Math.sin(Math.PI*clamp((phase-154)/2,0,1))*.05;
 s.bounce+=(s.bump-s.bounce)*Math.min(1,dt*({Konfor:6,Standart:10,Spor:16})[cfg.spring]);
 for(const p of stops){
  const light=p.z+175,police=p.z+290;
  if(oldZ<light&&s.z>=light&&signal(light)==="Kırmızı")fine("Kırmızı ışık",450);
  if(oldZ<police&&s.z>=police){
   if(s.speed>70)fine("Hız sınırı 70",350);
   if(!cfg.permit)fine("Eksik evrak",200);else cfg.permit--;
   save()
  }
  if(!p.request&&p.z-s.z<80&&p.z>s.z&&p===stops[s.stop]&&s.passengers.some(x=>x.target<=s.stop)){passenger("Kaptan, müsait bir yerde inecek var.");p.request=true}
  if(!s.free&&!p.visited&&!p.rival&&p.waiting>1&&traffic.some(t=>t.rival&&Math.abs(t.z-p.z)<3&&t.lane>4)){p.rival=true;p.waiting--;if(Math.abs(s.z-p.z)<130)notify("Rakip dolmuş bir yolcu aldı.")}
 }
 for(const t of traffic){
  t.base??=t.cruise??t.speed;t.cruise=t.base;
  for(const p of stops){
   let z=p.z+175,gap=(z-t.z)*t.dir;
   if(gap>0&&gap<55&&(signal(z)==="Kırmızı"||signal(z)==="Sarı"&&gap>15))t.cruise=Math.min(t.cruise,Math.max(0,(gap-5)*1.8))
  }
 }
 s.check+=dt;cfg.fleetTime+=dt;
 if(cfg.fleetTime>=60){cfg.bank+=90*cfg.staff;cfg.fleetTime-=60;save()}
 cfg.daily.meters+=dz;
 if(s.check>=4){
  s.check=0;const d=daily();
  for(const [k,label,n,b] of jobs)if(!d.paid[k]&&d[k]>=n){d.paid[k]=true;cfg.bank+=b;cfg.xp+=50;notify(label+" tamamlandı • +"+b+" TL")}
  recordTrip();save()
 }
}
function orbitInput(){
 let drag=null;
 window.addEventListener('pointerdown',e=>{
  if(!paused&&!editing&&state.camera===1&&!e.target.closest('button,input,select,#hud,#topActions,#vehicleHud')){
   drag={id:e.pointerId,x:e.clientX,angle:state.orbit};e.target.setPointerCapture?.(e.pointerId)
  }
 });
 window.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)state.orbit=drag.angle+(e.clientX-drag.x)*Math.PI*2/innerWidth});
 for(const k of ['pointerup','pointercancel'])window.addEventListener(k,e=>{if(e.pointerId===drag?.id)drag=null});
 window.addEventListener('pagehide',()=>{if(!paused){save();recordTrip()}})
}

function stopData(){return routes[cfg.route].stops.map((name,i)=>({name,z:130+i*routes[cfg.route].gap,waiting:i===routes[cfg.route].stops.length-1?0:3+(i%3),visited:false}))}
function reset(){daily();stops=stopData();state={orbit:0,time:0,check:0,free:false,temp:78,dirt:0,bump:0,bounce:0,flat:false,x:world?world.center(0)+5.1:5.1,z:0,speed:0,gear:1,steer:0,earn:0,passengers:[],stop:0,fuel:100,health:100,mood:100,stress:0,engine:true,door:false,lights:false,hazard:false,signal:0,wiper:false,camera:0,minutes:379,flash:0,delivered:0,finished:false};traffic=[];if(world){world.quality=cfg.quality;world.reset(cfg.route,cfg.paint,stops);for(let i=0;i<32;i++){let dir=i%3===0?-1:1,z=35+i*18;traffic.push({z,lane:dir===1?(i%2===0?5.1:1.7):(i%2===0?-5.1:-1.7),target:0,dir,model:i%world.cars.length,speed:dir===1?27+i%5*7:43+i%4*5});if(i%9===7){traffic[i].rival=true;traffic[i].model=4;traffic[i].lane=5.1}traffic[i].target=traffic[i].lane;traffic[i].id=i;traffic[i].cruise=traffic[i].speed}state.x=world.center(0)+5.1}boostUntil=0;lastBoost=-999;flashTimes=[];updateHud();}
orbitInput();reset();
const styleSky=()=>{let weather=weatherNow(),night=weather==="Gece";$("game").style.background=night?"linear-gradient(#071b34 0%,#24405c 47%,#627083)":weather==="Yağmur"?"radial-gradient(ellipse at 35% 10%,#d1d8dc 0%,transparent 42%),linear-gradient(#5d6d7b,#abb9c0 52%,#73888b)":`radial-gradient(ellipse at 17% 10%,#fff9 0%,#fff6 9%,transparent 19%),radial-gradient(ellipse at 37% 16%,#f7fcffd9 0%,#f7fcff80 8%,transparent 20%),radial-gradient(ellipse at 80% 11%,#fff9 0%,transparent 17%),linear-gradient(#729fc8 0%,#9fc1dd 35%,#dbe4e5 60%)`;};styleSky();
function keyName(code){if(!code)return "Atanmadı";return code.replace(/^Key/,"").replace(/^Digit/,"").replace("ArrowUp","↑").replace("ArrowDown","↓").replace("ArrowLeft","←").replace("ArrowRight","→").replace("Space","Boşluk").replace("Escape","Esc").replace("Numpad","Num ")}
function notify(msg,say=false){$("message").textContent=msg;$("message").classList.add("show");clearTimeout(messageTimer);messageTimer=setTimeout(()=>$("message").classList.remove("show"),3200);if(say&&cfg.speech&&"speechSynthesis"in window){try{speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(msg);u.lang="tr-TR";u.rate=.96;u.pitch=cfg.driver>2?1.1:.83;u.volume=cfg.volume/100;let v=speechSynthesis.getVoices().find(v=>v.lang.startsWith("tr"));if(v)u.voice=v;speechSynthesis.speak(u)}catch{}}}
let diesel,airHorn,hornPending=false;
function startAudio(){
 try{
  if(!audioCtx){
   audioCtx=new(window.AudioContext||window.webkitAudioContext)();
   engineGain=audioCtx.createGain();engineGain.gain.value=0;
   engineFilter=audioCtx.createBiquadFilter();engineFilter.type="lowpass";
   engineFilter.connect(engineGain).connect(audioCtx.destination);
   DDSounds.forEach((src,i)=>{
    const a=Uint8Array.from(atob(src),v=>v.charCodeAt(0));
    audioCtx.decodeAudioData(a.buffer,buf=>{
     if(i){airHorn=buf;if(hornPending){hornPending=false;soundHorn()}return}
     const n=Math.floor(buf.sampleRate*.18);
     for(let k=0;k<buf.numberOfChannels;k++){
      const d=buf.getChannelData(k);
      for(let j=0;j<n;j++){let t=j/n;d[d.length-n+j]=d[d.length-n+j]*(1-t)+d[j]*t}
     }
     diesel=audioCtx.createBufferSource();diesel.buffer=buf;diesel.loop=true;
     diesel.loopStart=n/buf.sampleRate;diesel.loopEnd=buf.duration;
     diesel.connect(engineFilter);diesel.start(0,diesel.loopStart);updateAudio()
    },()=>notify("Ses dosyası yüklenemedi."))
   })
  }
  if(audioCtx.state==="suspended")audioCtx.resume()
 }catch{}
}
function soundHorn(){
 startAudio();if(!audioCtx)return;if(!airHorn){hornPending=true;return}
 const src=audioCtx.createBufferSource(),amp=audioCtx.createGain();
 src.buffer=airHorn;src.playbackRate.value=cfg.horn==="Standart"?1.32:cfg.horn==="Kamyon tipi"?.72:1;
 amp.gain.value=cfg.volume/100;src.connect(amp).connect(audioCtx.destination);src.start()
}
function updateAudio(){
 if(!diesel)return;
 const t=audioCtx.currentTime,load=state.throttle||0,gear=state.gear;
 const rpm=gear?Math.min(3800,810+state.speed*[0,93,51,34,25,19][gear]+load*120):810+load*2100;
 diesel.playbackRate.setTargetAtTime(rpm/1300,t,.115);
 engineGain.gain.setTargetAtTime(paused||!state.engine?0:cfg.volume*.01*(.29+.26*load+.12*(state.camera===1)),t,.07);
 engineFilter.frequency.setTargetAtTime((state.camera===1?3600:1250)+rpm*.32+load*1200,t,.08)
}
function nearStop(){
 const s=stops[state.stop],lane=state.x-(world?.center(state.z)||0);
 return !!s&&Math.abs(s.z-state.z)<=14&&lane>=8.15&&lane<=9.55
}
function handleDoor(){if(state.free){if(state.speed<=.5)state.door=!state.door;return}if(state.speed>.5){notify("Kapıyı açmadan önce durmalısın.");return}if(!state.door&&!nearStop()&&Math.abs((stops[state.stop]?.z??Infinity)-state.z)<24){notify("Yolcu için sağdaki sarı cebe gir.");return}state.door=!state.door;if(!state.door){notify("Kapı kapatıldı. Sefere devam!");return}if(!nearStop()){notify("Yolcu kapısı açıldı.");return}const s=stops[state.stop];let off=state.passengers.filter(p=>p.target<=state.stop);state.delivered+=off.length;state.passengers=state.passengers.filter(p=>p.target>state.stop);let count=Math.min(s.waiting,14-state.passengers.length),newEarn=0;for(let i=0;i<count;i++){let remaining=stops.length-1-state.stop,target=state.stop+1+(i%Math.max(1,remaining));let dist=target-state.stop;let fare=target===stops.length-1?60:dist>=Math.ceil((stops.length-1)/2)?52:46;state.passengers.push({target,fare});newEarn+=fare;}state.earn+=newEarn;state.tender=count*100;state.change=state.tender-newEarn;
 cfg.xp+=count*5+off.length*10;cfg.reputation=Math.min(100,cfg.reputation+1);
 daily().people+=off.length;cfg.daily.cash+=newEarn;cfg.bank+=newEarn;save();s.visited=true;s.alighted=off.length;s.waiting=0;state.stop++;state.stress=Math.max(0,state.stress-8);if(state.stop>=stops.length){state.finished=true;notify("Sefer tamamlandı! "+state.delivered+" yolcu ulaştı. Kazanç: "+fmt(state.earn)+" TL",true)}else{notify((off.length?off.length+" yolcu indi. ":"")+(count?count+" yolcu bindi, "+newEarn+" TL • Verilen "+state.tender+" TL • Üstü "+state.change+" TL":"Durak tamamlandı."),false);if(count)passenger(["Bir öğrenci uzatır mısınız?","İki kişi, kolay gelsin.","Kaptan, son durağa kadar."][state.stop%3])}recordTrip();updateHud()}
function action(a){if(a==="pause"){if(editing)return;paused?closePanel():openPanel("menu");return}if(a==="map"){activePanel==="map"&&paused?closePanel():openPanel("map");return}if(paused||editing)return;startAudio();if((a==="up"||a==="down")&&cfg.manualClutch&&!cfg.auto&&!activeInputs.has("clutch"))return notify("Önce debriyaja bas.");
 switch(a){case "career":openPanel("career");break;case "recenter":state.orbit=0;break;case "up":state.gear=Math.min(5,state.gear+1);break;case "down":state.gear=Math.max(0,state.gear-1);break;case "horn":soundHorn();break;case "flash":state.flash=performance.now()+210;flashTimes=flashTimes.filter(t=>performance.now()-t<8000);flashTimes.push(performance.now());if(flashTimes.length>=6){let front=traffic.filter(t=>t.dir===1&&t.z>state.z&&t.z-state.z<80&&Math.abs(world.center(t.z)+t.lane-state.x)<3.0).sort((a,b)=>a.z-b.z)[0];if(front){let next=front.lane>3.5?1.7:5.1;if(DolmusPhysics.safeLane(front,next,traffic,{lane:state.x-world.center(state.z),z:state.z,speed:state.speed})){front.target=next;notify("Öndeki araç yol vermeye çalışıyor.");flashTimes=[]}else notify("Öndeki şerit henüz uygun değil.")}else{notify("Yakında aynı şeritte araç yok.");flashTimes=[]}}break;case "hazard":state.hazard=!state.hazard;state.signal=0;break;case "leftSignal":state.signal=state.signal===-1?0:-1;state.hazard=false;break;case "rightSignal":state.signal=state.signal===1?0:1;state.hazard=false;break;case "lights":state.lights=!state.lights;break;case "wiper":state.wiper=!state.wiper;break;case "door":handleDoor();break;case "ignition":state.engine=!state.engine;if(state.engine)starter();notify(state.engine?"Motor çalışıyor.":"Kontak kapatıldı.");break;case "camera":state.camera=(state.camera+1)%3;notify(["Kokpit kamerası","Dış kamera","Ön cam kamerası"][state.camera]);break;case "boost":if(canBoost()){state.gear=3;boostUntil=performance.now()+4000;lastBoost=performance.now();notify("Turbo atağı! (Arcade oyun özelliği)")}else notify("Turbo için 5. vites, en az 115 km/sa ve bekleme süresinin bitmesi gerekiyor.");break;case "refuel":pump();break;}updateHud()}
function canBoost(){return state.gear===5&&state.speed>=115&&performance.now()-lastBoost>30000}
function startDrive(restart=false){if(restart){reset();startAudio();starter()}paused=false;editing=false;closePanel();startAudio();notify(drivers[cfg.driver].say,true)}
function closePanel(){paused=false;capture=null;activePanel="";$("overlay").classList.remove("open");activeInputs.clear();makeTouch()}
function openPanel(p){if(!paused)recordTrip();if(editing)return;paused=true;activeInputs.clear();activePanel=p;$("overlay").classList.add("open");renderPanel();}
function panelHead(name){return '<div class="panelhead"><h2>'+name+'</h2><button id="closePanel">Sürüşe dön ✕</button></div>'}
let htmlEsc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function options(arr,v){return arr.map(x=>'<option '+(String(x)===String(v)?'selected':'')+'>'+htmlEsc(x)+'</option>').join("")}
function checkRow(label,key){return '<div class="settingrow"><label for="'+key+'">'+label+'</label><input id="'+key+'" data-config="'+key+'" type="checkbox" '+(cfg[key]?'checked':'')+'></div>'}
function selectRow(label,key,arr){return '<div class="settingrow"><label for="'+key+'">'+label+'</label><select id="'+key+'" data-config="'+key+'">'+options(arr,cfg[key])+'</select></div>'}
function rangeRow(label,key,min,max){return '<div class="settingrow"><label for="'+key+'">'+label+' <span id="'+key+'Value">'+cfg[key]+'</span></label><input id="'+key+'" data-config="'+key+'" type="range" min="'+min+'" max="'+max+'" value="'+cfg[key]+'"></div>'}
function menu(){return '<div class="brand"><span>DD</span> DOLMUŞ DRIVER <span class="pill" style="width:auto;height:auto;letter-spacing:0">V1.6 • KAPTAN KARİYERİ</span></div><h1>İstanbul<br>senin direksiyonunda.</h1><p class="sub">Özgün 3D dolmuş simülatörü • '+drivers[cfg.driver].name+' Kaptan • '+(cfg.unlimited?'∞':fmt(cfg.bank))+' TL</p><div class="split"><div><h3>Güzergâh seç</h3><div class="menuRoutes">'+routes.map((r,i)=>'<button data-route="'+i+'" class="choice '+(cfg.route===i?'active':'')+'"><b>'+r.name+'</b><small>'+r.kind+'</small></button>').join("")+'</div></div><div class="menuActions"><button class="primary" id="play">Seferi başlat</button><button id="exteriorDrive">Dış kamerayla başlat</button><button id="free">Serbest sürüş</button><button id="restore">Son kaydı yükle</button><button data-open="career">Kaptan defteri ve filo</button><button id="resume">Sürüşe devam et</button><button data-open="garage">Garaj ve modifiye</button><button data-open="drivers">Kaptan seçimi</button><button data-open="settings">Ayarlar</button><button data-open="map">Güzergâh haritası</button><div class="fare"><div>İndi bindi<strong>46 ₺</strong></div><div>Yarı hat<strong>52 ₺</strong></div><div>Son durak<strong>60 ₺</strong></div></div><small class="small">Tarayıcı prototipi • Temsili, sıkıştırılmış İstanbul yolları.</small></div></div>'}
function settings(){let h=panelHead("Ayarlar")+'<div class="tabs">'+[["game","Oyun"],["graphics","Grafik"],["keys","Klavye"],["mobile","Dokunmatik"],["audio","Ses"]].map(([id,label])=>'<button data-tab="'+id+'" class="'+(tab===id?'active':'')+'">'+label+'</button>').join("")+'</div>';
 if(tab==="game")h+=checkRow("Sınırsız para modu","unlimited")+checkRow("Otomatik vites","auto")+checkRow("Manuel debriyaj ve yokuşta kayma","manualClutch")+checkRow("Mekanik arızalar","faults")+rangeRow("Direksiyon hassasiyeti","sensitivity",15,100)+'<p class="small">Sınırsız para açıkken yakıt ve garaj harcamaları ücretsizdir. Normal bakiye korunur.</p>';
 if(tab==="graphics")h+=selectRow("Grafik kalitesi","quality",["Düşük","Orta","Yüksek","Ultra"])+selectRow("Kokpit görünümü","cockpitStyle",["Detaylı","Klasik"])+checkRow("Canlı aynalar","liveMirrors")+checkRow("Kokpit navigasyonu","showGps")+selectRow("Hava durumu","weather",["Dinamik","Güneşli","Yağmur","Kar","Sis","Gece"])+checkRow("Gece ve gündüz döngüsü","cycle")+checkRow("Kamera titreşimi","shake")+checkRow("Otomatik performans","adaptive")+selectRow("FPS sınırı","fps",[30,60,120])+'<p class="small">Kalite, çözünürlük ölçeğini, görüş mesafesini ve çevre detayını değiştirir. Gerçek FPS donanıma bağlıdır. Görüntüleyici: '+(world instanceof SoftwareWorld?'Yazılımsal 3D':'WebGL')+'.</p>';
 if(tab==="keys")h+='<p class="sub">Bir tuşa tıkla, sonra istediğin klavye tuşuna bas. Çakışan atamalar yer değiştirir. Tüm işlevler düzenlenebilir.</p><div class="controlsGrid">'+Object.entries(actions).map(([a,v])=>'<div class="keyrow"><span>'+v[0]+'</span><button data-bind="'+a+'">'+keyName(cfg.keys[a])+'</button></div>').join("")+'</div><div class="footerActions"><button id="resetKeys">Varsayılan tuşları geri yükle</button></div><p class="small">Gamepad: sol analog direksiyon, tetikler gaz/fren, A korna, B kapı, X selektör, Y kamera. Direksiyon seti tarayıcı Gamepad API uyumluluğuna bağlıdır.</p>';
 if(tab==="mobile")h+=mobileSettings();
 if(tab==="audio")h+=rangeRow("Ses düzeyi","volume",0,100)+checkRow("Türkçe konuşmalar","speech")+selectRow("Korna tipi","horn",["Standart","Çift tonlu havalı","Kamyon tipi"])+'<button id="testHorn">Kornayı dene</button><p class="small">Türkçe ses kullanılabilirliği cihazın konuşma motoruna bağlıdır.</p>';return h+'<div class="footerActions"><button data-open="menu">Ana menü</button><button class="primary" id="applySettings">Kaydet ve sürüşe dön</button></div>'}
function vanPreview(){return '<canvas width="760" height="400" id="vanCanvas" aria-label="Minibüs görünümü"></canvas>'}
function paintPreview(){if(typeof DDVan!=="undefined")DDVan.preview(cfg,routes[cfg.route])}
if(typeof DDVan!=="undefined")DDVan.onload(paintPreview);
function garage(){let colors=["#18b5ca","#f4f4ee","#212930","#bd262e","#e0aa19","#3159a1","#36804d","#9da6ac"];return panelHead("Garaj ve modifiye")+'<div class="split"><div><div class="previewVan" id="vanPreview">'+vanPreview()+'</div><div class="vanViews">'+['Ön','Arka','Kapı tarafı','Sürücü tarafı'].map((v,i)=>'<button data-view="'+i+'" aria-pressed="'+(DDVan.view===i)+'">'+v+'</button>').join('')+'</div><p class="sub">Bakiye: <b>'+(cfg.unlimited?"∞":fmt(cfg.bank))+' TL</b></p><div class="swatches">'+colors.map(c=>'<button style="background:'+c+'" aria-label="Renk '+c+'" data-paint="'+c+'" class="swatch '+(c===cfg.paint?'active':'')+'"></button>').join("")+'</div><p class="small">Gövde rengi 500 TL • Sınırsız para modunda ücretsiz.</p></div><div><div class="settingrow"><label>Güneşlik yazısı</label><input id="nickname" data-config="nickname" maxlength="24" value="'+htmlEsc(cfg.nickname)+'"></div><div class="settingrow"><label>Plaka</label><input id="plate" data-config="plate" maxlength="12" value="'+htmlEsc(cfg.plate)+'"></div>'+selectRow("Jant görünümü","rim",["Krom","Siyah"])+selectRow("Cam filmi","tint",["Açık","Orta","Koyu"])+selectRow("Süspansiyon","spring",["Konfor","Standart","Spor"])+selectRow("Egzoz","exhaust",["Standart","Çift"])+selectRow("Tampon","bumper",["Standart","Krom"])+checkRow("LED şerit","led")+selectRow("Aksesuar","charm",["Yok","Nazar boncuğu","Bayrak","Tesbih","İsimlik"])+selectRow("Koltuk kılıfı","seat",["Bordo","Lacivert","Gri"])+selectRow("Korna","horn",["Standart","Çift tonlu havalı","Kamyon tipi"])+'<button id="testHorn">Havalı kornayı dene</button><p class="small">Renk ve yazılar sürüşte uygulanır. Dış kamerada sürükleyerek aracın etrafında dön.</p></div></div><div class="footerActions"><button data-open="menu">Ana menü</button><button id="saveGarage" class="primary">Kaydet ve dön</button></div>'}
function driverPanel(){return panelHead("Kaptan seçimi")+'<div class="selectDriver">'+drivers.map((d,i)=>'<button class="choice '+(cfg.driver===i?'active':'')+'" data-driver="'+i+'"><div class="avatar">'+d.icon+'</div><b>'+d.name+'</b><p class="small">'+d.age+' yaşında</p><p class="small">'+d.info+'</p></button>').join("")+'</div><div class="footerActions"><button data-open="menu">Ana menü</button><button class="primary" id="resume">Kaptanı seç</button></div>'}
function mapPanel(){const route=routes[cfg.route];let n=route.stops.length,pts=route.stops.map((s,i)=>[60+i*(660/(n-1)),160+Math.sin(i*1.6+cfg.route)*65]);let line=pts.map((p,i)=>(i?"L":"M")+p[0]+" "+p[1]).join(" ");let idx=clamp(state.stop,0,n-1),prev=Math.max(0,idx-1),frac=idx===0?0:clamp((state.z-stops[prev].z)/(stops[idx].z-stops[prev].z||1),0,1),px=pts[prev][0]+(pts[idx][0]-pts[prev][0])*frac,py=pts[prev][1]+(pts[idx][1]-pts[prev][1])*frac;let roads=Array.from({length:19},(_,i)=>'<path d="M'+(i*46-40)+' 0 q'+(20+i%4*13)+' 110 '+(-30+i%4*20)+' 380" stroke="#204254" stroke-width="'+(i%4===0?4:1.5)+'" fill="none"/>').join("")+Array.from({length:9},(_,i)=>'<path d="M0 '+i*44+' Q390 '+(i*44+60)+' 800 '+(i*44-15)+'" stroke="#204254" fill="none"/>').join("");
 return panelHead("Güzergâh • "+route.name)+'<div class="tabs">'+routes.map((r,i)=>'<button data-map-route="'+i+'" class="'+(cfg.route===i?'active':'')+'">'+r.name+'</button>').join("")+'</div><div class="routeMap"><svg viewBox="0 0 800 330"><rect width="800" height="330" fill="#0c2031"/><path d="M0 280 Q250 230 440 290 T800 240V330H0" fill="#143e58"/>'+roads+'<path d="'+line+'" stroke="#111b21" stroke-width="15" fill="none" stroke-linejoin="round"/><path d="'+line+'" stroke="#ffd051" stroke-width="7" stroke-linejoin="round" fill="none"/>'+pts.map((p,i)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(i===0||i===n-1?11:7)+'" fill="'+(i===0?"#36e0cd":i===n-1?"#ffb654":"#f5f7ef")+'" stroke="#12222c" stroke-width="3"/><text x="'+p[0]+'" y="'+(p[1]-20)+'" fill="#edf7ff" text-anchor="'+(i===0?"start":i===n-1?"end":"middle")+'" font-size="14" font-weight="600">'+htmlEsc(route.stops[i])+'</text>').join("")+'<circle cx="'+px+'" cy="'+py+'" r="7" fill="#39b9ff" stroke="#fff" stroke-width="2"/></svg></div><div class="grid" style="margin-top:12px">'+stops.map((s,i)=>'<div class="card"><b>'+s.name+'</b><p>'+(s.visited?"✓ Tamamlandı":i===state.stop?Math.max(0,Math.round(s.z-state.z))+" m • sıradaki durak":s.waiting+" yolcu bekliyor")+'</p></div>').join("")+'</div><p class="small">Şematik oyun haritası; gerçek navigasyon haritası değildir.</p>'}
function renderPanel(){const p=$("panel");p.innerHTML=activePanel==="career"?career():activePanel==="settings"?settings():activePanel==="garage"?garage():activePanel==="drivers"?driverPanel():activePanel==="map"?mapPanel():menu();if(activePanel==="garage"){paintPreview();p.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>{DDVan.select(+b.dataset.view);renderPanel()})}p.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>openPanel(b.dataset.open));p.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;renderPanel()});p.querySelectorAll("[data-route],[data-map-route]").forEach(b=>b.onclick=()=>{let newRoute=Number(b.dataset.route??b.dataset.mapRoute);if(newRoute!==cfg.route){cfg.route=newRoute;save();reset()}renderPanel()});p.querySelectorAll("[data-driver]").forEach(b=>b.onclick=()=>{cfg.driver=Number(b.dataset.driver);save();renderPanel()});p.querySelectorAll("[data-paint]").forEach(b=>b.onclick=()=>{if(b.dataset.paint!==cfg.paint&&(cfg.unlimited||cfg.bank>=500)){cfg.paint=b.dataset.paint;if(!cfg.unlimited)cfg.bank-=500;save();if(world?.gl){world.gl.deleteBuffer(world.van.b);world.van=world.carMesh("minibus",cfg.paint)}renderPanel()}else if(cfg.bank<500)notify("Yetersiz bakiye.")});p.querySelectorAll("[data-bind]").forEach(b=>b.onclick=()=>{capture=b.dataset.bind;b.textContent="Bir tuşa bas…";b.classList.add("primary")});
 p.querySelectorAll("[data-visible]").forEach(el=>el.onchange=()=>{let a=el.dataset.visible;cfg.hiddenKeys=cfg.hiddenKeys.filter(k=>k!==a);if(!el.checked)cfg.hiddenKeys.push(a);save();makeTouch()});
 p.querySelectorAll("[data-config]").forEach(el=>{let update=()=>{let key=el.dataset.config;cfg[key]=el.type==="checkbox"?el.checked:el.type==="range"||key==="fps"?Number(el.value):el.value;save();if(key==="steering"){renderPanel();makeTouch();return}if(key==="quality"&&world?.gl){world.quality=cfg.quality;for(let v of world.chunks.values())world.gl.deleteBuffer(v.b);world.chunks.clear()}if(key==="weather"||key==="cycle")styleSky();if($(key+"Value"))$(key+"Value").textContent=cfg[key];if($("vanPreview"))paintPreview();makeTouch();updateHud()};el.addEventListener(el.type==="range"||el.type==="text"?"input":"change",update)});
 p.querySelectorAll("[data-service]").forEach(b=>b.onclick=()=>service(b.dataset.service));const on=(id,f)=>{if($(id))$(id).onclick=f};on("restore",resumeTrip);on("free",()=>{startDrive(true);state.free=true;stops.forEach(p=>p.waiting=0);updateHud()});on("hideAll",()=>{cfg.showTouch="Kapalı";save();renderPanel();makeTouch()});on("showAll",()=>{cfg.hiddenKeys=[];cfg.showTouch="Her zaman";save();renderPanel();makeTouch()});on("closePanel",closePanel);on("exteriorDrive",()=>{startDrive(true);state.camera=1});on("play",()=>startDrive(true));on("resume",()=>startDrive());on("applySettings",()=>{save();closePanel()});on("saveGarage",()=>{save();closePanel()});on("testHorn",soundHorn);on("resetKeys",()=>{cfg.keys={...defaults.keys};save();renderPanel()});on("resetLayout",()=>{cfg.layout=Object.fromEntries(Object.entries(defaults.layout).map(([k,p])=>[k,[...p]]));save();makeTouch();renderPanel()});on("layoutEdit",()=>{editing=true;paused=true;$("overlay").classList.remove("open");$("editOverlay").hidden=false;makeTouch()})}
let wheelAxis=0;
function touchEnabled(){return editing||cfg.showTouch==="Her zaman"||(cfg.showTouch==="Otomatik"&&(matchMedia("(pointer:coarse)").matches||navigator.maxTouchPoints>0||navigator.userAgent.includes("DolmusDriverAndroid")))}
function controls(){
 const list={...actions};
 if(cfg.steering==="Direksiyon"){delete list.left;delete list.right;list.wheel=["Direksiyon","","",19,76]}
 return list
}
$("clock").parentElement?.addEventListener("click",()=>{if(!editing&&!paused)openPanel("settings")});
function mobileSettings(){
 return '<p class="small">Tüm tuşları gizlemek için Kapalı seç. Ayarlara dönmek için sağ üstteki saate dokun.</p>'+selectRow("Ekran butonları","showTouch",["Otomatik","Her zaman","Kapalı"])+selectRow("Yön kontrolü","steering",["Yön tuşları","Direksiyon"])+rangeRow("Buton boyutu","touchSize",38,95)+
 '<div class="footerActions"><button class="primary" id="layoutEdit">Buton konumlarını düzenle</button><button id="resetLayout">Varsayılan konumlar</button></div><h3>Ekranda göster</h3><button id="hideAll">Tümünü gizle</button> <button id="showAll">Tümünü göster</button><div class="touchGrid">'+Object.entries(controls()).map(([a,v])=>'<label><input type="checkbox" data-visible="'+a+'" '+(cfg.hiddenKeys.includes(a)?'':'checked')+'>'+v[0]+'</label>').join('')+'</div>'
}
function makeTouch(){
 const t=$("touch");wheelAxis=0;t.innerHTML="";const show=touchEnabled();$("game").classList.toggle("clean",cfg.showTouch==="Kapalı"&&!editing);
 $("game").classList.toggle("touching",show);$("game").classList.toggle("editing",editing);
 if(!show)return;
 for(const [a,v] of Object.entries(controls())){
  if(cfg.hiddenKeys.includes(a))continue;
  const b=document.createElement("button"),wheel=a==="wheel";
  b.className="touchbtn"+(wheel?" wheel":"");b.dataset.action=a;b.setAttribute("aria-label",v[0]);
  b.innerHTML=wheel?'<img draggable="false" alt="" src="assets/steering-dd.webp">':"<b>"+v[2]+"</b><small>"+v[0]+"</small>";
  const sz=wheel?Math.min(cfg.touchSize*2.7,innerHeight*.36,innerWidth*.34):Math.min(cfg.touchSize,Math.max(32,innerHeight*.138),innerWidth*.095);
  b.style.width=b.style.height=sz+"px";
  function position(x,y){const dx=50*sz/innerWidth,dy=50*sz/innerHeight;
   let pos=[clamp(x,dx,100-dx),clamp(y,dy,100-dy)];b.style.left=pos[0]+"%";b.style.top=pos[1]+"%";return pos}
  position(...(cfg.layout[a]||[v[3],v[4]]));t.appendChild(b);
  let pointer=null,angle=0,total=0;
  function polar(e){const r=b.getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)}
  b.onpointerdown=e=>{
   if(pointer!==null)return;e.preventDefault();pointer=e.pointerId;b.setPointerCapture(pointer);
   if(editing){b.classList.add("dragging");return}
   b.classList.add("pressed");if(wheel){angle=polar(e);total=0}else if(v[5])activeInputs.add(a);else action(a);startAudio()
  };
  b.onpointermove=e=>{
   if(e.pointerId!==pointer)return;
   if(editing){cfg.layout[a]=position(100*e.clientX/innerWidth,100*e.clientY/innerHeight);return}
   if(!wheel)return;
   const next=polar(e),delta=next-angle;angle=next;
   total=clamp(total+Math.atan2(Math.sin(delta),Math.cos(delta)),-2.35,2.35);
   wheelAxis=total/2.35;b.firstElementChild.style.transform='rotate('+total+'rad)'
  };
  const release=e=>{if(pointer===null||(e&&e.pointerId!==pointer))return;pointer=null;
   b.classList.remove("pressed","dragging");activeInputs.delete(a);
   if(wheel){wheelAxis=0;b.firstElementChild.style.transform='rotate(0rad)'}
   if(editing)save()
  };b.onpointerup=release;b.onpointercancel=release;b.onlostpointercapture=release
 }
}
window.addEventListener("resize",()=>{activeInputs.clear();makeTouch()});
window.addEventListener("blur",()=>{wheelAxis=0;makeTouch()});
$("finishEdit").onclick=()=>{editing=false;$("editOverlay").hidden=true;save();openPanel("settings");makeTouch()};$("boost").onclick=()=>action("boost");document.querySelectorAll("[data-panel]").forEach(b=>b.onclick=()=>openPanel(b.dataset.panel));window.addEventListener("keydown",e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(capture){e.preventDefault();if(e.code==="Tab")return;let old=cfg.keys[capture],collide=Object.keys(cfg.keys).find(k=>k!==capture&&cfg.keys[k]===e.code);if(collide)cfg.keys[collide]=old;cfg.keys[capture]=e.code;capture=null;save();renderPanel();return}if(["INPUT","SELECT","TEXTAREA"].includes(document.activeElement?.tagName))return;let a=Object.keys(cfg.keys).find(k=>cfg.keys[k]===e.code);if(!a&&cfg.keys.gas==="KeyW"&&e.code==="ArrowUp")a="gas";if(!a&&cfg.keys.brake==="KeyS"&&e.code==="ArrowDown")a="brake";if(!a&&cfg.keys.left==="KeyA"&&e.code==="ArrowLeft")a="left";if(!a&&cfg.keys.right==="KeyD"&&e.code==="ArrowRight")a="right";if(a){e.preventDefault();if(actions[a][5]){if(!paused)activeInputs.add(a)}else if(!e.repeat)action(a)}});window.addEventListener("keyup",e=>{for(let a in cfg.keys)if(cfg.keys[a]===e.code)activeInputs.delete(a);if(e.code==="ArrowUp")activeInputs.delete("gas");if(e.code==="ArrowDown")activeInputs.delete("brake");if(e.code==="ArrowLeft")activeInputs.delete("left");if(e.code==="ArrowRight")activeInputs.delete("right")});window.addEventListener("blur",()=>activeInputs.clear());
function inputPad(){let p=navigator.getGamepads?.()?.find(p=>p?.connected);if(!p)return {gas:0,brake:0,steer:0};let value=i=>p.buttons[i]?.value||0,axis=p.axes[0]||0;for(let [i,a] of [[0,"horn"],[1,"door"],[2,"flash"],[3,"camera"],[4,"down"],[5,"up"],[8,"map"],[9,"pause"]]){if(value(i)>.5&&!gamepadPrev[i])action(a);gamepadPrev[i]=value(i)>.5}return {gas:value(7),brake:value(6),steer:Math.abs(axis)>.12?axis:0}}
function update(dt){let pad=inputPad();if(paused||editing)return;let gas=Math.max(activeInputs.has("gas")?1:0,pad.gas),brake=Math.max(activeInputs.has("brake")?1:0,pad.brake,activeInputs.has("handbrake")?1:0),steer=(activeInputs.has("right")?1:0)-(activeInputs.has("left")?1:0)+pad.steer+wheelAxis;const clutch=cfg.manualClutch&&!cfg.auto&&activeInputs.has("clutch");
 if(clutch)gas=0;
 if(cfg.manualClutch&&!cfg.auto&&!clutch&&state.engine&&state.gear>1&&state.speed<3&&gas){state.engine=false;notify("Motor stop etti • Debriyaj, 1. vites ve kontak")}
 if(gas&&!brake&&state.door&&state.speed<.5){state.door=false;notify("Kapı kapandı.")}
 if(gas&&state.gear===0&&!cfg.manualClutch&&state.speed<.5)state.gear=1;
 state.throttle=gas;state.braking=brake>.05;state.steer+=(clamp(steer,-1,1)-state.steer)*Math.min(1,dt*7);let limits=[0,30,55,82,110,140];if(cfg.auto&&state.engine){state.gear=state.speed<23?1:state.speed<45?2:state.speed<70?3:state.speed<98?4:5}let turbo=performance.now()<boostUntil;let cap=turbo?158:limits[state.gear];let accel=state.engine&&state.fuel>0&&!state.door&&state.gear>0?gas*(turbo?24:11-(state.gear-1)*.9):0;if(state.speed>cap&&!turbo)accel=0;
 const oldZ=state.z,oldLane=state.x-(world?world.center(oldZ):0),oldSpeed=state.speed;
 const drag=!gas&&state.gear&&state.engine&&!clutch?1.7+5/state.gear:1.7;
 let nextSpeed=clamp(oldSpeed+(accel-brake*38-drag-oldSpeed*.012)*dt,0,Math.max(cap,oldSpeed));
 if(turbo&&!brake&&state.engine&&!state.door)nextSpeed=Math.min(158,nextSpeed+12*dt);
 if(state.health<=0||state.door)nextSpeed=0;
 const grade=Math.sin(oldZ*.015);
 const rollback=cfg.manualClutch&&!cfg.auto&&grade>.2&&!brake&&!state.door&&!gas&&(clutch||!state.gear||!state.engine)&&!nextSpeed;
 const ds=rollback?-Math.min(oldZ,dt*grade*.95):nextSpeed/3.6*dt,nextLane=clamp(oldLane+state.steer*ds*(.2+cfg.sensitivity*.006),-9.5,6.18+bayWidth(stops,oldZ+ds));
 const moved=DolmusPhysics.step(traffic,{lane:oldLane,z:oldZ,speed:oldSpeed},{lane:nextLane,z:oldZ+ds},dt);
 state.z=moved.z;state.x=(world?world.center(state.z):0)+moved.lane;state.speed=moved.speed;globalThis.DDVan?.motion(state,world,dt,oldSpeed);
 if(moved.lane< -7||moved.lane>7+bayWidth(stops,state.z)){state.speed=Math.max(0,state.speed-dt*3);state.stress=clamp(state.stress+dt*3,0,100)}
 const impactDamage=DolmusPhysics.damage(moved.contacts);
 if(impactDamage>0){state.health=Math.max(0,state.health-impactDamage);state.mood=Math.max(0,state.mood-Math.max(1,Math.round(impactDamage*.6)));state.stress=clamp(state.stress+impactDamage*1.5,0,100);boostUntil=0;if(performance.now()-lastCollision>450){lastCollision=performance.now();notify("Çarpışma! Kaporta hasarı: "+impactDamage+" puan.")}}
 state.fuel=Math.max(0,state.fuel-gas*dt*.055);state.minutes+=dt*(cfg.cycle?3:.20);state.stress=clamp(state.stress-dt*.24+((state.speed>95)?dt*.8:0),0,100);if(state.speed>110)state.mood=Math.max(0,state.mood-dt*.15);
 rules(dt,oldZ,gas,brake);if(state.free)return;const s=stops[state.stop];if(s&&state.z>s.z+34){s.visited=false;state.stop++;state.mood=Math.max(0,state.mood-10);state.stress=Math.min(100,state.stress+12);notify(s.name+" durağı kaçırıldı.");if(state.stop>=stops.length){state.finished=true;notify("Güzergâh sonu. Menüden yeni sefere başlayabilirsin.")}}if(state.z>stops[stops.length-1].z+330){state.speed=0;paused=true;openPanel("menu")}if(state.health<=0){state.speed=0;state.engine=false}
}
function updateHud(){if(!state)return;let s=state.free?null:stops[state.stop];$("earn").textContent=fmt(state.earn)+" ₺";$("people").textContent=state.passengers.length+" / 14 yolcu";$("stopName").textContent=state.free?"Serbest sürüş":s?s.name:"Sefer sonu";$("distance").textContent=s?Math.max(0,Math.round(s.z-state.z))+" m":"✓";$("waiting").textContent=s?state.passengers.filter(p=>p.target===state.stop).length+" inecek, "+s.waiting+" bekliyor":state.delivered+" yolcu ulaştı";$("progress").style.width=clamp(state.z/(stops.at(-1)?.z||1)*100,0,100)+"%";$("routeLabel").textContent=routes[cfg.route].name.toLocaleUpperCase("tr-TR");let h=Math.floor(state.minutes/60)%24,m=Math.floor(state.minutes)%60;$("clock").textContent=String(h).padStart(2,"0")+":"+String(m).padStart(2,"0");$("speed").textContent=Math.round(state.speed);$("gear").textContent=state.gear||"N";$("fuelBar").style.width=state.fuel+"%";$("moodBar").style.width=state.mood+"%";$("healthBar").style.width=state.health+"%";$("driverStatus").textContent=drivers[cfg.driver].name.toLocaleUpperCase("tr-TR")+" · "+(state.door?"Kapı açık":!state.engine?"Kontak kapalı":cfg.driver===0&&state.stress>65?"Tesbih çekiyor":state.stress>45?"Stres %"+Math.round(state.stress):"Hazır");if(state.temp>100)$("driverStatus").textContent="Hararet "+Math.round(state.temp)+" °C";if(state.health<=0||state.flat)$("driverStatus").textContent="Tamir • "+keyName(cfg.keys.career);
 if(activeInputs.has("handbrake"))$("driverStatus").textContent="El freni";
 if(stops.some(p=>Math.abs(p.z+85-state.z)<19))$("waiting").textContent="Motorin "+price()+" TL/L • Sağda dur • "+keyName(cfg.keys.refuel);
 const prompt=$("stopPrompt");prompt.hidden=!s||Math.abs(s.z-state.z)>62||paused;
 if(!prompt.hidden)prompt.textContent=nearStop()?(state.speed>.5?"Cepte dur ve kapıyı aç":"Kapıyı aç • "+keyName(cfg.keys.door)):(state.z>s.z+14?"Durak geride kaldı":"Sağdaki sarı cebe gir ↗");$("boost").hidden=!canBoost()||paused||touchEnabled()||cfg.showTouch==="Kapalı";const tb=$("touch").querySelector("[data-action=boost]");if(tb&&!editing)tb.classList.toggle("hidden",!canBoost());$("topActions").querySelector("kbd").textContent=keyName(cfg.keys.map);$("hint").textContent=[["gas","Gaz"],["brake","Fren"],["left","Sol"],["right","Sağ"],["down","Vites −"],["up","Vites +"],["door","Kapı"]].map(([a,b])=>keyName(cfg.keys[a])+" "+b).join(" · ")}
/* Original cockpit artwork drawn at runtime: independent of reference game's assets. */
function path(points,fill,stroke,width=1){ctx.beginPath();for(let i=0;i<points.length;i++){let p=points[i];if(i===0)ctx.moveTo(p[0],p[1]);else if(p.length===6)ctx.bezierCurveTo(...p);else ctx.lineTo(p[0],p[1])}ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function grad(x,y,x2,y2,stops){let g=ctx.createLinearGradient(x,y,x2,y2);stops.forEach(([a,b])=>g.addColorStop(a,b));return g}
function radial(x,y,r,stops){let g=ctx.createRadialGradient(x,y,r*.12,x,y,r);stops.forEach(([a,b])=>g.addColorStop(a,b));return g}
function rr(x,y,w,h,r,fill,stroke,l=1){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=l;ctx.stroke()}}
function text(x,y,s,size=12,col="#e1e7e2",align="left",weight="600"){ctx.font=weight+" "+size+"px system-ui";ctx.fillStyle=col;ctx.textAlign=align;ctx.fillText(s,x,y)}
function circle(x,y,r,f,stroke,l=1){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(f){ctx.fillStyle=f;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=l;ctx.stroke()}}
function line(x,y,X,Y,c,w=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.lineWidth=w;ctx.strokeStyle=c;ctx.lineCap="round";ctx.stroke()}
function gauge(x,y,r,value,max,label){circle(x,y,r+6,"#141719","#555c5b",2);circle(x,y,r,radial(x,y,r,[[0,"#303639"],[1,"#090e12"]]),"#7d8381",1);let start=Math.PI*.76,span=Math.PI*1.48;for(let i=0;i<=40;i++){let ang=start+span*i/40,outer=r-4,inner=outer-(i%5===0?9:4);line(x+Math.cos(ang)*inner,y+Math.sin(ang)*inner,x+Math.cos(ang)*outer,y+Math.sin(ang)*outer,i>34&&max===6?"#ec6454":"#e3e8e5",i%5===0?1.6:.65);if(i%10===0){let t=i/40*max;text(x+Math.cos(ang)*(r-18),y+Math.sin(ang)*(r-18)+3,String(Math.round(t)),9,"#e3e5e0","center","500")}}
 let a=start+span*clamp(value/max,0,1);line(x,y,x+Math.cos(a)*(r-9),y+Math.sin(a)*(r-9),"#ff8a42",2.6);circle(x,y,4,"#8a8e8d");text(x,y+19,label,8,"#d1d5d2","center","500")}
function vent(x,y,w,h){rr(x,y,w,h,6,grad(x,y,x+w,y,[[0,"#363e40"],[.15,"#101719"],[.8,"#20292b"],[1,"#6a7373"]]),"#181d1e",2);for(let p=y+9;p<y+h-5;p+=5){rr(x+5,p,w-10,3,1,"#485050","#181b1b");}line(x+w/2,y+8,x+w/2,y+h-7,"#1e2426",4)}
function hands(){let skin=cfg.driver>=3?"#d4a082":"#b5815e";let fg=grad(0,-118,0,-70,[[0,"#ead2b4"],[.35,skin],[1,"#77503e"]]);ctx.save();ctx.translate(-107,-12);ctx.rotate(-.55);path([[-17,100],[-21,19],[-16,-15],[-9,-31],[7,-34],[14,-26],[15,-3],[23,12],[16,35],[25,101]],fg,"#70503d",1);for(let i=0;i<3;i++){line(-13+i*7,-18,-12+i*7,-4,"#896551",1)}rr(-21,40,43,20,4,"#aeb6b8","#3b4141",1.5);rr(-10,35,22,27,5,"#202928","#d4d7d4",3);circle(1,49,8,"#142020","#b5b9b7",.8);line(1,49,4,43,"#d2f3df",1);path([[-23,85],[27,85],[32,150],[-30,150]],"#333f45","#273136");ctx.restore()}
function atmosphere(now,cfg){
 const weather=cfg.weather;
 if(weather==="Sis"){const fog=grad(0,120,0,620,[[0,"#dee6eeda"],[.35,"#d9e1e8dd"],[1,"#dde8ee11"]]);ctx.fillStyle=fog;ctx.fillRect(0,0,1280,720)}
 if(weather==="Kar")for(let i=0;i<180;i++)circle((i*131+now*.023)%1280,(i*53+now*.071)%720,1+i%3,"#ffffffce");
 if(weather==="Yağmur"&&!state.camera)for(let i=0;i<95;i++){
  let x=205+i*83%980,y=56+(i*67+now*.007)%315;
  if(!state.wiper||x<295||y<100)circle(x,y,1+i%3,"#b7defc80","#ffffffaa",.6)
 }
 if(!state.camera&&cfg.shake)ctx.translate(0,state.bounce*58+state.speed*.009*Math.sin(now*.05));
}
function drawCockpit(now,cfg){let w=cock.clientWidth,h=cock.clientHeight,dpr=Math.min(devicePixelRatio||1,2);if(cock.width!==Math.round(w*dpr)||cock.height!==Math.round(h*dpr)){cock.width=Math.round(w*dpr);cock.height=Math.round(h*dpr)}ctx.setTransform(cock.width/1280,0,0,cock.height/720,0,0);ctx.clearRect(0,0,1280,720);
 if(world&&globalThis.DDStreet)DDStreet.draw(ctx,state,world,stops,cfg,now);
 atmosphere(now,cfg);if(typeof DolmusCockpit!=="undefined"&&DolmusCockpit.draw(ctx,now,state,traffic,cfg,world,routes,stops))return;
 if(cfg.weather==="Yağmur"){ctx.save();ctx.strokeStyle="#deeff755";ctx.lineWidth=1;for(let i=0;i<90;i++){let x=(i*109.7+now*.025)%1280,y=(i*81.7+now*(.11+i%3*.035))%450;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y+11);ctx.stroke()}ctx.restore()}
 if(state.camera!==0){if(state.camera===1){if(globalThis.DDVan?.ready)DDVan.chase(ctx,state,cfg,routes[cfg.route],now,world);text(640,650,routes[cfg.route].name.toLocaleUpperCase("tr-TR"),15,"#ecf5f3","center","800")}return}
 // Roof liner, left cabin frame and large asymmetric windshield.
 const roof=grad(0,0,30,125,[[0,"#777873"],[.41,"#525552"],[1,"#2d3334"]]);path([[0,0],[1280,0],[1280,58],[1120,65],[480,72],[320,74],[254,65],[145,0]],roof);
 path([[0,0],[175,0],[252,133],[348,413],[331,453],[286,443],[153,187]],grad(175,0,300,420,[[0,"#414747"],[.27,"#8e9390"],[.38,"#acb0aa"],[.65,"#626866"],[1,"#343937"]]),"#242a29",2);
 path([[1280,0],[1280,432],[1190,452],[1168,413],[1223,205],[1234,88]],grad(1260,0,1170,425,[[0,"#656e6b"],[.5,"#a3aaa4"],[1,"#454b49"]]),"#282f2d",2);
 // rubber trim and upper shade
 path([[220,38],[1259,29],[1248,103],[1210,101],[1220,73],[294,81],[303,117],[269,102]],"#182223");
 line(284,82,345,419,"#141a1b",11);line(1236,75,1170,416,"#192021",9);
 // custom destination lettering painted on passenger-side sun strip.
 ctx.save();ctx.translate(990,139);ctx.rotate(-.015);rr(-10,-9,210,45,5,"#101c22c8","#72918f45");text(95,8,cfg.nickname.toLocaleUpperCase("tr-TR"),18,"#c9eeea","center","850");text(95,26,routes[cfg.route].name.toLocaleUpperCase("tr-TR"),10,"#e9dbaa","center","750");ctx.restore();
 // left exterior mirror: separate miniature road view rendered as reflective surface.
 rr(39,172,117,169,25,grad(39,172,156,341,[[0,"#d8e0da"],[.2,"#647371"],[.6,"#313c3b"],[1,"#aeb7b4"]]),"#1a2425",3);rr(49,184,96,143,19,"#14252a");ctx.save();ctx.beginPath();ctx.roundRect(54,190,86,131,15);ctx.clip();let sky=grad(0,190,0,321,[[0,"#729ec1"],[.45,"#c2d2da"],[.46,"#83998a"],[1,"#5b6264"]]);ctx.fillStyle=sky;ctx.fillRect(54,190,86,131);path([[88,235],[108,235],[155,326],[39,326]],"#72797a");path([[94,235],[96,235],[89,326],[84,326]],"#ece9db");for(let j=0;j<5;j++){let q=(j*29+state.z*.8)%100;rr(65+q*.13,235+q*.9,Math.max(2,q*.22),Math.max(4,q*.45),1,"#b6b6ad");}path([[54,193],[79,193],[104,322],[54,322]],"#a1b7a660");ctx.restore();rr(144,282,88,13,7,"#313c3b");rr(145,271,27,37,8,"#394747");
 // Rear-view interior mirror frame and original seats.
 rr(697,99,156,53,11,"#141d20","#6b7371",2);rr(703,105,144,41,7,grad(0,105,0,146,[[0,"#82908c"],[1,"#273e46"]]));for(let j=0;j<4;j++){rr(713+j*31,117,23,24,5,"#28616b","#b2c2b8",1);rr(717+j*31,113,15,10,3,"#32555f")}line(775,100,775,78,"#2a3333",6);
 // windshield sill and front deck, layered sculpted dashboard.
 path([[0,470],[295,417],[349,416],[465,410],[795,414],[1176,410],[1280,441],[1280,720],[0,720]],grad(0,415,0,720,[[0,"#303638"],[.07,"#555e5e"],[.15,"#404849"],[.40,"#323c3e"],[1,"#151d21"]]),"#1f282b",2);
 path([[287,433],[434,417],[785,422],[1000,421],[1192,417],[1280,445],[1280,471],[1000,448],[780,449],[432,448],[306,468]],grad(0,419,0,480,[[0,"#5c6461"],[.26,"#444c4a"],[1,"#242d30"]]),"#222b2c",1.5);
 path([[0,438],[219,361],[286,401],[313,460],[240,544],[149,720],[0,720]],grad(0,440,285,690,[[0,"#969d98"],[.3,"#6c7570"],[.6,"#454e4d"],[1,"#30383a"]]),"#20272a",3);
 path([[0,485],[219,405],[277,427],[278,456],[208,496],[0,560]],grad(0,470,220,470,[[0,"#242d2e"],[.45,"#4d5654"],[1,"#343c3c"]]),"#202628",2);
 path([[26,600],[134,547],[187,556],[110,680],[0,695]],"#303b3b","#78807b",2);
 rr(155,495,65,18,7,"#131b1b","#555d59",1.5);rr(163,497,39,7,3,"#9aa49c");
 // Driver instrument binnacle
 path([[319,565],[332,501],[365,467],[419,457],[502,461],[555,485],[581,552],[574,615],[332,615]],grad(0,460,0,616,[[0,"#707672"],[.11,"#424a49"],[.3,"#182124"],[1,"#20292b"]]),"#22282b",3);
 rr(342,502,226,95,17,grad(0,500,0,600,[[0,"#070d10"],[1,"#20292c"]]),"#4d5552",2);
 gauge(399,548,38,state.speed,160,"km/sa");gauge(510,548,38,state.engine?Math.min(6,.85+state.speed/(state.gear*12+12)):0,6,"×1000");rr(441,522,28,38,3,"#101c1d");text(455,536,String(state.gear||"N"),11,"#f2ac38","center","800");text(455,548,"D D",7,"#ffb54c","center");if((state.hazard||state.signal)&&Math.floor(now/350)%2){text(440,576,state.hazard?"◀ ▶":state.signal<0?"◀":"▶",12,"#50f185","center","800")}if(state.lights)text(457,588,"◉",10,"#6ddeed","center");
 vent(304,486,37,70);vent(590,489,38,82);
 // Center console, physical radio and AC controls
 path([[628,465],[796,465],[858,714],[594,714]],grad(620,480,850,700,[[0,"#787d79"],[.09,"#b3b8b1"],[.18,"#3b4242"],[.83,"#414a4a"],[.94,"#a4a9a6"],[1,"#626b69"]]),"#252e2f",2);
 rr(649,483,136,78,7,"#192325","#616a67",2);rr(663,496,108,31,4,"#0a1515","#3b4c4b");text(717,510,"RADYO",10,"#efb348","center","800");text(717,522,"KAPALI",8,"#efba64","center","500");for(let i=0;i<7;i++)rr(658+i*17,537,13,9,2,"#394344","#121616",.5);
 for(let i=0;i<3;i++){let x=663+i*53;circle(x,580,18,radial(x-4,576,19,[[0,"#5f6865"],[.35,"#222b2c"],[.9,"#141d1e"],[1,"#89918a"]]),"#14191a",1);line(x,580,x+3,569,"#e1e7df",1.4);text(x,606,["SICAKLIK","FAN","MOD"][i],8,"#9faaa6","center")}
 for(let i=0;i<7;i++){rr(637+i*23,616,20,15,3,"#202b2d","#404a48");if(i===3){rr(637+i*23,616,20,15,3,state.hazard&&Math.floor(now/300)%2?"#ff553b":"#a0453d");text(647+i*23,628,"△",12,"#fff","center")}}
 // Parcel shelf and fare tray
 path([[874,476],[1146,460],[1227,486],[1208,525],[878,545]],grad(0,463,0,546,[[0,"#a2a9a3"],[.45,"#727d78"],[1,"#4b5555"]]),"#202c2e",2);for(let i=0;i<5;i++)line(900+i*62,482,884+i*65,535,"#b4bcb5",1.7);rr(931,572,172,86,9,"#141f22","#687573",2);rr(945,584,143,59,4,"#314041");for(let i=0;i<Math.min(5,state.passengers.length);i++){ctx.save();ctx.translate(971+i*19,612);ctx.rotate((i-2)*.11);rr(-15,-12,37,21,2,["#aab597","#ce9c76","#8eaaa5"][i%3],"#e2dfca");text(4,3,"50",9,"#3a5753","center");ctx.restore()}text(1017,669,"ÜCRET BÖLMESİ",9,"#abb5b0","center");
 // Articulated gearstick with shift knob.
 let gearX=768+(state.gear%2? -13:12),gearY=651-(state.gear===0?0:state.gear<4?10:3);
 path([[720,720],[728,658],[774,644],[810,660],[833,720]],grad(730,660,815,720,[[0,"#5b6461"],[.2,"#20282a"],[.48,"#3f4949"],[.9,"#141c20"]]),"#1a2224",2);
 line(768,690,gearX,gearY,"#999f9a",11);line(766,687,gearX-2,gearY,"#d7dbd4",2);circle(gearX,gearY-8,18,radial(gearX-6,gearY-14,19,[[0,"#7e8984"],[.4,"#293334"],[1,"#111a1c"]]),"#a0aaa4",2);text(gearX,gearY-4,state.gear||"N",11,"#d1d5d1","center","800");for(let i=0;i<11;i++){let xx=gearX+20+Math.sin(i*.27)*8,yy=gearY+14+i*4.3;circle(xx,yy,3.6,"#34251e","#b6955f",.55)}
 // wheel: ring, metallic spokes, central original badge and physically turning left hand
 ctx.save();ctx.translate(448,611);ctx.rotate(state.steer*.87);circle(0,0,120,null,"#171e20",28);circle(0,0,120,null,"#394343",21);circle(-1,-2,120,null,"#59615e",2);circle(0,0,111,null,"#0c1316",2);for(let a=0;a<3;a++){ctx.save();ctx.rotate(a*Math.PI*2/3+Math.PI/2);path([[-19,-17],[20,-17],[35,-99],[17,-113],[-17,-113],[-28,-80]],grad(-30,-80,30,-20,[[0,"#202a2c"],[.55,"#555f5e"],[1,"#252f30"]]),"#191f20",2);ctx.restore()}path([[-49,-23],[-34,-43],[33,-43],[51,-22],[40,29],[22,47],[-22,47],[-42,29]],radial(-12,-19,63,[[0,"#666d67"],[.46,"#414b49"],[1,"#242d30"]]),"#20282a",2);circle(0,0,20,"#141e22","#c6d2cb",2);text(0,5,"DD",13,"#dce7e3","center","820");hands();ctx.restore();
 // right arm follows gear lever, or raises prayer beads when Dayı is stressed.
 let useBeads=cfg.driver===0&&state.stress>65,rx=useBeads?gearX+35+Math.sin(now/170)*6:gearX+9,ry=useBeads?gearY-19:gearY+8;
 path([[925,720],[rx+18,ry+8],[rx+16,ry-13],[rx+4,ry-21],[rx-11,ry-16],[rx-18,ry-4],[rx-6,ry+17],[rx+11,ry+26],[875,720]],grad(rx,ry,925,720,[[0,cfg.driver>2?"#d8b296":"#b98b65"],[.36,"#9d7153"],[1,"#684b3c"]]),"#6c4b3b",1);for(let i=0;i<3;i++)line(rx-9+i*7,ry-14,rx-6+i*7,ry-4,"#73513f",.8);path([[864,720],[852,699],[888,682],[929,703],[946,720]],"#384447");if(useBeads){for(let i=0;i<13;i++)circle(rx+20+Math.sin(i*.24+now*.006)*8,ry+i*5,3.3,"#704a2d","#b79968",.4)}
 // Windshield wipers. Parked at bottom, actively sweep across glass.
 ctx.save();ctx.beginPath();ctx.moveTo(290,90);ctx.lineTo(1248,83);ctx.lineTo(1171,417);ctx.lineTo(346,415);ctx.closePath();ctx.clip();for(let i=0;i<2;i++){let x=480+i*345,y=420,angle=state.wiper?-1.15+Math.sin(now*.008-i*.12)*.85:-.10-i*.03;let ex=x+Math.cos(angle)*240,ey=y+Math.sin(angle)*240;line(x,y,ex,ey,"#1b2424",3.5);line(ex-90*Math.cos(angle),ey-90*Math.sin(angle),ex+30*Math.cos(angle),ey+30*Math.sin(angle),"#0d1518",5)}ctx.restore();
 if(state.door)path([[1245,355],[1280,345],[1280,720],[1217,720]],"#0d1921b5");if(state.flash>now||state.lights){ctx.fillStyle=state.flash>now?"#ffffb21c":"#ffffad08";ctx.fillRect(319,95,885,315)}
 if(cfg.weather==="Gece"){ctx.fillStyle="#07152664";ctx.fillRect(0,0,1280,720)}
}
let deadline=0,windowStart=0,frames=0,renderScale=1;
function frame(now){
 if(now+.8<deadline){requestAnimationFrame(frame);return}
 const period=1000/cfg.fps;
 deadline=(now-deadline>period?now:deadline)+period;
 if(!paused)frames++;
 if(now-windowStart>1800){
  const rate=frames*1000/(now-windowStart),target=Math.min(60,cfg.fps);
  if(!cfg.adaptive)renderScale=1;else if(!paused&&frames>5)renderScale=clamp(renderScale+(rate<target*.78?-.125:rate>target*.95?.0625:0),.625,1);
  frames=0;windowStart=now
 }
 let dt=Math.min(.15,(now-lastFrame)/1000);lastFrame=now;while(dt>0){let step=Math.min(.05,dt);update(step);dt-=step;}const visual=weatherOptions();if(world){try{world.frame(state,traffic,{...visual,renderScale})}catch(e){console.error(e);$("fatal").hidden=false;world=null}}drawCockpit(now,visual);if(now>nextHud){nextHud=now+125;updateHud();updateAudio()}requestAnimationFrame(frame)}
renderPanel();makeTouch();requestAnimationFrame(frame);
