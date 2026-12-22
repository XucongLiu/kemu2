// Headless numerical regression. A scoring lap cannot rely on the demo driver's rescue.
const path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict')
let pw;try{pw=require('playwright-core')}catch{pw=require('../../Ridge3D/node_modules/playwright-core')}
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
 const errors=[]
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}})
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
  const file=path.resolve(__dirname,'../index.html')
  await p.goto(url.pathToFileURL(file).href+'?capture')
  await p.waitForFunction(()=>window.kemu,null,{timeout:10000})
  const lengths=new Set()
  for(let i=0;i<8;i++){
   const r=await p.evaluate(biome=>{
    kemu.play({kind:'rally',license:'C2',demo:true,biome})
    kemu.mode=4;kemu.tick(.016)
    const w=kemu.world,L=w.length
    let lateral=0,stuck=0,maxS=0
    for(let n=0;n<24000&&kemu.lap.dist<L;n++){
     kemu.tick(1/30,false)
     const lat=Math.abs(w.locate(kemu.state.x,kemu.state.z,kemu.lap.i).lateral)
     if(lat>lateral){lateral=lat;maxS=kemu.lap.s}
     if(kemu.state.v<.5&&kemu.lap.time>2)stuck++
    }
    const l=kemu.lap
    return {biome,L:Math.round(L),time:+l.time.toFixed(2),splits:l.splits.length,hits:l.hits,stuck,lateral:+lateral.toFixed(2),maxS:Math.round(maxS),complete:l.dist>=L}
   },i)
   console.log(JSON.stringify(r));lengths.add(r.L)
   if(!r.complete||r.splits!==3||r.hits||r.stuck)errors.push('route '+i)
  }
  assert.equal(lengths.size,8)
 }finally{await b.close()}
 assert.deepEqual(errors,[])
})().catch(e=>{console.error(e);process.exit(1)})
