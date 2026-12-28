import assert from 'node:assert/strict'
import {entry,front,half,layouts,makeJudge} from './judge.mjs'

const H=Math.PI/2,control=7.9035
const stop='中途停车',wheel='车轮压线',late='项目超时'
const early='倒车前两前轮未过控制线',route='未按规定路线行驶'
const missBay='倒库不入',missPark='停车后车身出线',touchSpace='车身触碰库位边线'
const first='未使用二挡及以上',lampOff='转弯后未关闭转向灯'
const offLine='停车未对准停车线',missHill='未定点停车',noBrake='未拉紧手刹'
const gap30='车身距右侧边线超过 30 厘米',gap50='车身距右侧边线超过 50 厘米'
const roll10='起步后溜超过 10 厘米',roll30='后溜超过 30 厘米',slowStart='起步超过 30 秒'
let count=0
function test(name,item,drive,want=[],options={}){
 try{
  const {full=false,score=100,exam=false}=options
  const [x,z,a]=entry[item]
  const state={...full?layouts[item].world(x,z,a):{x,z,a},v:0}
  const game=makeJudge({item,state,started:true,...options,exam})
  const put=(x,z,a,v,dt=.01,keys)=>game.pose(dt,{x,z,a,v},keys)
  drive(put,game.st,game.paint)
  assert.deepEqual(game.deductions(),want)
  assert.equal(game.st().score,Math.max(0,score-want.reduce((s,[,n])=>s+n,0)))
  count++
 }catch(error){throw new Error(name,{cause:error})}
}
function rule(name,item,fault,points,drive,options){
 test(name+' within limit',item,(p,st)=>drive(p,false,st),[],options)
 test(name+' deduction',item,(p,st)=>drive(p,true,st),[[fault,points]],options)
}

for(const full of [false,true]){
 const options={full},last=full?-1:1,side=full?'full ':'single '
 rule(side+'bay body',0,'车身出线',100,(p,bad)=>p(6,-6.7515+.075+half+(bad?-.001:.001),-H,-1),options)
 rule(side+'bay time',0,late,100,(p,bad)=>p(7,-4.4,-H,-1,bad?.02:.01),{...options,elapsed:209.99})
 for(const phase of [0,1,2,3]){
  const sign=phase===0?1:phase===3?last:-1
  rule(side+'bay stop phase '+phase,0,stop,5,(p,bad)=>{
   p(sign*4,-4.4,-sign*H,1)
   p(sign*4,-4.4,-sign*H,0,bad?2.01:2)
  },{...options,phase})
  test(side+'bay parked phase '+phase,0,p=>p(0,2.6,0,0,2.1),[],{...options,phase})
  if(phase%2===0){
   test(side+'bay waiting before reverse '+phase,0,p=>p(sign*7.9,-4.4,-sign*H,0,2.1),[],{...options,phase})
   rule(side+'bay forward after reverse '+phase,0,missBay,100,(p,bad)=>{
    p(sign*7.9,-4.4,-sign*H,-1)
    p(sign*5.89,-4.4,-sign*H,-1)
    p(sign*(bad?6.191:6.19),-4.4,-sign*H,1)
   },{...options,phase})
   test(side+'bay reverse distance '+phase,0,p=>{
    p(sign*7.9,-4.4,-sign*H,-1)
    p(sign*5.9,-4.4,-sign*H,-1)
    p(sign*6.22,-4.4,-sign*H,1)
   },[],{...options,phase})
  }else{
   rule(side+'wrong bay exit '+phase,0,route,100,(p,bad)=>{
    p(-sign*(control-front+(bad?.001:-.001)),-4.4,sign*H,1)
   },{...options,phase})
   for(const both of [false,true])test(side+'both front wheels phase '+phase+' '+both,0,(p,st)=>{
    const a=-sign*H+.1
    const x=sign*(control-1.354*Math.cos(.1)+.73*Math.sin(.1)+(both?.001:-.001))
    p(x,-4.4,a,1)
    if(phase===1)assert.equal(st().phase,both?2:1)
    else assert.equal(st().done,both)
   },[],{...options,phase})
  }
 }
 rule(side+'bay reversed before crossing',0,early,100,(p,bad)=>{
  p(-6.40,-4.4,H,1)
  p(bad?-6.249:-6.25,-4.4,H,-1)
 },{...options,phase:1})
 test(side+'bay reversed after crossing',0,(p,st)=>{
  p(-6.56,-4.4,H,1)
  p(-6.36,-4.4,H,-1)
  assert.equal(st().phase,2)
 },[],{...options,phase:1})
 for(const clear of [.29,.3])test(side+'bay repeated stop '+clear,0,p=>{
  p(3,-4.4,-H,0,2.01)
  p(3.1,-4.4,-H,1,clear)
  p(3.1,-4.4,-H,0,2.01)
 },clear===.3?[[stop,5],[stop,5]]:[[stop,5]],options)

 const signal=full?1:-1,lamp=full?'未开左转向灯':'未开右转向灯'
 rule(side+'corner wheels',3,wheel,100,(p,bad)=>{
  p(1.802-.75-.165+(bad?.001:-.001),6,0,1)
 },options)
 for(const wrong of [0,-signal])rule(side+'corner indicator '+wrong,3,lamp,10,(p,bad)=>{
  p(1,0,-1.2,1,.01,{signal:bad?wrong:signal})
 },options)
 rule(side+'corner cancel indicator',3,lampOff,10,(p,bad,st)=>{
  p(1,0,-1.2,1,.01,{signal})
  p(7.01,0,-H,1,.01,{signal:bad?signal:0})
  assert.equal(st().done,true)
 },options)
 rule(side+'corner stop',3,stop,5,(p,bad)=>{
  p(0,6,0,1)
  p(0,6,0,0,bad?2.01:2)
 },options)
 test(side+'corner repeated stop',3,p=>{
  p(0,6,0,0,2.01)
  p(0,5.7,0,1,.3)
  p(0,5.7,0,0,2.01)
 },[[stop,5],[stop,5]],options)
}

