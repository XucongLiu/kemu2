// Teaching mode in the real page: a student who only follows the prompts must finish every exercise with 100 points,
// with the keys of the prompt, one exercise at a time and through the full course.
//   node tests/lesson-page.cjs   (playwright-core on NODE_PATH)
const path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict')
const pw=require('playwright-core')
// Runs in the page. Drives until done, at most `limit` seconds.
function student({limit,words}){
 const L=()=>kemu.lesson,key=(k,on)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k,bubbles:true}))
 const S=window.student??={seen:[],told:0,last:'',wait:0,shift:false}
 const press=k=>{key(k,true);key(k,false)}
 const clutch=on=>{if(on!==S.shift){key('Shift',on);S.shift=on}}
 const manual=kemu.manual,DT=1/60
 for(let t=0;t<limit;t+=DT){
  const c=L(),s=kemu.state,v=s.v
  if(kemu.done)return {end:'done',score:kemu.score,faults:kemu.faults,seen:S.seen}
  if(!c){kemu.drive=()=>({gas:0,brake:1,steer:0});clutch(manual);kemu.tick(DT,false);continue}
  const told=c.key+!!c.hold+c.leg
  if(told!==S.last){S.last=told;S.wait=.25;S.seen.push(c.hold?'('+c.hold+')':c.kind)}
  S.wait-=DT
  const ready=S.wait<=0,say=c.hold||c.kind
  if(c.words.zh.includes(c.next?.zh??'\0'))return {end:'the next action is shown as the present one',seen:S.seen}
  if(ready){
   if(say==='left')S.told=1;else if(say==='right')S.told=-1;else if(say==='straight')S.told=0
   else if(/Some|follow|creep|drive/.test(say))S.told=c.want
  }
  const aim=words?S.told:c.want||0
  const steer=Math.abs(aim-s.wheel)<.02?s.wheel:Math.max(-1,Math.min(1,aim))
  // Only the big words count: `kind` may already be the next step.
  const does=c.key,moving=!/^(gear|signal[LR]|handbrake|stop)/.test(does)&&!(!c.hold&&c.cue==null&&/left|right|straight/.test(does))
  const creep=does==='creep',goal=moving?(c.dir<0?.8:1.1):0,hill=does==='release'||kemu.item===4&&manual
  let gas=0,brake=goal&&Math.abs(v)<goal?0:1
  if(creep){gas=manual&&v<.43?.22:0;brake=Math.max(0,Math.min(1,(v-.44)*2.5))}
  else if(hill&&goal){gas=Math.abs(v)<1.6?1:0;brake=Math.abs(v)>1.8?1:0}
  if(ready){
   if(does.startsWith('gear')){brake=1;if(Math.abs(v)<.01&&(!manual||s.c>.8))press(does==='gearR'?manual?'b':'2':does==='gear2'?'2':manual?'1':'4')}
   if(does==='signalL'&&kemu.signal!==1)press('q')
   if(does==='signalR'&&kemu.signal!==-1)press('e')
   if(does==='signalOff'&&kemu.signal)press(kemu.signal===1?'q':'e')
   if(does==='handbrake'&&!kemu.park)press(' ')
   if(does==='release'&&kemu.park&&s.c<.45)press(' ')
  }
  if(manual)clutch(!goal)
  kemu.drive=()=>({gas,brake,steer})
  kemu.tick(DT,false)
 }
 const c=L()
 return {end:'time',item:kemu.item,phase:kemu.phase,score:kemu.score,faults:kemu.faults,seen:S.seen.slice(-12),kind:c?.kind,cue:c?.cue,v:kemu.state.v,x:kemu.state.x,z:kemu.state.z}
}
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
 const errors=[]
 try{
  const p=await b.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  await p.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href+'?capture')
  await p.waitForFunction(()=>window.kemu)
  const play=cfg=>p.evaluate(cfg=>{window.student=null;kemu.setTeach(true);kemu.play({kind:'yard',...cfg});kemu.tick(1/60)},cfg)
  const drive=o=>p.evaluate(student,{limit:240,...o})
  const bad=[]
  for(const license of ['C2','C1'])for(const words of [false,true]){
   for(let item=0;item<5;item++){
    await play({license,mode:'single',item})
    const r=await drive({words}),ok=r.end==='done'&&r.score===100
    console.log(ok?'ok  ':'BAD ',license,words?'words':'marks','item',item,JSON.stringify(ok?r.seen.join(' '):r))
    if(!ok)bad.push([license,words,item])
   }
   await play({license,mode:'full'})
   const r=await drive({words,limit:500}),ok=r.end==='done'&&r.score===100
   console.log(ok?'ok  ':'BAD ',license,words?'words':'marks','full course',JSON.stringify(ok?r.score:r))
   if(!ok)bad.push([license,words,'full'])
  }
  // Not in the mock exam, and gone when switched off.
  await play({license:'C2',mode:'exam'});assert.equal(await p.evaluate(()=>!!kemu.lesson),false,'no prompts in the mock exam')
  await play({license:'C2',mode:'single',item:2});assert.equal(await p.evaluate(()=>!!kemu.lesson),true)
  await p.evaluate(()=>{kemu.setTeach(false);kemu.tick(1/60)});assert.equal(await p.evaluate(()=>!!kemu.lesson),false,'switched off')
  assert.deepEqual(errors,[]);assert.deepEqual(bad,[])
  console.log('Lessons OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exit(1)})
