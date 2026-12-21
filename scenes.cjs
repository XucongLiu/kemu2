const fs=require('fs'),{chromium}=require('../Ridge3D/node_modules/playwright-core'),esbuild=require('../Ridge3D/node_modules/esbuild')
const js=esbuild.buildSync({bundle:true,write:false,nodePaths:[require('path').resolve('../Ridge3D/node_modules')],stdin:{contents:fs.readFileSync('main.js','utf8')+`
window.sceneCheck={
 info:()=>({sound:audio.channels.map(c=>{let b=c.source.buffer,data=b.getChannelData(0),n=Math.round(b.sampleRate*.25),r=[];for(let i=0;i<data.length-n;i+=n){let s=0;for(let j=i;j<i+n;j++)s+=data[j]*data[j];r.push(Math.round(1000*Math.sqrt(s/n)))}return r}),leaves:ground.leaves.count,marks:ground.marks.count}),
 travel:()=>{
   const drive=n=>{for(let i=0;i<n;i++){step(.01);ground.update(.01,state,tireSlip())}}
   const coords=ground.leaves.instanceMatrix.array.slice()
   gear='R';state.v=-1.3;steer=0;drive(300)
   if(ground.marks.count)throw Error('marks at idle creep')
   if(!ground.leaves.instanceMatrix.array.some((v,i)=>v!==coords[i]))throw Error('no leaf interaction')
   gear='D';state.v=5;steer=0;brake=1;drive(65)
   const stopping=ground.marks.count
   if(!stopping)throw Error('no emergency brake marks')
   ground.clear();gear='D';brake=0;state.v=5;state.wheel=steer=1;drive(66)
   if(!ground.marks.count)throw Error('no sharp-turn marks')
   return {stopping,turn:ground.marks.count,leaves:true}
  },
 over:()=>{mode=2;cam.up.set(0,0,-1);cam.position.set(-5,94,-10);cam.lookAt(-5,0,-10);cam.near=1.2;cam.fov=45;cam.updateProjectionMatrix();renderer.setViewport(0,0,innerWidth,innerHeight);scene.fog=null;renderer.render(scene,cam);paused=true;return canvas.toDataURL('image/png')},
 pick:(n,late)=>{season=n;night=late;ground.setSeason(n);climate()},
 aim:()=>{mode=1;orbit=.51;orbitY=2.65},
 side:()=>{mode=1;orbit=2.68;orbitY=1.44}
}
`,resolveDir:process.cwd()}}).outputFiles[0].text
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1280,height:760}})
 await p.route('**/sim.js*',r=>r.fulfill({contentType:'text/javascript',body:js}))
 p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,450))})
 await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href)
 async function shot(n){await p.waitForTimeout(360);await p.screenshot({path:n+'.png',timeout:20000})}
 await p.selectOption('#track',{index:1})
 await p.click('canvas');await shot('full')
 await p.evaluate(()=>sceneCheck.aim());await shot('sun')
 await p.evaluate(()=>sceneCheck.pick(2,false));await shot('leaves')
 console.log(await p.evaluate(()=>sceneCheck.info()));console.log(await p.evaluate(()=>sceneCheck.travel()))
 await shot('tracks')
 await p.keyboard.press('r')
 await p.evaluate(()=>sceneCheck.pick(1,false));await shot('summer')
 await p.evaluate(()=>sceneCheck.pick(3,false));await shot('snow')
 await p.evaluate(()=>sceneCheck.pick(0,true));await shot('dark')
 await p.evaluate(()=>sceneCheck.side());await shot('lights')
 await p.evaluate(()=>sceneCheck.pick(3,true));await p.keyboard.press('c');await p.keyboard.press('c');await shot('cockpitNight')
 await p.evaluate(()=>sceneCheck.pick(3,false));await p.waitForTimeout(430)
 const uri=await p.evaluate(()=>sceneCheck.over())
 fs.writeFileSync('over.png',Buffer.from(uri.split(',')[1],'base64'))
 }finally{await b.close()}
})()
