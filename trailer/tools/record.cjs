// Records trailer shots from the game frame by frame (deterministic, 30 fps) and the telemetry
// the audio mixer needs. Usage: node trailer/tools/record.cjs [landscape|portrait] [shot ...]
// Output: trailer/capture/<orientation>/<shot>/%04d.jpg and <shot>.json
const path=require('node:path'),fs=require('node:fs'),url=require('node:url')
let pw;try{pw=require('playwright-core')}catch{pw=require('../../../Ridge3D/node_modules/playwright-core')}
const orient=process.argv[2]||'landscape',only=process.argv.slice(3)
const size=orient==='portrait'?{width:1080,height:1920}:{width:1920,height:1080}
const root=path.resolve(__dirname,'../..'),out=path.join(root,'trailer/capture',orient)
if(!['portrait','landscape'].includes(orient))throw Error('Invalid orientation')
const FPS=30
// Each shot: set-up in the page, then frames to record. Warm-up frames run first so the car is
// already at speed and the camera settled. The film visits all eight standalone circuits.
function race(biome,at,speed,mode=4){
 return 'kemu.chooseBiome('+biome+');kemu.rally=true;kemu.auto=true;kemu.mode='+mode+';kemu.look=0;kemu.place(kemu.world.length*'+at+','+speed+')'
}
// Verify a corridor along the road, not just the first frame of a tracking shot.
function roadside(ahead,hold=false){
 for(const h of [2.4,3.8,5.6,7.5,10]){
  for(const sd of [7.2,-7.2,5.5,-5.5,3.5,-3.5,1.8]){
   if(kemu.shoot(ahead,sd,h,hold))return {ahead,side:sd,h}
  }
 }
 throw Error('No clear roadside position at '+kemu.lap.s)
}
const shots={
 yard:{hud:true,warm:20,frames:150,setup:`kemu.yard(0,'R');kemu.mode=0;kemu.look=-.25;kemu.drive=s=>({gas:0,brake:0,steer:-.55})`},
 // The cabin's mirrors do not fit a tall frame, so the phone cut watches the car back in from the front.
 yardtall:{hud:true,warm:20,frames:150,setup:`kemu.yard(0,'R');kemu.mode=1;kemu.orbit=Math.PI-.5;kemu.drive=s=>({gas:0,brake:0,steer:-.55})`},
 springcab:{hud:true,warm:35,frames:100,setup:race(7,.09,21,0)},
 spring:{warm:30,frames:60,setup:race(7,.41,23)},
 lake:{warm:12,frames:100,setup:race(6,.22,20),roadside:43},
 rain:{warm:35,frames:100,setup:race(5,.44,20)},
 gravel:{warm:34,frames:100,setup:race(0,.27,20,1)},
 forest:{warm:12,frames:60,setup:race(2,.52,16),roadside:31},
 snow:{warm:32,frames:100,setup:race(4,.31,14)},
 pass:{warm:12,frames:60,setup:race(1,.48,18),roadside:36},
 hairpin:{warm:34,frames:100,setup:race(3,.72,18,1)+';kemu.orbit=.2;kemu.orbitY=6.8'},
 finale:{warm:0,frames:260,setup:race(3,.96,16)},

}
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--disable-gpu-vsync']})
 try{
  const p=await b.newPage({viewport:size,deviceScaleFactor:1})
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await p.goto(url.pathToFileURL(path.join(root,'index.html')).href+'?capture&auto&track=rally')
  await p.waitForFunction(()=>window.kemu?.world,null,{timeout:60000})
  await p.addStyleTag({content:'body.minimal #toast{visibility:hidden}'})
  for(const name of only.length?only:Object.keys(shots).filter(n=>n!==(orient==='portrait'?'yard':'yardtall'))){
   const shot=shots[name],dir=path.join(out,name)
   if(!shot)throw Error('Unknown shot '+name)
   fs.mkdirSync(dir,{recursive:true})
   await p.evaluate(h=>document.body.classList.toggle('minimal',!h),!!shot.hud)
   await p.evaluate(()=>{kemu.orbit=.43;kemu.orbitY=2.23})
   await p.evaluate(shot.setup)
   await p.evaluate(n=>{for(let i=0;i<n;i++)kemu.tick(1/30)},shot.warm)
   if(name==='finale'){
    // The musical hit is at 29.68s. Solve for the launch distance with the actual grip and car.
    const arrival=await p.evaluate(()=>{
     const L=kemu.world.length,k=139
     let run=89
     for(let i=0;i<5;i++){
      kemu.place(L-run,16)
      for(let j=0;j<k;j++)kemu.tick(1/30,false)
      run+=kemu.lap.dist-L
     }
     kemu.place(L-run,16)
     return run
    })
    shot.roadside=arrival+4
   }
   if(shot.roadside){
    const camera=await p.evaluate('('+roadside.toString()+')('+shot.roadside+','+(name==='finale')+')')
    console.log(name,'clear view true',camera)
   }
   if(name==='hairpin'&&orient==='landscape'){
    const track=await p.evaluate(()=>{
     const w=kemu.world,pts=[]
     for(let i=0;i<w.length;i+=9)pts.push([...w.pose(i).slice(0,2).map(p=>+p.toFixed(1)),i])
     return {pts,zoneStarts:Array.from(w.zoneStarts),length:w.length}
    })
    fs.writeFileSync(path.join(__dirname,'track.json'),JSON.stringify(track))
   }
   const log=[],t0=Date.now()
   for(let i=0;i<shot.frames;i++){
    log.push(await p.evaluate(()=>kemu.tick(1/30)))
    await p.screenshot({path:path.join(dir,String(i).padStart(4,'0')+'.jpg'),type:'jpeg',quality:92})
   }
   if(name==='finale'){
    const hit=log.findIndex((f,i)=>i>0&&f.s<log[i-1].s-100)
    console.log('Finish line crossing frame',hit)
    if(Math.abs(hit-139)>4)throw Error('Finale fell out of sync')
   }
   fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(log))
   const lap=await p.evaluate(()=>({s:kemu.lap.s,kmh:kemu.state.v*3.6,lat:kemu.world.locate(kemu.state.x,kemu.state.z,kemu.lap.i).lateral}))
   console.log(name,shot.frames,'frames',((Date.now()-t0)/shot.frames).toFixed(0)+' ms/frame','end',JSON.stringify(lap))
  }
  if(errors.length)throw Error('page errors '+errors.join('; '))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
