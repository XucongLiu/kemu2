// Drives the whole rally stage with the autopilot in capture mode (simulated time, no waiting),
// prints progress, splits and problems, and saves one screenshot per season zone.
// Run: node tests/rally-check.cjs
const path=require('node:path'),fs=require('node:fs'),url=require('node:url'),assert=require('node:assert/strict')
let pw;try{pw=require('playwright-core')}catch{pw=require('../../Ridge3D/node_modules/playwright-core')}
const out=path.resolve(__dirname,'../docs/screenshots');fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
 const errors=[]
 try{
  const p=await b.newPage({viewport:{width:1280,height:720}})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||/rally stage/.test(m.text()))console.log('console:',m.text())})
  await p.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href+'?track=rally&auto&capture&cam=1')
  await p.waitForFunction(()=>window.kemu?.world,null,{timeout:60000})
  const L=await p.evaluate(()=>kemu.world.length)
  let last=-1,maxLat=0,minKmh=1e9,stuck=0,prev=0
  for(let i=0;i<600;i++){
   // 10 s of simulated driving per call, 0.1 s per tick
   const r=await p.evaluate(()=>{let maxLat=0;for(let k=0;k<100;k++){kemu.tick(.1);maxLat=Math.max(maxLat,Math.abs(kemu.world.locate(kemu.state.x,kemu.state.z,kemu.lap.i).lateral))}
    return {d:kemu.lap.dist,t:kemu.lap.time,z:kemu.lap.zone,v:kemu.state.v*3.6,maxLat,hits:kemu.lap.hits,splits:kemu.lap.splits,done:document.getElementById('result').textContent}})
   maxLat=Math.max(maxLat,r.maxLat)
   console.log(`t=${r.t.toFixed(0)}s dist=${r.d.toFixed(0)}/${L.toFixed(0)} zone=${r.z} v=${r.v.toFixed(0)} km/h maxLat10s=${r.maxLat.toFixed(1)} hits=${r.hits}`)
   if(r.z!==last){last=r.z;await p.screenshot({path:path.join(out,'rally-zone'+r.z+'.png')})}
   stuck=r.d-prev<20?stuck+1:0;prev=r.d
   if(stuck>3){console.log('STUCK');await p.screenshot({path:path.join(out,'rally-stuck.png')});break}
   if(r.done){console.log('RESULT',r.done,'splits',r.splits.map(x=>x.toFixed(1)).join(' '),'hits',r.hits,'max lateral',maxLat.toFixed(1));break}
  }
  const fps=await p.evaluate(()=>{const t=performance.now();for(let i=0;i<30;i++)kemu.tick(1/30);return 30000/(performance.now()-t)})
  console.log('frames per second (simulate + render, 1280x720):',fps.toFixed(1))
 }finally{await b.close()}
 console.log('page errors',errors)
 assert.deepEqual(errors,[])
})().catch(e=>{console.error(e);process.exit(1)})
