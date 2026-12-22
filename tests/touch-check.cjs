// Phone mode with real multi-touch events, including the turned frame of an upright phone.
const path=require('node:path'),fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict')
let pw;try{pw=require('playwright-core')}catch{pw=require('../../Ridge3D/node_modules/playwright-core')}
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css'}
const IPHONE='Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'
const PIXEL='Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
;(async()=>{
 const server=http.createServer((q,r)=>{
  const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'))
  if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404).end();return}
  r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)
 }).listen(0,'127.0.0.1')
 await new Promise(r=>server.once('listening',r))
 const home='http://127.0.0.1:'+server.address().port+'/'
 const b=await pw.chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
 const errors=[]
 async function phone(width,height,userAgent,sensor){
  const c=await b.newContext({viewport:{width,height},deviceScaleFactor:2,isMobile:true,hasTouch:true,userAgent})
  const page=await c.newPage(),wait=ms=>page.waitForTimeout(ms)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  // Safari's audio session: "playback" is what keeps the sound on when the silent switch is on.
  await page.addInitScript(()=>{Object.defineProperty(navigator,'audioSession',{value:{type:'auto'}});const A=AudioContext;window.AudioContext=class extends A{constructor(){super();window.sound=this}}})
  // A phone with a motion sensor that asks first, as iPhones do.
  if(sensor!=null)await page.addInitScript(allow=>{
   window.tiltAsked=0;DeviceOrientationEvent.requestPermission=async()=>{window.tiltAsked++;return allow?'granted':'denied'}
   setInterval(()=>{if(window.tiltNow&&tiltAsked)dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:0,beta:tiltNow[0],gamma:tiltNow[1]}))},16)
  },sensor)
  await page.goto(home+'?menu')
  let game;for(let i=0;i<100&&!(game=page.frames().find(f=>f!==page.mainFrame()));i++)await wait(50)
  await game.waitForFunction(()=>window.kemu&&document.body.classList.contains('touch'))
  const cdp=await c.newCDPSession(page),fingers=new Map(),turned=height>width
  const send=(type,only)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[...fingers].filter(([id])=>only==null||id===only).map(([id,[x,y]])=>({id,x:turned?width-y:x,y:turned?x:y}))})
  const spot=(sel,fx=.5,fy=.5)=>Array.isArray(sel)?sel:game.evaluate(([sel,fx,fy])=>{
   const e=sel.startsWith('gear:')?[...document.querySelectorAll('.t-gears button')].find(b=>b.textContent===sel.slice(5)):document.querySelector(sel)
   const r=e.getBoundingClientRect();if(!r.width)throw Error('Hidden: '+sel)
   return [r.left+r.width*fx,r.top+r.height*fy]
  },[sel,fx,fy])
  const down=async(id,...at)=>{fingers.set(id,await spot(...at));await send('touchStart',id);await wait(40)}
  const move=async(id,...at)=>{fingers.set(id,await spot(...at));await send('touchMove',id);await wait(25)}
  const up=async id=>{await send('touchEnd',id);fingers.delete(id);await wait(40)}
  const tap=async sel=>{await down(9,sel);await up(9)}
  const visible=id=>game.evaluate(id=>!document.querySelector('#touch [data-id='+id+']').hidden,id)
  return {c,page,game,down,move,up,tap,visible,wait,get:(f,a)=>game.evaluate(f,a)}
 }

 async function manualYard(){
  const d=await phone(390,700,IPHONE)
  assert.deepEqual(await d.get(()=>[innerWidth,innerHeight]),[700,390],'turned frame')
  await d.tap('.km-start-cta');await d.wait(300)
  assert(await d.get(()=>document.querySelectorAll('.km-tab').length===5),'title tap opens the menu')
  assert.deepEqual([await d.page.evaluate(()=>navigator.audioSession.type),await d.get(()=>navigator.audioSession.type)],['playback','playback'],'silent switch')
  await d.game.waitForFunction(()=>window.sound?.state==='running',null,{timeout:8000})
  await d.get(()=>kemu.play({kind:'yard',license:'C1',mode:'single',item:2}));await d.wait(400)
  await d.tap('gear:1');assert.equal(await d.get(()=>kemu.gear),'N','no shift without the clutch')
  await d.down(1,'[data-pedal=clutch]',.5,.1);await d.tap('gear:1')
  assert.equal(await d.get(()=>kemu.gear),'1','clutch and gear together')
  if(await d.get(()=>document.querySelector('#touch [data-id=park]').classList.contains('active')))await d.tap('#touch [data-id=park]')
  // Throttle and steering are analog, and work while the clutch is held.
  await d.down(2,'[data-pedal=gas]',.5,.6);await d.down(3,'.t-steer');await d.move(3,'.t-steer',.72,.5);await d.wait(200)
  const v=await d.get(()=>({wheel:kemu.state.wheel,pedals:[...document.querySelectorAll('.t-pedal')].map(p=>+p.style.getPropertyValue('--v'))}))
  assert(v.wheel<-.1&&v.wheel>-.95,'analog steering '+v.wheel);assert(v.pedals[2]>.2&&v.pedals[2]<.8&&v.pedals[0]>.9,'analog pedals '+v.pedals)
  for(let y=.1;y<1;y+=.07)await d.move(1,'[data-pedal=clutch]',.5,y)
  await d.up(1);await d.wait(700)
  const kmh=await d.get(()=>kemu.state.v*3.6);assert(kmh>1,'pulls away '+kmh)
  await d.tap('#touch [data-id=left]');await d.wait(200)
  assert(await d.get(()=>document.querySelector('#touch [data-id=left]').classList.contains('active')),'indicator while both thumbs are busy')
  await d.up(3);await d.wait(200);assert(Math.abs(await d.get(()=>kemu.state.wheel))<.01,'centers when released')
  await d.up(2)
  // Swiping the view turns the head; the center button brings it back.
  assert(!await d.visible('center'));await d.down(4,[420,120]);for(let x=400;x>280;x-=20)await d.move(4,[x,120]);await d.up(4);await d.wait(100)
  assert(await d.visible('center'),'view follows the finger');await d.tap('#touch [data-id=center]');await d.wait(100);assert(!await d.visible('center'))
  await d.tap('#touch [data-id=menu]');await d.wait(300)
  assert(await d.get(()=>kemu.paused&&document.body.classList.contains('menuopen')),'pause menu')
  await d.c.close();return {yard:{...v,kmh}}
 }

 async function roadTest(){
  const d=await phone(844,390,PIXEL)
  await d.get(()=>kemu.play({kind:'road',license:'C2'}));await d.wait(500)
  const seen=new Set(),road=()=>d.get(()=>({...kemu.road,focus:kemu.focus,score:kemu.score,gear:kemu.gear}))
  const note=async()=>seen.add(await d.get(()=>document.getElementById('task').textContent))
  for(let i=0;i<5;i++){await note();await d.tap('#touch [data-id=confirm]');await d.wait(60)}
  assert.equal((await road()).phase,'prep')
  // Aim the center dot with swipes only, then press Use.
  async function use(id){
   for(let i=0;i<14&&(await road()).focus!==id;i++){
    const t=await d.get(id=>kemu.aimOf(id),id),far=(v,m)=>Math.max(-m,Math.min(m,v))
    const x=far(t.dx/.005,170),y=far(t.dy/.004,55)
    await d.down(5,[422,165]);for(let k=1;k<=4;k++)await d.move(5,[422+x*k/4,165+y*k/4]);await d.up(5);await d.wait(60)
   }
   assert.equal((await road()).focus,id,'aim at '+id);await note();await d.tap('#touch [data-id=use]')
   if(await d.get(()=>document.getElementById('settings').open)){await d.tap('#hide');await d.wait(100)}
   await d.wait(60)
  }
  for(const id of ['seat','mirror','belt','finger'])await use(id)
  for(let i=0;i<30;i++){const r=await road();if(r.phase!=='lights')break;await note();if(r.correct)await d.tap('#touch [data-id=confirm]');else await use(r.requested);await d.wait(60)}
  for(let i=0;i<5;i++){const r=await road();if(r.phase!=='off')break;await use(r.requested)}
  let r=await road();assert.equal(r.phase,'start');assert.equal(r.score,100)
  await note();await d.tap('#touch [data-id=ignition]');await d.wait(80);await note()
  if(await d.visible('center'))await d.tap('#touch [data-id=center]')
  await d.down(1,'[data-pedal=brake]',.5,.2);await d.tap('gear:D');await d.wait(80);assert.equal((await road()).gear,'D')
  await note();await d.tap('#touch [data-id=left]');await d.wait(80);await note()
  // A tap on a mirror is the glance that the examiner looks for.
  await d.tap([422,75]);await d.wait(1200);await note();await d.tap([88,180]);await d.wait(1200);await note()
  await d.tap('#touch [data-id=horn]');await d.wait(1200);await d.tap('#touch [data-id=park]');await d.up(1)
  await d.down(2,'[data-pedal=gas]',.5,.4);await d.wait(1800);await d.up(2)
  r=await road();assert.equal(r.phase,'drive');assert.equal(r.score,100,'clean launch')
  assert.deepEqual([...seen].filter(t=>/Shift|Enter|空格|D-pad|方向键|[·　 ](F|X|Z|V|Q|I|J|S)([ ，/]|$)/.test(t)),[],'key names in prompts')
  await d.c.close();return {road:[...seen]}
 }

 async function rally(){
  const d=await phone(780,360,PIXEL)
  await d.get(()=>kemu.play({kind:'rally',license:'C2',biome:0}))
  await d.game.waitForFunction(()=>kemu.lap.running,null,{timeout:15000})
  await d.down(1,'[data-pedal=gas]',.5,.1)
  await d.game.waitForFunction(()=>kemu.state.v*3.6>45,null,{timeout:15000})
  const kmh=await d.get(()=>kemu.state.v*3.6)
  await d.up(1);await d.down(2,'#touch [data-id=hand]');await d.wait(900)
  const slowed=await d.get(()=>kemu.state.v*3.6);assert(slowed<kmh-8,'handbrake '+kmh+' > '+slowed);await d.up(2)
  await d.c.close();return {rally:{kmh,slowed}}
 }

 // Tilting the phone steers, with the brake in the left corner and the gas in the right one.
 async function tilted(){
  const {rollOf,steerOf}=await import(require('node:url').pathToFileURL(path.join(root,'tilt.js')).href),near=(a,b)=>assert(Math.abs(a-b)<.01,a+' is not '+b)
  // Upright page with a turned frame, and both ways round of a phone that rotates its page.
  near(rollOf(20,-90,0,true),20);near(rollOf(-20,-90,0,true),-20);near(rollOf(20,-90,90),20);near(rollOf(-20,90,270),20)
  assert(rollOf(12,-40,90)>9&&rollOf(12,-5,90)>9,'leaning back');assert.equal(steerOf(1,32),0);assert.equal(steerOf(-40,32),-1)
  const out={}
  for(const [w,h] of [[390,844],[844,390]]){
   const d=await phone(w,h,IPHONE,true),hold=async roll=>{await d.get(([b,g])=>{window.tiltNow=[b,g]},[roll,-90+20]);await d.wait(350)}
   // The motion question is asked by the tap that starts the rally, and the answer comes before the countdown.
   await d.get(()=>{window.tiltNow=[0,-70];document.body.addEventListener('click',()=>kemu.begin({kind:'rally',license:'C1',biome:0}),{once:true})})
   await d.tap([w>h?420:420,200]);await d.game.waitForFunction(()=>document.querySelector('#touch').classList.contains('tilt'),null,{timeout:5000})
   assert.equal(await d.get(()=>window.tiltAsked),1,'asked once')
   const at=await d.get(()=>[...document.querySelectorAll('.t-pedal')].filter(p=>!p.hidden).map(p=>[p.dataset.pedal,p.getBoundingClientRect().left+p.offsetWidth/2>innerWidth/2]))
   assert.deepEqual(at,[['brake',false],['gas',true]]);assert(!await d.get(()=>document.querySelector('.t-steer').offsetWidth),'no slider')
   await d.game.waitForFunction(()=>kemu.lap.running,null,{timeout:15000})
   await d.down(1,'[data-pedal=gas]',.5,.1);await d.down(2,'[data-pedal=brake]',.5,.5);await d.wait(60)
   const both=await d.get(()=>[...document.querySelectorAll('.t-pedal')].slice(1).map(p=>+p.style.getPropertyValue('--v')));assert(both[0]>.3&&both[0]<.9&&both[1]>.95,'both pedals '+both)
   // A thumb that slides off a pedal stays on it.
   await d.move(1,[380,300]);assert(await d.get(()=>+document.querySelector('[data-pedal=gas]').style.getPropertyValue('--v')>0),'gas kept')
   await d.up(2);await d.move(1,'[data-pedal=gas]',.5,.1)
   await hold(18);const right=await d.get(()=>kemu.state.wheel);await hold(-18);const left=await d.get(()=>kemu.state.wheel);await hold(0);const middle=await d.get(()=>kemu.state.wheel)
   assert(right<-.3&&right>-.8&&left>.3&&left<.8&&Math.abs(middle)<.02,'tilt '+[right,left,middle])
   await d.up(1);await d.down(3,'#touch [data-id=hand]');await d.up(3)
   if(process.argv[2])await d.page.screenshot({path:path.join(process.argv[2],'tilt-'+w+'.png')})
   // Without the sensor (or when the player says no) the slider comes back.
   out[w]={right,left};await d.c.close()
  }
  const d=await phone(844,390,IPHONE,false)
  await d.get(()=>kemu.begin({kind:'rally',license:'C2',biome:0}));await d.wait(1500)
  assert(await d.get(()=>!!document.querySelector('.t-steer').offsetWidth&&/倾斜/.test(document.getElementById('task').textContent)),'falls back');await d.c.close()
  return out
 }

 async function overlap([w,h]){
  const d=await phone(w,h,IPHONE,true),out=[]
  if(w!==1180)await d.get(()=>{window.tiltNow=[0,-70];kemu.settings({tilt:'all'})});await d.wait(300)
  for(const lang of ['zh','en']){
   // The language button lives on the title screen.
   if(lang==='en'){await d.get(()=>[...document.querySelectorAll('#kmenu .km-lang-btn')].find(b=>b.textContent==='EN')?.click())}
   for(const cfg of [{kind:'yard',license:'C1',mode:'full'},{kind:'yard',license:'C2',mode:'single',item:0},{kind:'rally',license:'C1',biome:1},{kind:'road',license:'C1'}]){
    await d.get(c=>kemu.play(c),cfg);await d.wait(250)
    // The co-driver's card keeps clear of everything, whatever the bend is called.
    if(cfg.kind==='rally')for(const biome of [0,1,2])out.push(...await d.get(([w,l,biome])=>{
     const bad=[];kemu.play({kind:'rally',license:'C1',biome});kemu.hud();const notes=kemu.codriver.notes
     for(const n of notes){
      kemu.place(n.s-90,20);kemu.hud();const a=document.querySelector('.s-note').getBoundingClientRect()
      if(!a.width)bad.push('no card')
      for(const q of ['#guide','#map','.t-gears','.t-tools']){const b=document.querySelector(q).getBoundingClientRect();if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)bad.push([w,l,biome,q,document.querySelector('.s-note').textContent])}
     }
     return bad
    },[w,lang,biome]))
    out.push(...await d.get(([w,h,l,k])=>{
     const e=[...document.querySelectorAll('#touch button,.t-pedal,.t-steer,#guide,#map')].filter(e=>e.offsetWidth||e.id==='map'&&getComputedStyle(e).display!=='none')
      .map(e=>[e.dataset.id||e.dataset.pedal||e.id||e.className||e.textContent,e.getBoundingClientRect()]),bad=[]
     e.forEach(([n,a],i)=>{
      if(a.left<0||a.top<0||a.right>w||a.bottom>h)bad.push([w,h,l,k,n,'off screen'])
      e.slice(i+1).forEach(([m,b])=>{if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)bad.push([w,h,l,k,n,m])})
     })
     return bad
    },[w,h,lang,cfg.kind]))
   }
   await d.tap('#touch [data-id=menu]');await d.wait(150)
   await d.get(()=>[...document.querySelectorAll('#kmenu .km-tab')].at(-1).click());await d.wait(150)
  }
  await d.c.close();assert.deepEqual(out,[])
 }

 async function detection(){
  const p=await b.newPage();await p.goto(home+'?menu');await p.waitForFunction(()=>window.kemu)
  assert.deepEqual(await p.evaluate(()=>[K2.touch,document.querySelectorAll('iframe,#touch').length]),[false,0],'desktop stays desktop');await p.close()
  const c=await b.newContext({isMobile:true,hasTouch:true,viewport:{width:844,height:390},userAgent:PIXEL}),q=await c.newPage()
  await q.goto(home+'?menu&desktop');await q.waitForFunction(()=>window.kemu);assert.equal(await q.evaluate(()=>K2.touch),false,'?desktop');await c.close()
 }

 try{
  const done=[...await Promise.allSettled([manualYard(),roadTest(),rally(),tilted()]),...await Promise.allSettled([[667,331],[844,340],[932,430],[1180,820]].map(overlap)),...await Promise.allSettled([detection()])]
  for(const r of done)if(r.status==='rejected')console.error(r.reason);else if(r.value)console.log(JSON.stringify(r.value,null,1))
  assert(done.every(r=>r.status==='fulfilled'),'see above');assert.deepEqual(errors,[]);console.log('touch ok')
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e.message||e);process.exit(1)})