test('bay start pose',0,()=>{
 assert.deepEqual(entry[0],[7.9,-4.4,-H])
 assert.deepEqual(layouts[0].world(...entry[0]),{x:-37.95,z:-10.9,a:0})
})
function dashes(paint,match,long=.5){
 const lines=paint.filter(match)
 assert(lines.length>=3)
 assert(lines.every(p=>Math.abs(p.length-long)<.12))
}
test('bay dashes',0,(_,st,paint)=>{
 for(const x of [-control,control])dashes(paint,p=>p.c==='white'&&p.x===x&&p.z<0,.75)
 dashes(paint,p=>p.c==='white'&&p.z===0)
})
test('parallel mouth dashes',1,(_,st,paint)=>{
 dashes(paint,p=>p.c==='gold'&&p.z===0&&Math.abs(p.x)<3.87575)
})
test('hill dashes',4,(_,st,paint)=>{
 for(const z of [-6.2515,-7.2515])dashes(paint,p=>p.c==='white'&&p.z===z)
 dashes(paint,p=>p.c==='white'&&p.x===1.45&&p.z> -6.7515&&p.z< -1.7515)
})
rule('parallel lane wheels',1,wheel,10,(p,bad)=>{
 p(7,-.75-.165+(bad?.001:-.001),-H,1)
})
rule('full parallel lane wheels before reverse',1,wheel,10,(p,bad)=>{
 p(7,-.75-.165+(bad?.001:-.001),-H,1,.01,{gear:'D'})
},{full:true,started:false})
for(const clear of [.29,.3])test('parallel lane repeat '+clear,1,p=>{
 p(7,-.91,-H,1)
 p(7,-.92,-H,1,clear)
 p(7,-.91,-H,1)
},clear===.3?[[wheel,10],[wheel,10]]:[[wheel,10]])
for(const [x,z,dx,dz] of [[3.87575-front-.075,1.25,1,0],[-3.87575+front+.075,1.25,-1,0],[0,2.504-half-.075,0,1]]){
 rule('parallel space edge '+x,1,touchSpace,10,(p,bad)=>{
  const d=bad?.001:-.001
  p(x+d*dx,z+d*dz,-H,-1)
 })
}
test('parallel stationary body touch',1,p=>p(0,1.60,-H,0,2.1))
test('parallel body still touching during a pause',1,p=>{
 p(0,1.60,-H,-1)
 p(0,1.60,-H,0,.3)
 p(0,1.60,-H,-1)
},[[touchSpace,10]])
for(const clear of [.29,.3])test('parallel body repeat '+clear,1,p=>{
 p(0,1.60,-H,-1)
 p(0,1.56,-H,-1,clear)
 p(0,1.60,-H,-1)
},clear===.3?[[touchSpace,10],[touchSpace,10]]:[[touchSpace,10]])
rule('parallel failed parking',1,missPark,100,(p,bad)=>{
 p(7,-1.3,-H,-1)
 p(3.99,-1.3,-H,-1)
 p(3.99,-1.3,-H,0)
 p(bad?4.291:4.29,-1.3,-H,1)
})
test('parallel forward after 3 m reverse',1,p=>{
 p(7,-1.3,-H,-1)
 p(4,-1.3,-H,-1)
 p(4,-1.3,-H,0)
 p(4.31,-1.3,-H,1)
})
test('parallel without stopping',1,p=>{
 p(7,-1.3,-H,-1)
 p(3.99,-1.3,-H,-1)
 p(4.35,-1.3,-H,1)
})
rule('parallel exit indicator',1,'驶出未开左转向灯',10,(p,bad)=>{
 p(0,1.25,-H+.12,0)
 p(.1,1.25,-H+.12,1,.01,{signal:bad?-1:1})
})
rule('parallel time',1,late,100,(p,bad)=>p(7,-1.3,-H,-1,bad?.02:.01),{elapsed:89.99})
rule('parallel mid-maneuver stop',1,stop,5,(p,bad)=>{
 p(7,-1.3,-H,-1)
 p(6.9,-1.3,-H,-1)
 p(6.9,-1.3,-H,0,bad?2.01:2)
})
test('parallel parked stop',1,p=>{
 p(0,1.25,-H,-1)
 p(.1,1.25,-H,0,2.1)
})
test('parallel stop before reverse',1,p=>{
 p(7,-1.3,-H,1)
 p(7,-1.3,-H,0,2.1,{gear:'R'})
})
test('parallel repeated stop',1,p=>{
 p(7,-1.3,-H,-1)
 p(6.9,-1.3,-H,-1)
 p(6.9,-1.3,-H,0,2.01)
 p(6.6,-1.3,-H,-1,.3)
 p(6.6,-1.3,-H,0,2.01)
},[[stop,5],[stop,5]])

