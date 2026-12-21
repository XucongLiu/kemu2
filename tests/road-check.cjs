// Exercise the real DOM, steering model and focus targets without pixel-based assertions.
const path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict')
let pw;try{pw=require('playwright-core')}catch{pw=require('../../Ridge3D/node_modules/playwright-core')}
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
 try{
 const errors=[]
 const page=await b.newPage({viewport:{width:1366,height:768}})
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
 await page.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href+'?capture&menu')
 const result=await page.evaluate(()=>{
  const $=id=>document.getElementById(id)
  const key=(key,type='keydown')=>window.dispatchEvent(new KeyboardEvent(type,{key,bubbles:true,cancelable:true}))
  const tap=k=>{key(k);key(k,'keyup');kemu.tick(.04)}
  const check=(v,why)=>{if(!v)throw Error(why+' :: '+JSON.stringify(kemu.road)+' focus='+kemu.focus+' kmh='+(kemu.state.v*3.6)+' points='+kemu.score+' '+$('log').textContent)}
  kemu.tick()
  tap('Enter');tap('ArrowDown');tap('Enter');tap('ArrowDown');tap('Enter')
  check(kemu.road?.phase==='walk','Menu path to road')
  check($('source').options[2].disabled&&$('source').options[3].disabled,'wheel sources')
  for(let i=0;i<5;i++)tap('f')
  check(kemu.road.phase==='prep'&&kemu.mode===0,'walk')
  const seen=new Set()
  const use=id=>{
   for(let i=0;i<16&&kemu.focus!==id;i++){tap('Tab');seen.add(kemu.focus)}
   check(kemu.focus===id,'Missing '+id)
   tap('f')
   if($('settings').open){$('settings').close();kemu.tick(.05)}
  }
  use('seat');use('mirror');use('belt');use('hazard');check(kemu.road.hazard,'hazards on');use('hazard')
  use('finger');check(kemu.road.phase==='lights','check in')
  for(let i=0;i<30&&kemu.road.phase==='lights';i++){
    const c=kemu.road
    if(c.correct)tap('Enter')
    else use(c.requested)
  }
  check(kemu.score===100,'lighting result')
  for(let i=0;i<5&&kemu.road.phase==='off';i++)use(kemu.road.requested)
  check(kemu.road.phase==='start','start phase')
  tap('Enter');tap('i');key('s');kemu.tick(.05);tap('4')
  check(kemu.gear==='D','D gear')
  tap('q');key('v');kemu.tick(.35);key('v','keyup');key('z');kemu.tick(.35);key('z','keyup');tap('j');kemu.tick(3.2,false);tap(' ');key('s','keyup');key('w')
  for(let j=0;j<90;j++)kemu.tick(.05,false)
  key('w','keyup');kemu.tick()
  check(kemu.state.v*3.6>31&&kemu.road.phase==='drive'&&kemu.score===100,'driving')
  const speed=kemu.state.v*3.6
  tap('c');check(kemu.mode===4,'chase');tap('c');tap('c');tap('c')
  tap('b');check(kemu.score===0&&$('deductions').textContent.includes('100'),'live penalty')
  kemu.play({kind:'yard',license:'C2',mode:'single',item:2});kemu.tick()
  check(!kemu.road&&!$('source').options[2].disabled,'restore yard')
  return {speed,controls:[...seen],gear:kemu.gear}
 })
 console.log(result)
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
