import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lessons} from '../lesson.js'
import {chassis,dynamics} from '../dynamics.js'

const main=readFileSync(new URL('../main.js',import.meta.url),'utf8')
const layout=readFileSync(new URL('../layout.js',import.meta.url),'utf8')
const {abs,atan,cos,hypot,max,min,PI,sin}=Math
function take(source,pattern,name){
 const value=source.match(pattern)?.[1]
 assert(value,'Could not find '+name+' in the game source')
 return value
}
const block=name=>take(main,new RegExp('(^function '+name+'\\([^\\n]*\\)\\{\\r?\\n[\\s\\S]*?^\\})','m'),name+'()')
const constants=take(main,/^(const L=[^\r\n]*\bmaxSteer=[^\r\n]*)/m,'car dimensions')
const starts=take(main,/^const start=(\[\[.*\]\])/m,'entry poses')
const slopes=take(main,/^(const slope=.*\r?\nconst hill=.*\r?\nconst height=.*\r?\nconst surface=.*)/m,'hill height')
const rows=take(layout,/^export const layouts=(\[[\s\S]*?\])\.map/m,'layout table')
const route=Function('return '+take(layout,/^export const route=(\[.*\])/m,'route'))()
const layouts=Function('const H=Math.PI/2\nreturn '+rows)().map(([X,Z,a,b,c,d,yaw])=>{
 const det=a*d-b*c
 return {det,local:s=>({x:(s.x-X)*a+(s.z-Z)*c,z:(s.x-X)*b+(s.z-Z)*d,a:(s.a-yaw)*det,v:s.v}),
  world:(x,z,h)=>({x:X+a*x+b*z,z:Z+c*x+d*z,a:yaw+det*h})}
})
const entry=Function('PI','return '+starts)(PI)
const {wb,maxSteer,front,rear,half}=Function('atan',constants+'\nreturn {wb,maxSteer,front,rear,half}')(atan)
const makeJudge=Function('config','layouts','route',`
 const {sin,cos,hypot,abs,min,max,atan,atan2,PI}=Math
 const clamp=(x,l=-1,h=1)=>max(l,min(h,x)),white={},gold={},names=['Bay','Parallel','S-curve','Corner','Hill']
 const box=()=>({rotation:{}}),field={children:[]},signboard=()=>{},tr=x=>x,notice=()=>{},$=()=>({})
 const onRoad=false,rally=false,exam=true,keys=new Set(),block=false
 const {full,manual}=config
 let {item,state}=config
 let lines=[],stages=[],course=[],gear=state.v>0?(manual?'1':'D'):(manual?'N':'P')
 let signal=0,park=false,engine=true,clutch=0,brake=0
 let entering=false,done=false,score=100,phase=0,elapsed=0,started=false,wasMoving=false,stopTime=0,resultFn,guide
 const initial=item,errors=new Set(),faults=[]
 function penalty(msg,n){
  if(done||errors.has(msg))return
  errors.add(msg)
  faults.push(msg)
  score=max(0,score-n)
  if(score<80){
   done=true
   park=true
  }
 }
 function warn(){}
 ${constants}
 ${slopes}
 ${block('line')}
 ${take(main,/^(function path\([^\r\n]*)/m,'path()')}
 ${block('buildItem')}
 ${block('judge')}
 ${block('finish')}
 ${block('select')}
 buildItem()
 course[item]=lines
 return {st:()=>({gear,signal,park,engine,phase,score,faults,done:done||item!==initial}),
  step(dt,control){
   clutch=control.clutch
   brake=control.brake
   signal=control.signal
   park=control.park
   engine=control.engine
   if(control.shift)select(control.shift)
   if(dynamicsStep(dt,control)){
    engine=false
    penalty('熄火',10)
   }
   judge(dt)
  }}
 function dynamicsStep(dt,control){
  return config.dynamics(state,dt,{wb,maxSteer,rear,manual,gear,gas:control.gas,brake,clutch,
   steer:control.steer,pad:config.analog,park,engine,height,creep:config.creep})
 }
`)
const holdWords={
 left:['保持向左打满','Hold FULL LEFT'],right:['保持向右打满','Hold FULL RIGHT'],
 leftSome:['保持左转，对准标记','Keep turning left, on the mark'],
 rightSome:['保持右转，对准标记','Keep turning right, on the mark'],
 straight:['方向保持回正','Keep the wheel STRAIGHT'],follow:['方向对准标记','Keep the wheel on the mark']
}
function checkHold(q){
 if(!q.hold)return
 assert.deepEqual([q.words.zh,q.words.en],holdWords[q.hold])
 assert.equal(q.key,q.hold)
 assert.equal(q.now,false)
 if(q.cue!==undefined)assert(q.next?.zh.endsWith('米')&&q.next?.en.endsWith(' m'),'next action needs metres')
}
function checkTravel(){
 const lesson=lessons({wb,maxSteer,front,rear,half})
 const car={x:0,z:-rear,a:0,v:0,wheel:0,gear:'P',signal:0,park:false,c:0,engine:true,phase:0,analog:false}
 const path=[{x:0,z:0,yaw:0,k:0,s:0},{x:0,z:-8,yaw:0,k:0,s:8}]
 const tip={zh:'驶向下一项',en:'Drive to the next item'}
 assert.equal(lesson.current(),null)
 lesson.travel(path,tip)
 lesson.tick(1/60,car)
 assert.equal(lesson.current().key,'gearD')
 assert.deepEqual(lesson.current().path,path)
 car.gear='D'
 lesson.tick(1/60,car)
 assert.equal(lesson.current().key,'ahead')
 assert.deepEqual(lesson.current().tip,tip)
 car.v=2.61
 lesson.tick(1/60,car)
 const q=lesson.current()
 assert.equal(q.hold,'follow')
 checkHold(q)
 assert.equal(q.fast,true)
 assert.deepEqual(q.tip,{zh:'太快了，慢一点',en:'Too fast, slow down'})
 lesson.stop()
 assert.equal(lesson.current(),null)
 // A stalled engine comes before everything else.
 lesson.begin({item:2,manual:true})
 lesson.tick(1/60,{...car,x:0,z:6,v:0,engine:false})
 assert.equal(lesson.current().key,'ignition')
 lesson.tick(1/60,{...car,x:0,z:6,v:0,engine:true})
 assert.equal(lesson.current().key,'gearD')
 lesson.stop()
}
checkTravel()
const move=new Set(['ahead','back','drive','left','right','straight','leftSome','rightSome','follow','signalOff'])
const names=['bay','parallel','curve','corner','hill']
const at=(x,step)=>max(-step,min(step,x))
const verbose=process.argv.includes('--verbose')
const filter=process.argv.find(arg=>arg.startsWith('--only='))?.slice(7)
const timing={first:0,rest:0,plans:0}
function run(item,full,manual,{literal,analog,react,brisk,owner,creep}){
 const start=full&&item===1?[-13,-1.3,-PI/2]:entry[item]
 const frame=layouts[item],mirrored=full&&frame.det<0
 const v=full&&item===1?(owner?.6:1.10):0
 const state={...full?frame.world(...start):{x:start[0],z:start[1],a:start[2]},v,k:0,wheel:0,c:manual&&!v?1:0,chassis:chassis()}
 const game=makeJudge({item,state,full,manual,analog,dynamics,creep},layouts,route)
 const lesson=lessons({wb,maxSteer,front,rear,half}),memory=owner?{turn_t:1.9}:{}
 lesson.begin({item,full,manual,mirrored,memory})
 let q,path,leg=0,room=Infinity,seen='',acted='',due=0,goal=0,steer=0,braking=false,nextTick=0
 let releaseAt
 const control={brake:1,clutch:manual?1:0,signal:0,park:false,engine:true,gas:0,steer:0}
 const turns=[]
 for(let i=0;i<23000;i++){
  const t=i*.01,j=game.st(),p=full?frame.local(state):state
  if(j.done||j.score<100){
   if(verbose)console.log(' end',t.toFixed(2),p.x.toFixed(3),p.z.toFixed(3),p.a.toFixed(3),j.phase)
   if(j.done&&j.score===100&&item===1&&!full){
    const order=turns.join(' ').replace(/^straight /,'')
    if(order!=='right straight left straight right straight')return {ok:false,score:j.score,room,faults:['parallel steering order: '+order]}
   }
   if(j.done&&j.score===100&&item===3){
    lesson.tick(1/60,{...p,...j,c:state.c,wheel:state.wheel,analog})
    if(lesson.current()?.key!=='drive')return {ok:false,score:j.score,room,faults:['corner lesson did not end']}
   }
   if(j.done&&j.score===100&&item===0&&!Number.isFinite(memory.turn_t))return {ok:false,score:j.score,room,faults:['steering time was not saved']}
   return {ok:j.done&&j.score===100,score:j.score,room,faults:j.faults}
  }
  while(t+1e-8>=nextTick){
   const started=performance.now()
   lesson.tick(1/60,{...p,...j,c:state.c,wheel:state.wheel,analog})
   q=lesson.current()
   const took=performance.now()-started
   nextTick+=1/60
   if(path!==q.path){
    if(q.leg!==leg)timing.first=max(timing.first,took)
    else timing.rest=max(timing.rest,took)
    path=q.path
    leg=q.leg
    timing.plans++
   }
   room=min(room,q.room??Infinity)
   try{checkHold(q)}catch(e){return {ok:false,score:j.score,room,faults:[e.message.replaceAll('\n',' ')]}}
   if(q.key!==seen){
    seen=q.key
    due=t+react
    if(['left','right','straight'].includes(seen)&&turns.at(-1)!==seen)turns.push(seen)
    if(verbose)console.log(t.toFixed(2),q.leg,seen,'cue',q.cue?.toFixed(2),'pose',p.x.toFixed(3),p.z.toFixed(3),p.a.toFixed(3),'v',state.v.toFixed(2),'want',q.want.toFixed(2),'room',q.room?.toFixed(3))
   }
  }
  if(q.kind==='lost')return {ok:false,score:j.score,room,faults:['no plan']}
  if(t+1e-8>=due)acted=seen
  if(acted===seen){
   if(!literal)goal=q.want
   else if(acted==='left')goal=1
   else if(acted==='right')goal=-1
   else if(acted==='straight')goal=0
   else if(acted==='follow'||acted.endsWith('Some'))goal=q.want
  }
  // The hand moves the analog wheel, or taps the digital keys to hold a partial turn.
  if(analog)steer+=at(goal-steer,.02)
  else {
   const d=goal-state.wheel
   steer=abs(goal)<.014||abs(d)<.016?0:Math.sign(d)
   if(abs(goal)>.015&&abs(d)<.022&&abs(state.wheel)>.022)steer=Math.sign(state.wheel)
  }
  control.steer=steer
  control.shift=undefined
  control.park=j.park
  control.signal=j.signal
  control.engine=j.engine
  const releasing=acted==='release'
  if(releasing&&releaseAt===undefined)releaseAt=t
  const hill=item===4&&j.phase===2&&releaseAt!==undefined
  control.gas=hill?.68:0
  if(acted==='gearR'||acted==='gearD')control.shift=acted==='gearR'?'R':manual?'1':'D'
  if(acted==='signalL'||acted==='signalR'||acted==='signalOff')control.signal=acted==='signalL'?1:acted==='signalR'?-1:0
  if(acted==='handbrake')control.park=true
  if(releasing&&t-releaseAt>.39)control.park=false
  const stationaryAction=q.cue===undefined&&['straight','left','right','leftSome','rightSome'].includes(q.kind)&&!q.hold
  const rolling=(move.has(acted)||releasing)&&!(stationaryAction&&abs(state.v)<.055)
  const target=owner?.6:q.dir<0?.8:1.1
  if(abs(state.v)>target+.024)braking=true
  if(abs(state.v)<target-.085)braking=false
  control.brake=rolling?(brisk||hill?0:+braking):1
  const clutchBite=rolling?(hill?t-releaseAt<.15?.36:0:abs(state.v)<.32?.29:0):1
  control.clutch=manual?clutchBite:0
  game.step(.01,control)
 }
 const j=game.st()
 return {ok:false,score:j.score,room,faults:[...j.faults,`timed out at ${q?.leg}/${q?.key}, phase ${j.phase}`]}
}
const students=[]
for(const literal of [false,true])for(const analog of [false,true])for(const react of [.1,.25,.6])students.push({literal,analog,react})
students.push({literal:true,analog:false,react:.25,brisk:true},{literal:true,analog:false,react:.9,owner:true},{literal:true,analog:true,react:.25,creep:2/3.6})
let pass=0,failed=0
for(const full of [false,true])for(const manual of [false,true])for(let item=0;item<(manual?5:4);item++)for(const s of students){
 const name=[names[item],full?'full':'practice',manual?'C1':'C2',s.literal?'words':'want',s.analog?'analog':'keys',s.owner?'owner':s.creep?'slow creep':s.brisk?'brisk':s.react].join(' ')
 if(filter&&!name.includes(filter))continue
 try{
  const {ok,score,room,faults}=run(item,full,manual,s)
  if(ok)pass++
  else failed++
  console.log(`${ok?'PASS':'FAIL'} ${name} | score ${score} | room ${Number.isFinite(room)?room.toFixed(3)+' m':'n/a'} | ${faults.join(', ')||'none'}`)
 }catch(e){
  failed++
  console.log('FAIL '+name+' | score n/a | room n/a | '+e.message.replaceAll('\n',' '))
 }
}
assert(pass+failed>0,'No matching students')
console.log(`${pass} passed, ${failed} failed | ${timing.plans} plans | max first ${timing.first.toFixed(1)} ms, max replan ${timing.rest.toFixed(1)} ms`)
if(failed)process.exitCode=1

