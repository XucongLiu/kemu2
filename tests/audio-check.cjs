// Headless check of the layered engine audio. Run: node tests/audio-check.cjs
// Needs Chrome installed; uses playwright-core (npm i -D playwright-core, or the copy in ../Ridge3D).
const path=require('node:path'),assert=require('node:assert/strict')
let pw;try{pw=require('playwright-core')}catch{pw=require('../../Ridge3D/node_modules/playwright-core')}
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
 try{
  const p=await b.newPage({viewport:{width:1100,height:700}})
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   window.nodes=[]
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...a){if(this.context instanceof AudioContext)window.nodes.push(this);return start.apply(this,a)}
  })
  await p.goto(require('node:url').pathToFileURL(path.resolve(__dirname,'../index.html')).href)
  await p.click('canvas')
  await p.waitForFunction(()=>nodes.filter(n=>n.loop).length>=23,null,{timeout:20000})
  const info=await p.evaluate(()=>({loops:nodes.filter(n=>n.loop).length,shots:nodes.filter(n=>!n.loop).length,
   durations:nodes.filter(n=>n.loop).map(n=>+n.buffer.duration.toFixed(2))}))
  console.log('sources',info)
  assert(info.loops===23,'16 engine + soft idle + 4 road + wind + squeal loops')
  assert(info.shots>=1,'engine start one-shot played')
  await p.waitForTimeout(2500)
  const engineRates=()=>p.evaluate(()=>nodes.filter(n=>n.loop).slice(0,16).map(n=>+n.playbackRate.value.toFixed(3)))
  const idle=await engineRates();console.log('idle rates',idle)
  await p.keyboard.down('s');await p.keyboard.press('4');await p.keyboard.up('s')
  await p.keyboard.down('w');await p.waitForTimeout(2500)
  const rev=await engineRates();console.log('throttle rates',rev)
  assert(rev[0]>idle[0]*1.3,'idle layer pitches up with rpm')
  await p.keyboard.up('w');await p.keyboard.down('s');await p.waitForTimeout(2500);await p.keyboard.up('s')
  const back=await engineRates();console.log('released rates',back)
  assert(back[0]<rev[0],'pitch falls when the throttle is released')
  assert.deepEqual(errors,[])
  // The engine loops run in step: pitch times native rpm is the same for all of them.
  const native=Object.values(require('node:fs').readFileSync(path.resolve(__dirname,'../engine-loops.js'),'utf8').match(/:\[[\d.]+/g)).map(m=>+m.slice(2)).sort((a,b)=>a-b)
  let spread=9 // the pitches are read one by one while the rpm moves, so take the best of a few readings
  for(let k=0;k<6;k++){const v=(await engineRates()).map((r,i)=>r*native[i]);spread=Math.min(spread,Math.max(...v)/Math.min(...v));await p.waitForTimeout(150)}
  assert(spread<1.02,'loops share one rpm, spread '+spread)
  console.log('Audio OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
