// The steering slider of the yard, driven with a real mouse: follow, hold, fine steps, back to straight,
// and the S-curve with nothing but the slider and the mark on it.
//   node tests/steer-arc.cjs [picture folder]   (playwright-core on NODE_PATH)
const path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict')
const pw=require('playwright-core'),shots=process.argv[2]
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
 const errors=[]
 try{
  const p=await b.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  await p.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href+'?capture')
  await p.waitForFunction(()=>window.kemu)
  const run=(s,draw=true)=>p.evaluate(([n,draw])=>{for(let i=0;i<n;i++)kemu.tick(1/60,draw&&i===n-1)},[Math.round(s*60),draw])
  const angle=()=>p.evaluate(()=>-kemu.state.wheel*540),text=()=>p.locator('#steerArc .a-angle').textContent()
  const play=(cfg,teach)=>p.evaluate(([cfg,teach])=>{kemu.drive=null;kemu.setTeach(teach);kemu.play(cfg);kemu.tick(1/60)},[cfg,!!teach])
  const shot=async n=>{if(shots)await p.screenshot({path:path.join(shots,n+'.png')})}
  let box;const size=async()=>box=await p.locator('#steerArc').boundingBox()
  const spot=(deg,r=170)=>{const t=deg/540*62*Math.PI/180,k=box.width/352;return [box.x+(176+Math.sin(t)*r)*k,box.y+(196-Math.cos(t)*r)*k]}
  const near=(a,b,by,why)=>assert(Math.abs(a-b)<=by,why+': '+a+' instead of '+b)

  await play({kind:'yard',license:'C2',mode:'single',item:2});await size();await shot('arc-rest')
  const cover=await p.evaluate(()=>{const a=document.getElementById('steerArc').getBoundingClientRect();return [...document.querySelectorAll('#guide,#drive,#restart,#next,#help,#tele')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1}).map(e=>e.id)})
  assert.deepEqual(cover,[],'the slider covers nothing')
  await p.mouse.move(...spot(0));await p.mouse.down();await p.mouse.move(...spot(200));await p.mouse.move(...spot(420));await run(1)
  near(await angle(),420,4,'the car follows the handle');near(parseFloat(await text()),420,4,'the number');await shot('arc-right')
  await run(3);near(await angle(),420,4,'and holds it')
  const a=await angle();await p.mouse.wheel(0,-100);await p.waitForTimeout(80);await run(.3);near(await angle(),a+5,.6,'one notch of the mouse wheel')
  await p.keyboard.down('Shift');await p.mouse.move(...spot(460));await run(.3);near(await angle(),a+15,2,'Shift is four times finer');await p.keyboard.up('Shift')
  await p.mouse.move(...spot(-900));await run(1.2);near(await angle(),-540,.1,'full lock');await p.mouse.move(...spot(-300));await run(1)
  await p.mouse.up();await run(.25);const mid=await angle();assert(mid<-20&&mid>-330,'on its way back '+mid);await run(.9);near(await angle(),0,.1,'straight again')
  assert.equal(await p.evaluate(()=>kemu.arc.active),false)
  // The keys work as before, and take over from a slider that is on its way back.
  await p.mouse.move(...spot(0));await p.mouse.down();await p.mouse.move(...spot(400));await run(.5);await p.mouse.up();await p.keyboard.down('d');await run(.3)
  assert(await angle()>380,'the D key takes over');await p.keyboard.up('d');await run(1.5);near(await angle(),0,.1,'keys back to straight')
  // Letting go is noticed outside the panel too, and pausing drops the handle.
  await p.mouse.move(...spot(0));await p.mouse.down();await p.mouse.move(...spot(300));await p.mouse.move(400,200);await run(.4);assert(Math.abs(await angle())>100);await p.mouse.up();await run(1.2);near(await angle(),0,.1,'let go outside')
  // In a manual car Shift is the clutch and must not change the drag.
  await play({kind:'yard',license:'C1',mode:'single',item:2});await size()
  await p.mouse.move(...spot(0));await p.keyboard.down('Shift');await p.mouse.down();await p.mouse.move(...spot(420));await run(1);near(await angle(),420,4,'C1 with the clutch down')
  await p.mouse.up();await p.keyboard.up('Shift')

  // Only the slider and its mark through the S-curve and round the right angle.
  for(const [item,name] of [[2,'S-curve'],[3,'right angle']]){
   await play({kind:'yard',license:'C2',mode:'single',item},true);await size()
   await p.mouse.move(...spot(0));await p.mouse.down();let end,most=0,taken=false
   for(let i=0;i<1500;i++){
    const r=await p.evaluate(()=>{
     const key=k=>{dispatchEvent(new KeyboardEvent('keydown',{key:k}));dispatchEvent(new KeyboardEvent('keyup',{key:k}))}
     for(let i=0;i<4;i++){
      const c=kemu.lesson,v=kemu.state.v
      if(c?.key==='gearD'&&Math.abs(v)<.01)key('4')
      if(c?.key==='signalL'&&kemu.signal!==1)key('q');if(c?.key==='signalR'&&kemu.signal!==-1)key('e');if(c?.key==='signalOff'&&kemu.signal)key(kemu.signal===1?'q':'e')
      if(c?.key==='handbrake'&&!kemu.park||c?.key==='release'&&kemu.park)key(' ')
      const stop=!c||/^(gear|signal|handbrake|stop)/.test(c.key)
      kemu.drive=()=>({gas:0,brake:stop||v>1.1?1:0});kemu.tick(1/60,i===3)
     }
     return {done:kemu.done,score:kemu.score,want:-(kemu.lesson?.want||0)*540,faults:kemu.faults,ok:document.getElementById('steerArc').classList.contains('ok')}
    })
    if(r.done){end=r;break}
    most=Math.max(most,Math.abs(r.want));await p.mouse.move(...spot(r.want))
    if(!taken&&r.ok&&Math.abs(r.want)>300){taken=true;await shot('arc-lesson-'+item)}
   }
   await p.mouse.up();console.log(name,JSON.stringify(end),'largest angle',Math.round(most));assert.equal(end?.score,100,name)
  }
  // It belongs to the yard, and can be switched off.
  await play({kind:'yard',license:'C2',mode:'exam'});assert(await p.locator('#steerArc').isVisible(),'there in the mock exam')
  for(const cfg of [{kind:'road',license:'C2'},{kind:'rally',license:'C2',biome:0}]){await play(cfg);assert(!await p.locator('#steerArc').isVisible(),'not in '+cfg.kind)}
  assert.deepEqual(errors,[]);console.log('steer-arc ok')
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack||e);process.exit(1)})
