import {makeRoadJudge} from './road-judge.js'

// Practice scenario following the four-page guide supplied with the project.
// The check-in pad is a simulated switch. No biometric data is collected.
const lamps=[
 ['路口转弯','Turning at a junction','low'],
 ['低能见度路段','Poor visibility','high'],
 ['急弯','Sharp bend','flash'],
 ['坡路','Steep road','flash'],
 ['拱桥','Arched bridge','flash'],
 ['人行横道','Pedestrian crossing','flash'],
 ['无信号灯路口','Uncontrolled junction','flash'],
 ['超车','Overtaking','pass'],
 ['与来车会车','Meeting oncoming traffic','low']
]
const walk=[['左后轮','Left rear tire'],['车尾','Rear clearance'],['右侧','Passenger side'],['车头','Front clearance'],['左侧来车','Traffic behind driver door']]
const viewpoints=[-.81,0,Math.PI/2,Math.PI,4.76]
export function roadExam({manual,penalty,finish,feedback,random=Math.random}){
 const judge=makeRoadJudge({manual,penalty})
 const quiz=[...lamps]
 for(let i=0;i<3;i++){const j=i+Math.floor(random()*(quiz.length-i));[quiz[i],quiz[j]]=[quiz[j],quiz[i]]}
 let index=0,light=0,flashes=0,pass=0,leftAge=99,mirrorAge=99,signalAge=0,prevSignal=0
 let driveTime=0,parkFault=0,released=false,exitTime=0
 const c={phase:'walk',requested:'',seat:false,mirror:false,belt:false,lights:false,beam:false,hazard:false,
  time:0,red:false,pedX:-9,passZ:-1640,oncomingX:700,horn:false,distance:0,stage:0}
 const set=(zh,en,requested='')=>Object.assign(c,{zh,en,requested})
 const p=(zh,en,n=100)=>penalty(zh,n,en)
 function prompt(s){
  if(c.phase==='walk'){
   const [zh,en]=walk[index]
   c.orbit=viewpoints[index]
   set('绕车检查 '+(index+1)+'/5  ·  '+zh+'　F / X 确认','Walkaround '+(index+1)+'/5  ·  '+en+'  ·  F / X to check')
  }else if(c.phase==='prep'){
   if(!c.seat)set('调整座椅 · 对准座椅手柄后操作','Adjust the seat using the seat lever','seat')
   else if(!c.mirror)set('调整后视镜，确认仪表','Set mirrors and check the instruments','mirror')
   else if(!c.belt)set('系好安全带','Fasten your seat belt','belt')
   else set('点击指纹仪，开始模拟灯光考试','Use the check-in pad to start the lights test','finger')
  }else if(c.phase==='lights'){
   const [zh,en,t]=quiz[light]
   const a=t==='pass'?(pass===2?'right':pass===0?'left':'flash'):t
   const target={left:['先开左灯','Signal left','left'],right:['开右灯','Signal right','right'],
    low:['近光','Low beams',!c.lights?'lights':'beam'],high:['远光','High beams',!c.lights?'lights':'beam'],
    flash:['远近光交替 '+flashes+'/2','Flash twice '+flashes+'/2',!c.lights?'lights':'beam']}[a]
   const ok=c.lights&&!c.hazard&&(t==='low'?!c.beam:t==='high'?c.beam:t==='flash'?flashes>=2:pass===3)
   set('灯光 '+(light+1)+'/3  '+zh+' · '+target[0]+'　Enter / B 提交','Lights '+(light+1)+'/3  '+en+' · '+target[1]+' · Enter / B to submit',ok?'confirm':target[2])
   c.correct=ok
  }else if(c.phase==='off')set('关闭灯光和转向灯','Switch off headlights and indicators',c.lights?'lights':c.hazard?'hazard':s.signal===1?'left':'right')
  else if(c.phase==='start'){
   const left=leftAge<12,mirror=mirrorAge<14
   if(!s.engine)set('空挡或驻车挡，点火启动 · I','Start the engine in N / P · I','ignition')
   else if(s.gear!==(manual?'1':'D'))set(manual?'按住 Shift 踩离合，挂 1 挡':'踩刹车 S，按 4 挂 D 挡',manual?'Hold Shift for clutch and select 1':'Hold S to brake and select D with 4')
   else if(s.signal!==1)set('打左转向灯，保持超过 3 秒 · Q','Signal left for over 3 seconds · Q','left')
   else if(!mirror)set('观察内后视镜 · V','Check the center mirror · V','mirror')
   else if(!left)set('向左转头看后视镜 · Z 或方向键左','Look left to check the mirror · Z or D-pad left')
   else if(!c.horn)set('鸣笛确认 · J','Sound the horn · J','horn')
   else if(signalAge<=3)set('保持转向灯 '+signalAge.toFixed(1)+' / 3 秒','Keep signaling '+signalAge.toFixed(1)+' / 3 s')
   else set('松手刹，平稳起步，驶入右侧车道后关灯','Release parking brake. Pull away gently, then cancel signal',s.park?'park':'')
  }else if(c.phase==='exit'){
   if(!s.park)set('先拉紧手刹 · 空格','Apply the parking brake · Space','park')
   else if(!['P','N'].includes(s.gear))set('摘空挡或挂驻车挡','Select N or P')
   else if(s.engine)set('关闭发动机 · I','Switch the engine off · I','ignition')
   else if(leftAge>6)set('左后方观察 · Z','Check behind you on the left · Z')
   else set('安全后开门下车','Open the door when clear','door')
  }else if(c.phase==='close')set('关闭车门，结束考试 · F / X','Close the door to finish · F / X','door')
 }
 function act(id,s){
  if(c.phase==='walk'){
   if(id!=='confirm')return
   if(++index===walk.length)c.phase='prep'
   prompt(s);return
  }
  if(id==='seat'||id==='mirror'){
   c[id]=true
   if(id==='mirror')mirrorAge=0
  }
  if(id==='belt')c.belt=!c.belt
  if(id==='finger'&&c.phase==='prep'){
   if(!c.belt)p('未系安全带','Seat belt unfastened')
   if(!c.seat||!c.mirror)p('未调整座椅或后视镜','Seat or mirrors not checked',5)
   c.phase='lights'
  }
  if(id==='lights'){c.lights=!c.lights;c.beam=false}
  if(id==='beam'&&c.lights){
   c.beam=!c.beam
   if(!c.beam){flashes++;if(pass===1&&flashes>=2)pass=2}
  }
  if(id==='hazard')c.hazard=!c.hazard
  if(id==='horn')c.horn=true
  if(id==='confirm'&&c.phase==='lights'){
   prompt(s)
   if(!c.correct)p('灯光操作错误 · '+quiz[light][0],'Incorrect lamps · '+quiz[light][1])
   if(++light===3)c.phase='off'
   pass=flashes=0
  }
  if(id==='door'){
   if(c.phase==='exit'){
    if(leftAge>6)p('开门前未观察左后方','No rear check before opening door')
    if(!s.park)p('未拉驻车制动','Parking brake not secured',10)
    if(s.engine)p('下车前未熄火','Engine still running at exit',5)
    c.phase='close'
   }else if(c.phase==='close'){c.phase='done';finish()}
   else if(Math.abs(s.v)>.1)p('行驶中打开车门','Door opened while driving')
  }
  feedback(id);prompt(s)
 }
 function tick(s,dt){
  c.time+=dt
  leftAge=s.look>.38?0:leftAge+dt
  mirrorAge=s.center?0:mirrorAge+dt
  signalAge=s.signal===prevSignal?signalAge+dt:0;prevSignal=s.signal
  if(c.phase==='lights'&&quiz[light][2]==='pass'){
   if(!pass&&s.signal===1){pass=1;flashes=0}
   if(pass===2&&s.signal===-1)pass=3
  }
  if(c.phase==='off'&&!c.lights&&!c.hazard&&!s.signal){c.phase='start';leftAge=mirrorAge=99}
  if(c.phase==='start'){
   if(s.gas>.2&&s.park&&s.engine&&s.gear!=='N'&&s.gear!=='P'){
    parkFault+=dt
    if(parkFault>2)p('起步未松手刹','Driving against parking brake')
   }
   if(Math.abs(s.v)>.14){
    if(parkFault>.2&&parkFault<=2)p('起步手刹松开过晚','Late parking brake release',10)
    if(!c.horn)p('起步未鸣笛','No horn at launch',5)
    if(s.signal!==1||signalAge<=3)p('起步左灯未满 3 秒','Left signal too short at launch',10)
    if(leftAge>12||mirrorAge>14)p('起步未观察内外后视镜','Missed rear checks before moving')
    if(s.gear!==(manual?'1':'D'))p('起步挡位错误','Wrong launch gear',10)
    c.phase='drive'
   }
  }
  if(c.phase==='drive'){
   driveTime+=dt
   if(!c.belt)p('未系安全带','Seat belt unfastened')
   if(s.park&&Math.abs(s.v)>.5)p('行驶中拉手刹','Parking brake while moving',10)
   Object.assign(c,judge.step({...s,time:driveTime,dt}),{requested:''})
   if(c.parked){c.phase='exit';leftAge=99}
  }
  if(c.phase==='exit'){
   exitTime+=dt
   if(!s.park&&s.brake<.1&&!released){released=true;p('手刹前松开制动','Foot brake released before parking brake',10)}
   if(exitTime>1.5&&Math.abs(s.v)>.5)c.phase='drive'
  }
  prompt(s)
 }
 prompt({})
 return {c,tick,act}
}
