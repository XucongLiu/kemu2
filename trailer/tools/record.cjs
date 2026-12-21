// Records trailer shots from the game frame by frame (deterministic, 30 fps) and the telemetry
// the audio mixer needs. Usage: node trailer/tools/record.cjs [landscape|portrait] [shot ...]
// Output: trailer/capture/<orientation>/<shot>/%04d.jpg and <shot>.json
const path=require('node:path'),fs=require('node:fs'),url=require('node:url')
let pw;try{pw=require('playwright-core')}catch{pw=require('../../../Ridge3D/node_modules/playwright-core')}
const orient=process.argv[2]||'landscape',only=process.argv.slice(3)
const size=orient==='portrait'?{width:1080,height:1920}:{width:1920,height:1080}
const root=path.resolve(__dirname,'../..'),out=path.join(root,'trailer/capture',orient)
const FPS=30
// Each shot: set-up in the page, then frames to record. Warm-up frames run first so the car is
// already at speed and the camera settled. s = distance along the 8.19 km stage.
const shots={
 yard:{hud:true,warm:20,frames:150,setup:`kemu.yard(0,'R');kemu.mode=0;kemu.look=-.25;kemu.drive=s=>({gas:0,brake:0,steer:-.55})`},
 // The cabin's mirrors do not fit a tall frame, so the phone cut watches the car back in from the front.
 yardtall:{hud:true,warm:20,frames:150,setup:`kemu.yard(0,'R');kemu.mode=1;kemu.orbit=Math.PI-.5;kemu.drive=s=>({gas:0,brake:0,steer:-.55})`},
 springcab:{hud:true,warm:45,frames:100,setup:`kemu.rally=true;kemu.mode=0;kemu.look=0;kemu.place(560,26)`},
 spring:{warm:60,frames:60,setup:`kemu.rally=true;kemu.mode=1;kemu.place(1150,24)`},
 lake:{warm:10,frames:100,setup:`kemu.rally=true;kemu.place(1990,24)`,after:`kemu.shoot(48,11,2.2)`},
 rain:{warm:60,frames:100,setup:`kemu.rally=true;kemu.mode=1;kemu.place(3250,22)`},
 gravel:{warm:60,frames:100,setup:`kemu.rally=true;kemu.mode=1;kemu.place(3800,20)`},
 forest:{warm:10,frames:60,setup:`kemu.rally=true;kemu.place(4600,20)`,after:`kemu.shoot(34,-9,1.6)`},
 snow:{warm:60,frames:100,setup:`kemu.rally=true;kemu.night=true;kemu.mode=1;kemu.place(6010,15)`},
 pass:{warm:10,frames:60,setup:`kemu.rally=true;kemu.night=false;kemu.place(7050,16)`,after:`kemu.shoot(30,12,2.2)`},
 hairpin:{warm:40,frames:100,setup:`kemu.rally=true;kemu.night=false;kemu.mode=1;kemu.orbit=.2;kemu.orbitY=8;kemu.place(6700,12)`},
 finale:{warm:10,frames:260,setup:`kemu.rally=true;kemu.night=false;kemu.place(8120,16)`,after:`kemu.shoot(50,8,2.4,true)`},
 finish:{warm:20,frames:110,setup:`kemu.rally=true;kemu.night=false;kemu.mode=1;kemu.place(8150,16)`},
}
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--disable-gpu-vsync']})
 try{
  const p=await b.newPage({viewport:size,deviceScaleFactor:1})
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.goto(url.pathToFileURL(path.join(root,'index.html')).href+'?capture&auto&track=rally')
  await p.waitForFunction(()=>window.kemu?.world,null,{timeout:60000})
  await p.addStyleTag({content:'body.minimal #toast{visibility:hidden}'})
  for(const name of only.length?only:Object.keys(shots).filter(n=>orient==='portrait'||n!=='yardtall')){
   const shot=shots[name],dir=path.join(out,name)
   fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true})
   await p.evaluate(h=>document.body.classList.toggle('minimal',!h),!!shot.hud)
   await p.evaluate(()=>{kemu.orbit=.43;kemu.orbitY=2.23})
   await p.evaluate(shot.setup)
   await p.evaluate(n=>{for(let i=0;i<n;i++)kemu.tick(1/30)},shot.warm)
   if(shot.after)console.log(name,'clear view',await p.evaluate(shot.after))
   const log=[],t0=Date.now()
   for(let i=0;i<shot.frames;i++){
    log.push(await p.evaluate(()=>kemu.tick(1/30)))
    await p.screenshot({path:path.join(dir,String(i).padStart(4,'0')+'.jpg'),type:'jpeg',quality:92})
   }
   fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(log))
   const lap=await p.evaluate(()=>({s:kemu.lap.s,kmh:kemu.state.v*3.6,lat:kemu.world.locate(kemu.state.x,kemu.state.z,kemu.lap.i).lateral}))
   console.log(name,shot.frames,'frames',((Date.now()-t0)/shot.frames).toFixed(0)+' ms/frame','end',JSON.stringify(lap))
  }
  if(errors.length)console.log('page errors',errors)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
