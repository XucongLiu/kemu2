// The door mirrors as a sight, the creep slider, and the task card high in the middle.
// A student who only turns when the lower edge of the left mirror meets the control line has to park without a fault.
//   node tests/mirror-check.cjs [picture folder]   (playwright-core on NODE_PATH)
const path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict')
const pw=require('playwright-core'),shots=process.argv[2]
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
 const errors=[]
 try{
  const p=await b.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  await p.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href+'?capture')
  await p.waitForFunction(()=>window.kemu)
  const play=(cfg,teach)=>p.evaluate(([cfg,teach])=>{kemu.drive=null;kemu.setTeach(teach);kemu.play(cfg);kemu.tick(1/60)},[cfg,!!teach])
  const shot=async n=>{if(shots)await p.screenshot({path:path.join(shots,n+'.png')})}
  const yard=(item,license='C2',mode='single')=>({kind:'yard',license,mode,item})

  // 1. The slider sets the speed the car really settles at, in both gears and both cars, and C1 does not stall.
  for(const license of ['C2','C1'])for(const kmh of [1,2.5,4.6,6])for(const gear of ['R','D']){
   await play(yard(1,license))
   const r=await p.evaluate(([license,kmh,gear])=>{
    kemu.creep.set(kmh);const tap=k=>{dispatchEvent(new KeyboardEvent('keydown',{key:k}));dispatchEvent(new KeyboardEvent('keyup',{key:k}))}
    const manual=license==='C1',run=(s,o)=>{kemu.drive=()=>o;for(let i=0;i<s*60;i++)kemu.tick(1/60,false)}
    if(manual)dispatchEvent(new KeyboardEvent('keydown',{key:'Shift'}));run(1,{brake:1,gas:0});tap(manual?gear==='R'?'b':'1':gear==='R'?'2':'4');run(.2,{brake:1,gas:0})
    if(manual)dispatchEvent(new KeyboardEvent('keyup',{key:'Shift'}));run(6,{brake:0,gas:0})
    const v=Math.abs(kemu.state.v)*3.6;kemu.drive=null;return {v,faults:kemu.faults,label:document.querySelector('#creep b').textContent}
   },[license,kmh,gear])
   assert(Math.abs(r.v-kmh)<.1,`${license} ${gear} at ${kmh}: ${r.v}`);assert(!r.faults.some(f=>f.includes('熄火')),'stalled at '+kmh)
  }
  // 2. Slow creeping still climbs the ramp.
  await play(yard(4))
  const climb=await p.evaluate(()=>{
   kemu.creep.set(1);kemu.state.z=-8;const tap=k=>dispatchEvent(new KeyboardEvent('keydown',{key:k}))
   const run=(s,o)=>{kemu.drive=()=>o;for(let i=0;i<s*60;i++)kemu.tick(1/60,false)}
   run(.5,{brake:1,gas:0});tap('4');run(.3,{brake:1,gas:0});const z=kemu.state.z;run(2,{brake:0,gas:0});kemu.drive=null;return z-kemu.state.z
  })
  assert(climb>.1,'climbs at the slowest creep '+climb)

  // 3. The lower edge of the left mirror: the white line shows below it before the turning point and is covered after it.
  const under=async ahead=>{
   await play(yard(0))
   await p.evaluate(d=>{kemu.mode=0;kemu.state.x=7.9035-d;for(let i=0;i<4;i++)kemu.tick(1/60)},ahead)
   const [x,y,w,h]=await p.evaluate(()=>kemu.mirrors[0]);await shot('mirror-'+ahead)
   // A strip below the end of the housing nearest the car, where the lane still shows: how many of its rows are painted white.
   const png=await p.screenshot({clip:{x:x+w*.86,y:y+h+5,width:w*.1,height:26}})
   return p.evaluate(async src=>{
    const im=new Image();im.src=src;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0)
    const d=g.getImageData(0,0,c.width,c.height).data;let rows=0
    for(let y=0;y<c.height;y++){let n=0;for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(Math.min(d[i],d[i+1],d[i+2])>205)n++}if(n>c.width*.6)rows++}
    return rows
   },'data:image/png;base64,'+png.toString('base64'))
  }
  const seen=[];for(const d of [1.9,2,2.35])seen.push(await under(d))
  assert(seen[0]>3&&seen[1]>3,'the line shows below the mirror '+seen);assert.equal(seen[2],0,'and is covered after the turning point '+seen)

  // 4. Parking on that rule alone: no gas, no brake before the end, full lock when the edge meets the line.
  for(const kmh of [1.6,2,2.5]){
   await play(yard(0))
   const r=await p.evaluate(kmh=>{
    kemu.creep.set(kmh);const tap=k=>{dispatchEvent(new KeyboardEvent('keydown',{key:k}));dispatchEvent(new KeyboardEvent('keyup',{key:k}))}
    let full=false,t=0
    for(;t<90&&!kemu.phase&&kemu.score===100;t+=1/60){
     const s=kemu.state,a=Math.abs(s.a),back=kemu.gear==='R'
     if(!back&&t>.3)tap('2')
     if(7.9035-s.x>=2.1)full=true
     kemu.drive=()=>({gas:0,brake:!back||s.z>2.55?1:0,steer:full&&a>.07?-1:0});kemu.tick(1/60,false)
    }
    kemu.drive=null;return {phase:kemu.phase,score:kemu.score,x:kemu.state.x,seconds:Math.round(t)}
   },kmh)
   console.log(kmh+' km/h:',JSON.stringify(r));assert(r.phase===1&&r.score===100,'parked by the mirror at '+kmh+' km/h')
  }

  // 5. The task card and the lost points stand high in the middle; nothing covers the mirror, its line, or each other.
  const layout=[]
  for(const [w,h] of [[1920,1080],[1600,900],[1366,650],[1280,720],[1100,760]])for(const mode of [0,4])for(const teach of [false,true])for(const kind of ['single','full']){
   await p.setViewportSize({width:w,height:h});await play(yard(0,'C2',kind),teach)
   const r=await p.evaluate(m=>{
    kemu.mode=m;for(let i=0;i<4;i++)kemu.tick(1/60);kemu.penalty('中途停车',5);kemu.tick(1/60)
    const box=q=>{const e=document.querySelector(q),r=e?.getBoundingClientRect();return r?.width&&getComputedStyle(e).visibility!=='hidden'?[r.left,r.top,r.right,r.bottom]:null}
    const all=Object.fromEntries(['#guide','#deductions','#creep','#drive','#steerArc','#lesson','#map','#topLeft'].map(q=>[q,box(q)]))
    if(!m){const g=kemu.mirrors;for(const [i,n] of [[0,'left mirror'],[1,'centre mirror']])if(g[i])all[n]=[g[i][0],g[i][1],g[i][0]+g[i][2],g[i][1]+g[i][3]+(i?0:h0())]}
    function h0(){return innerHeight*.045}
    const names=Object.keys(all).filter(k=>all[k]),hits=[]
    for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++){const a=all[names[i]],b=all[names[j]];if(Math.min(a[2],b[2])-Math.max(a[0],b[0])>1&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>1)hits.push(names[i]+' / '+names[j])}
    return {hits,guide:all['#guide'],lost:all['#deductions'],mirror:kemu.mirrors[0],log:document.getElementById('log').textContent}
   },mode)
   const name=`${w}x${h} view ${mode}${teach?' lesson':''} ${kind}`;await shot('card '+name)
   if(r.hits.length)layout.push(name+': '+r.hits.join(', '))
   assert(r.guide&&r.guide[3]<h*.5&&r.log.includes('5'),'card in the upper half '+name);assert(r.lost&&r.lost[3]<h*.6&&Math.abs((r.lost[0]+r.lost[2])/2-w/2)<2,'lost points in the middle '+name)
   if(!mode)assert(r.mirror[1]>h*.5,'the mirror on the door is in view '+name)
  }
  assert.deepEqual(layout,[])

  // 6. The slider with a real mouse; the keys go on driving; the value is kept.
  await p.setViewportSize({width:1280,height:720});await play(yard(0))
  const s=await p.locator('#creep input').boundingBox();await p.mouse.click(s.x+s.width*.25,s.y+s.height/2);await p.evaluate(()=>kemu.tick(1/60))
  const kmh=await p.evaluate(()=>kemu.creep.kmh);assert(kmh>1.8&&kmh<2.7,'a click a quarter along '+kmh);await p.keyboard.press('ArrowRight')
  assert.deepEqual(await p.evaluate(()=>[kemu.creep.kmh,document.activeElement===document.body]),[kmh,true])
  await p.reload();await p.waitForFunction(()=>window.kemu);assert.equal(await p.evaluate(()=>kemu.creep.kmh),kmh)
  await p.evaluate(()=>{kemu.play({kind:'road',license:'C2'});kemu.tick(1/60)});assert.equal(await p.locator('#creep').isVisible(),false,'not on the road test')
  assert.deepEqual(errors,[]);console.log('mirrors ok')
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exit(1)})
