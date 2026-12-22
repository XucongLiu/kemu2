// Rally extras: pace notes, countdown and jump start, ghost, medals. node tests/stage-check.cjs [folder for screenshots] [part]
const path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict')
let pw;try{pw=require('playwright-core')}catch{pw=require('../../Ridge3D/node_modules/playwright-core')}
const home=url.pathToFileURL(path.resolve(__dirname,'../index.html')).href,shots=process.argv[2]
;(async()=>{
 const browsers=[],errors=[]
 const open=async(query,o)=>{
  // One browser each: pages of one browser share a process and would wait for each other.
  const b=await pw.chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});browsers.push(b)
  const p=await b.newPage({viewport:{width:1280,height:720},...o});p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   Document.prototype.hasFocus=()=>true
  })
  await p.goto(home+query);await p.waitForFunction(()=>window.kemu);return p
 }
 const shot=(p,name)=>shots&&p.screenshot({path:path.join(shots,name+'.png')})

 // Every bend is called once, before it, with room to slow down.
 async function notes(maps){
  const p=await open('?capture')
  for(const biome of maps){
   const r=await p.evaluate(biome=>{
    kemu.play({kind:'rally',license:'C2',demo:true,biome});kemu.mode=4;kemu.tick(.016)
    const notes=kemu.codriver.notes,w=kemu.world,said=[];let calls=0
    for(let n=0;n<11000&&!kemu.lap.end;n++){
     kemu.tick(1/30,false);if(n%3===0)kemu.hud()
     if(kemu.codriver.calls>calls){calls=kemu.codriver.calls;said.push([Math.round(kemu.lap.dist),kemu.codriver.last,Math.round(kemu.state.v*3.6)])}
    }
    // the tightest place of each bend is inside its note, on the side it says
    const wrong=notes.filter(n=>{let m=0;for(let s=n.s;s<n.end;s+=2){const k=w.samples.K[Math.round(s/w.length*w.samples.count)%w.samples.count];if(Math.abs(k)>Math.abs(m))m=k}return Math.sign(m)!==n.side||Math.abs(1/Math.abs(m)-n.r)>3})
    return {biome,time:kemu.lap.end?.t,gold:null,bends:notes.length,wrong:wrong.length,said,notes:notes.map(n=>[Math.round(n.s),n.side,n.grade,n.into])}
   },biome)
   console.log(biome,'time',r.time?.toFixed(1),'bends',r.bends,'calls',r.said.length,'|',r.said.slice(0,7).map(s=>s.join(' ')).join(' | '))
   assert(r.time,'finished');assert.equal(r.wrong,0);assert(r.bends>9)
   let i=0
   for(const [dist,text] of r.said.slice(1)){ // the first line is the start
    const n=text.split(/接/).length;assert(r.notes[i],'too many calls: '+text)
    assert(dist<r.notes[i][0]-25,`call at ${dist} for the bend at ${r.notes[i][0]}`);assert.equal(text[0]===(r.notes[i][1]>0?'左':'右'),true,text);i+=n
   }
   assert.equal(i,r.notes.length,'bends called')
  }
  await p.close()
 }

 // A person's run: waiting, revving, jumping, a full lap, then racing its ghost.
 async function runs(){
  const p=await open('?desktop'),tick=(n,dt=1/30)=>p.evaluate(([n,dt])=>{for(let i=0;i<n;i++)kemu.tick(dt,i===n-1)},[n,dt])
  await p.evaluate(()=>{window.requestAnimationFrame=()=>0;kemu.play({kind:'rally',license:'C2',biome:7})})
  await tick(75);await shot(p,'count')
  assert.deepEqual(await p.evaluate(()=>[kemu.lap.running,kemu.lap.time,document.querySelector('.s-count b').textContent]),[false,0,'2'])
  // Full gas with the handbrake on: the revs rise and the car stays on the line.
  await p.evaluate(()=>{kemu.drive=()=>({gas:1,brake:0,steer:0})});await p.keyboard.down(' ');await tick(20)
  let s=await p.evaluate(()=>[kemu.lap.dist,kemu.state.chassis.rpm,kemu.lap.jumped]);assert(Math.abs(s[0]-6)<.05&&s[1]>2500&&!s[2],'held on the line '+s)
  await p.keyboard.up(' ');await tick(14)
  s=await p.evaluate(()=>[kemu.lap.jumped,document.querySelector('#toast').textContent]);assert(s[0],'jump start');console.log('jump:',s[1])
  await tick(12);s=await p.evaluate(()=>[kemu.lap.running,kemu.lap.time]);assert(s[0]&&s[1]>=5&&s[1]<6,'penalty '+s)
  // The voice runs in real time, so the remark can be a moment behind these fast ticks.
  await p.waitForFunction(()=>{kemu.hud();return kemu.codriver.heard.includes('jump')},null,{timeout:9000,polling:50})
  // Restart. A clean full lap by the demo driver's hands counts as a person's.
  const lap=()=>p.evaluate(()=>{kemu.reset();kemu.drive=()=>kemu.lap.running?kemu.pilot():{gas:0,brake:1,steer:0};for(let i=0;i<8000&&!kemu.lap.end;i++){kemu.tick(1/30,false);if(i%3===0)kemu.hud()};kemu.tick(.02);return {...kemu.lap.end,best:kemu.lap.best,had:!!kemu.lap.ghost}})
  const one=await lap();await shot(p,'finish');console.log('lap',one)
  assert.equal(one.medal,'gold');assert(!one.had)
  assert.equal(await p.evaluate(()=>document.querySelector('.s-end').dataset.medal),'gold')
  const size=await p.evaluate(()=>localStorage.getItem('k2rallyBest2:sakura:ghost').length);console.log('ghost',(size/1024).toFixed(0),'KB');assert(size<60000)
  const heard=await p.evaluate(()=>kemu.codriver.heard);console.log('heard',heard.join(' | '));assert(heard.includes('go')&&heard.filter(h=>/^[LR][1-6h]/.test(h)).length>10,'calls are spoken')
  // The same driver again, a little slower off the line: the ghost must be just ahead.
  await p.evaluate(()=>{kemu.reset();kemu.drive=()=>kemu.lap.running&&kemu.lap.time>1?kemu.pilot():{gas:0,brake:1,steer:0};for(let i=0;i<900;i++)kemu.tick(1/30,i>880)})
  s=await p.evaluate(()=>[kemu.ghost.visible,kemu.lap.gap,document.querySelector('.s-gap').textContent]);await shot(p,'ghost');console.log('ghost gap',s)
  assert(s[0]&&s[1]>.5&&s[1]<1.6)
  // Back to the start line resets the calls; a slower lap keeps the old record.
  await p.evaluate(()=>{kemu.checkpoint();kemu.tick(.02)})
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('k2rallyBest2:sakura:ghost')).time),one.t)
  await p.evaluate(()=>{kemu.mode=0;kemu.place(1090,38);kemu.drive=()=>({});kemu.tick(.02);kemu.tick(.02)});await shot(p,'cabin')
  await p.close()
 }
 // What the co-driver says between the calls. The clock of the voice is real time, so wait for it to finish.
 async function remarks(){
  const p=await open('?desktop')
  await p.evaluate(()=>{window.requestAnimationFrame=()=>0;kemu.play({kind:'rally',license:'C2',biome:7});kemu.drive=()=>({gas:0,brake:1,steer:0});kemu.tick(.02)})
  await p.mouse.click(640,300)
  const expect=async(want,act,...a)=>{
   await p.waitForFunction(()=>!kemu.codriver.talking,null,{timeout:9000,polling:50})
   const n=await p.evaluate(()=>kemu.codriver.heard.length)
   if(act)await p.evaluate(act,a)
   await p.waitForFunction(([n,want])=>{for(let i=want==='slow'?0:3;i<4;i++)kemu.tick(.02,false);kemu.hud();return kemu.codriver.heard.slice(n).some(h=>h.startsWith(want))},[n,want],{timeout:9000,polling:50}).catch(async()=>{throw Error('not said: '+want+', heard '+await p.evaluate(()=>kemu.codriver.heard.join(' | ')))})
  }
  await expect('ready')
  await expect('go',()=>{for(let i=0;i<200&&!kemu.lap.running;i++)kemu.tick(.02,false)})
  await expect('hit',()=>{kemu.place(700,0);kemu.lap.hits++})
  await expect('off',()=>{const [x,z,a]=kemu.world.pose(900,12);kemu.place(900,0);Object.assign(kemu.state,{x,z,a});kemu.drive=()=>({gas:.6,brake:0,steer:0})})
  await expect('back',()=>{kemu.checkpoint();kemu.drive=()=>({gas:0,brake:1,steer:0})})
  await expect('fast',()=>{const n=kemu.codriver.notes.reduce((a,b)=>b.r<a.r?b:a);kemu.place(n.s-45,48);kemu.lap.time=60})
  await expect('slow',()=>{kemu.place(1500,0);kemu.lap.time=90})
  await expect('near',()=>{kemu.place(kemu.world.length-400,20);kemu.lap.time=120;kemu.drive=()=>({gas:.5,brake:0,steer:0})})
  await expect('silver record',()=>{kemu.place(kemu.world.length-4,20);kemu.lap.time=170;kemu.lap.best=200})
  console.log('remarks',await p.evaluate(()=>kemu.codriver.heard.join(' | ')))
  await p.close()
 }
 try{
  const only=process.argv[3] // run one part: notes, runs or remarks
  const parts={notes:()=>[notes([0,1,4]),notes([2,3]),notes([5,6,7])],runs:()=>[runs()],remarks:()=>[remarks()]}
  const done=await Promise.allSettled(Object.keys(parts).filter(k=>!only||k===only).flatMap(k=>parts[k]()))
  for(const r of done)if(r.status==='rejected')console.error(r.reason)
  assert(done.every(r=>r.status==='fulfilled'),'see above');assert.deepEqual(errors,[]);console.log('stage ok')
 }finally{await Promise.all(browsers.map(b=>b.close()))}
})().catch(e=>{console.error(e);process.exit(1)})
