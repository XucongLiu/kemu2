const path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict')
let pw;try{pw=require('playwright-core')}catch{pw=require('../../Ridge3D/node_modules/playwright-core')}
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
 try{
  const errors=[]
  const page=await b.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  await page.addInitScript(()=>{
   const mock=(id,index)=>({id,index,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false}))})
   const wheel=mock('Thrustmaster Advanced Mode Racer',0)
   window.pad=mock('Standard Controller',1)
   navigator.getGamepads=()=>[wheel,pad]
   localStorage.setItem('k2alerts','false')
  })
  await page.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href+'?capture&track=road')
  console.log(await page.evaluate(()=>{
   const $=id=>document.getElementById(id)
   const check=(v,why)=>{if(!v)throw Error(why+' '+JSON.stringify(kemu.road)+' gear='+kemu.gear+' focus='+kemu.focus)}
   const hold=(i,v=1)=>Object.assign(pad.buttons[i],{value:v,pressed:!!v})
   const tap=i=>{hold(i);kemu.tick(.04);hold(i,0);kemu.tick(.04)}
   const use=id=>{
    for(let i=0;i<16&&kemu.focus!==id;i++)tap(13)
    check(kemu.focus===id,'Missing '+id)
    tap(2)
    if($('settings').open){tap(15);tap(1);check(!$('settings').open,'Controller modal exit')}
   }
   kemu.tick()
   check($('source').selectedIndex===1&&$('idx').options.length===1&&$('idx').value===pad.id,'wheel filtering')
   for(let i=0;i<5;i++)tap(2)
   pad.axes[2]=.7;kemu.tick(.15);pad.axes[2]=0
   use('seat');use('mirror');use('belt');use('finger')
   for(let i=0;i<30&&kemu.road.phase==='lights';i++){
    if(kemu.road.correct)tap(1)
    else use(kemu.road.requested)
   }
   for(let i=0;i<5&&kemu.road.phase==='off';i++)use(kemu.road.requested)
   check(kemu.road.phase==='start'&&kemu.score===100,'lighting')
   use('ignition');tap(1);hold(6);tap(5);tap(5);tap(5)
   check(kemu.gear==='D','D')
   hold(14);tap(2);hold(14,0);tap(11);tap(8);kemu.tick(3.2,false)
   tap(0);hold(6,0);hold(7)
   for(let i=0;i<60;i++)kemu.tick(.05,false)
   hold(7,0);kemu.tick()
   check(kemu.road.phase==='drive'&&kemu.score===100,'gamepad driving '+$('log').textContent)
   const speed=kemu.state.v*3.6
   tap(3);check(kemu.mode===4,'Chase camera')
   kemu.play({kind:'yard',license:'C2',mode:'single',item:2})
   kemu.state.x=1;kemu.state.z=1;kemu.state.v=1;kemu.tick(.04)
   check(kemu.score<100&&$('deductions').classList.contains('small'),'K2 compact penalty')
   return {speed,compact:$('deductions').textContent}
  }))
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