rule('curve wheels',2,wheel,100,(p,bad)=>p(1.75-.75-.165+(bad?.001:-.001),6,0,1))
rule('curve stop',2,stop,100,(p,bad)=>{
 p(0,6,0,1)
 p(0,6,0,0,bad?2.01:2)
})
rule('curve first gear duration',2,first,5,(p,bad)=>p(0,1.353,0,1,bad?.51:.5,{gear:'1'}),{manual:true})
test('curve first gear before entry',2,p=>p(0,1.355,0,1,.6,{gear:'1'}),[],{manual:true})
for(const gear of ['2','3','4','5'])test('curve gear '+gear,2,p=>p(0,1.353,0,1,.6,{gear}),[],{manual:true})
test('curve C2',2,p=>p(0,1.353,0,1,.6,{gear:'D'}))
test('curve first gear once',2,p=>{
 p(0,1.353,0,1,.6,{gear:'1'})
 p(0,1.353,0,1,.6,{gear:'2'})
 p(0,1.353,0,1,.6,{gear:'1'})
},[[first,5]],{manual:true})

const hill=(p,d,v=0,dt=.01,park=false,x=.6)=>p(x,front-6.7515+d,0,v,dt,{park})
for(const manual of [true,false]){
 const options={manual},name=manual?'C1 hill ':'C2 hill '
 for(const sign of [-1,1]){
  rule(name+'target '+sign,4,offLine,10,(p,bad,st)=>{
   hill(p,sign*(bad?.151:.15),0,.6)
   assert.equal(st().phase,1)
  },options)
  test(name+'50 cm '+sign,4,p=>hill(p,sign*.5,0,.6),[[offLine,10]],options)
 }
 test(name+'bad stop continues',4,(p,st)=>{
  hill(p,.501,0,.6)
  assert.equal(st().phase,1)
  hill(p,.501,0,.01,true)
  assert.equal(st().phase,2)
  hill(p,.3,1)
 },[[missHill,100]],options)
 rule(name+'overshoot',4,missHill,100,(p,bad,st)=>{
  hill(p,bad?-.501:-.5,1)
  assert.equal(st().phase,bad?2:0)
 },options)
 test(name+'stop duration',4,(p,st)=>{
  hill(p,0,0,.59)
  assert.equal(st().phase,0)
  hill(p,0,0,.01)
  assert.equal(st().phase,1)
 },[],options)
 test(name+'handbrake counts as stop',4,(p,st)=>{
  hill(p,0,.05,.01,true)
  assert.equal(st().phase,2)
 },[],options)
 test(name+'stop outside approach',4,(p,st)=>{
  hill(p,4.001,0,1)
  assert.equal(st().phase,0)
  hill(p,4,0,.6)
  assert.equal(st().phase,1)
 },[[missHill,100]],options)
 rule(name+'30 cm gap',4,gap30,10,(p,bad)=>{
  hill(p,0,0,.6,false,1.675-half-(bad?.301:.3))
 },options)
 test(name+'50 cm gap inside',4,p=>hill(p,0,0,.6,false,1.675-half-.5),[[gap30,10]],options)
 test(name+'50 cm gap outside',4,p=>hill(p,0,0,.6,false,1.675-half-.501),[[gap50,100]],options)
 rule(name+'handbrake',4,noBrake,10,(p,bad,st)=>{
  hill(p,0,0,.6)
  hill(p,bad?-.101:-.1,1)
  assert.equal(st().phase,bad?2:1)
 },options)
 test(name+'set handbrake before moving off',4,(p,st)=>{
  hill(p,0,0,.6)
  hill(p,0,0,.01,true)
  hill(p,-.101,1)
  hill(p,-.11,0,30.01)
  assert.equal(st().phase,2)
 },[],options)
 rule(name+'10 cm rollback',4,roll10,5,(p,bad)=>{
  hill(p,0,0,.01,true)
  hill(p,bad?.101:.1,-1)
 },options)
 test(name+'30 cm rollback inside',4,p=>{
  hill(p,0,0,.01,true)
  hill(p,.3,-1)
 },[[roll10,5]],options)
 test(name+'30 cm rollback outside',4,p=>{
  hill(p,0,0,.01,true)
  hill(p,.301,-1)
 },[[roll10,5],[roll30,100]],options)
 rule(name+'30 s start',4,slowStart,100,(p,bad)=>{
  hill(p,0,0,.01,true)
  hill(p,-.1,0,bad?30.01:30,true)
 },options)
 rule(name+'wheels',4,wheel,100,(p,bad)=>{
  hill(p,2,1,.01,false,1.75-.75-.165+(bad?.001:-.001))
 },options)
}
test('mock exam at 80',1,(p,st)=>{
 p(7,-.91,-H,1)
 assert.equal(st().done,false)
},[[wheel,10]],{score:90,exam:true})
test('mock exam below 80',1,(p,st)=>{
 p(7,-.91,-H,1)
 assert.equal(st().done,true)
},[[wheel,10]],{score:89,exam:true})
test('score floor',0,(p,st)=>{
 p(6,-6,-H,-1)
 assert.equal(st().done,true)
},[['车身出线',100]],{score:15,exam:true})
test('full course clears repeat state',0,(p,st)=>{
 p(-4,-4.4,H,0,2.01)
 p(-7,-4.4,H,1)
 assert.equal(st().item,1)
 p(7,-1.3,-H,-1,.01,{gear:'R'})
 p(6.9,-1.3,-H,-1)
 p(6.9,-1.3,-H,0,2.01)
},[[stop,5],[stop,5]],{full:true,phase:3})

console.log(count+' passed, 0 failed')
