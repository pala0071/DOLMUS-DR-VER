/* Executes the unchanged gameplay/UI event handlers with a minimal DOM / renderer test double.
 * This does not claim real browser rendering, GPU or physical Android verification. */
const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict");
const nodes=new Map(),events=new Map(),storage=new Map();
function element(){return {dataset:{},style:{},children:[],classList:{add(){},remove(){},toggle(){}},querySelectorAll(){return []},querySelector(){return element()},setAttribute(){},appendChild(e){this.children.push(e)},getContext(){return{}},setPointerCapture(){this.captured=true},hasPointerCapture(){return this.captured},set innerHTML(v){this._html=v;this.children=[]},get innerHTML(){return this._html}}}
const doc={getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)},querySelectorAll(){return[]},createElement:element,activeElement:null};
class MockWorld{constructor(){this.cars=Array(9).fill(0);this.gl={deleteBuffer(){}};this.chunks=new Map()}center(z){return Math.sin(z/100)*10}slope(){return 0}reset(){}frame(){}}
const context=vm.createContext({console,document:doc,window:{addEventListener(k,f){events.set(k,f)}},performance:{now:()=>10000},navigator:{userAgent:"DolmusDriverAndroid",getGamepads:()=>[]},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},structuredClone,requestAnimationFrame(){},setTimeout(){return 1},clearTimeout(){},matchMedia:()=>({matches:true}),DriveWorld:MockWorld,SoftwareWorld:MockWorld,innerWidth:1000,innerHeight:500});
storage.set("dolmus-driver-v1",JSON.stringify({quality:"Yüksek",route:2,keys:{horn:"KeyT"},layout:{gas:[80,78]},bank:51234}));
vm.runInContext(fs.readFileSync("dist/street.js","utf8"),context);
vm.runInContext(fs.readFileSync("dist/collision.js","utf8"),context);
vm.runInContext(fs.readFileSync("dist/game.js","utf8"),context);
function run(s){return vm.runInContext(s,context)}
function check(name,fn){fn();console.log("PASS",name)}
check("Existing saved controls and balance restored",()=>{assert.equal(run("cfg.keys.horn"),"KeyT");assert.equal(run("cfg.layout.gas[0]"),80);assert.equal(run("cfg.bank"),51234);assert.equal(run("routes.length"),5)});
check("Game loop actually blocks player behind stopped car and lowers Kaporta",()=>{
 run("reset();paused=false;state.speed=140;state.gear=5;traffic=[{id:0,z:10,lane:5.1,target:5.1,model:1,dir:1,speed:0,cruise:0}];activeInputs.add('gas')");
 for(let i=0;i<100;i++)run("update(.05)");
 assert(run("state.z < traffic[0].z"));assert(run("state.health<100"));assert(run("state.speed<1"));
});
check("Passenger boarding, fare, door and old economy work",()=>{
 run("reset();state.z=stops[0].z;state.x=world.center(state.z)+5.1;state.speed=0;handleDoor()");assert.equal(run("state.passengers.length"),0);run("state.x=world.center(state.z)+8.8;handleDoor()");
 assert.equal(run("state.passengers.length"),3);assert.equal(run("state.earn"),150); // 46 + 52 + 52.
});
check("Door closes without double charging",()=>{run("handleDoor()");assert.equal(run("state.door"),false);assert.equal(run("state.earn"),150)});
check("Manual gears, map toggle, hazards and ignition still respond",()=>{
 run("paused=false;state.gear=1;action('up');action('hazard');action('ignition')");
 assert.equal(run("state.gear"),2);assert.equal(run("state.hazard"),true);assert.equal(run("state.engine"),false);
 run("action('map')");assert.equal(run("activePanel"),"map");assert.equal(run("paused"),true);
 run("action('map')");assert.equal(run("paused"),false);
});
check("Key binding and movable buttons persist using existing handlers",()=>{
 run("capture='horn'");events.get("keydown")({code:"KeyY",preventDefault(){}});
 assert.equal(run("cfg.keys.horn"),"KeyY");
 run("editing=true;makeTouch()");
 const gas=nodes.get("touch").children.find(e=>e.dataset.action==="gas");
 assert(gas);gas.onpointerdown({preventDefault(){},pointerId:1});gas.onpointermove({pointerId:1,clientX:650,clientY:350});gas.onpointerup();
 const saved=JSON.parse(storage.get("dolmus-driver-v1"));assert.equal(saved.keys.horn,"KeyY");assert.equal(saved.layout.gas[0],65);assert.equal(saved.layout.gas[1],70);
});
check("Wheel mode, visibility, analog turn and release",()=>{
 run("cfg.hiddenKeys=['horn'];cfg.steering='Direksiyon';editing=false;paused=false;makeTouch();save()");
 const items=nodes.get('touch').children;
 assert(!items.some(b=>['left','right','horn'].includes(b.dataset.action)));
 const w=items.find(b=>b.dataset.action==='wheel');assert(w);
 w.getBoundingClientRect=()=>({left:0,top:0,width:100,height:100});w.firstElementChild={style:{}};
 w.onpointerdown({preventDefault(){},pointerId:7,clientX:50,clientY:0});
 w.onpointermove({pointerId:7,clientX:100,clientY:50});assert(run('wheelAxis>.6 && wheelAxis<.7'));
 w.onpointercancel({pointerId:7});assert.equal(run('wheelAxis'),0);
 const saved=JSON.parse(storage.get('dolmus-driver-v1'));assert.deepEqual(saved.hiddenKeys,['horn']);assert.equal(saved.steering,'Direksiyon')
});
check("Moved wheel survives switching back to arrows",()=>{
 run('editing=true;makeTouch()');const w=nodes.get('touch').children.find(b=>b.dataset.action==='wheel');
 w.firstElementChild={style:{}};w.onpointerdown({preventDefault(){},pointerId:2});w.onpointermove({pointerId:2,clientX:310,clientY:350});w.onpointerup();
 run("cfg.steering='Yön tuşları';makeTouch();save()");
 assert.deepEqual(JSON.parse(storage.get('dolmus-driver-v1')).layout.wheel,[31,70]);
 assert(nodes.get('touch').children.some(b=>b.dataset.action==='left'))
});
check('Suspension, wheel travel and follow camera respond to motion',()=>{
 context.Image=class {};
 vm.runInContext(fs.readFileSync("dist/exterior.js","utf8"),context);
 run("reset();state.steer=1;state.speed=40;state.z=15;DDVan.motion(state,world,.04,42)");
 assert(run('state.rig.roll>0 && state.rig.dive<0 && state.rig.travel===15'));
 assert(run('DDVan.camera(state,0).eye[2]<state.z'));
 run('state.steer=0;for(let i=0;i<100;i++)DDVan.motion(state,world,.02,40)');
 assert(run('Math.abs(state.rig.roll)<.001 && Math.abs(state.rig.dive)<.001'))
});
check("All routes require stopping inside the bay; terminal passengers depart",()=>{
 for(let i=0;i<5;i++){
  run('cfg.route='+i+';reset();paused=false;state.z=stops[0].z;state.x=world.center(state.z)+5.1;handleDoor()');
  assert(!run('state.door'));assert.equal(run('state.earn'),0);
  assert.equal(run('bayWidth(stops,state.z-40)'),0);assert.equal(run('bayWidth(stops,state.z-30)'),1.75);
  run('state.x=world.center(state.z)+8.7;state.speed=4;handleDoor()');assert(!run('state.door'));
  run('state.speed=0;handleDoor()');assert.equal(run('state.passengers.length'),3);
  run('handleDoor();state.stop=stops.length-1;state.z=stops[state.stop].z;state.x=world.center(state.z)+8.9;handleDoor()');
  assert(run('state.finished && state.delivered===3 && !state.passengers.length'))
 }
});
check('Hide all does not erase the custom layout',()=>{
 run('cfg.showTouch="Kapalı";editing=false;makeTouch()');assert.equal(nodes.get("touch").children.length,0);
 assert.equal(run('cfg.layout.wheel[0]'),31)
});
