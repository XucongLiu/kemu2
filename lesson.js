const {abs,atan,atan2,cos,sin,tan,PI,min,max,hypot,ceil,sign}=Math
const clip=(x,l,h)=>max(l,min(h,x)), angle=a=>atan2(sin(a),cos(a)), H=PI/2
const STEP=.12, BAY=1.152, DEPTH=5.201, LANE=6.7515, CONTROL=7.9035
const SPACE=3.87575, WALL=2.504, ROAD=3.356, CORNER=1.802
const C1=-5.75, C2=C1-5.75*Math.SQRT2, CZ=-5.75*Math.SQRT2, EXIT=C2-5.75
const segments=points=>points.slice(1).map(([x,z],i)=>[...points[i],x,z])
const bayLines=[...segments([[-15,0],[-BAY,0],[-BAY,DEPTH],[BAY,DEPTH],[BAY,0],[15,0]]),[-15,-LANE,15,-LANE]]
const parkLines=[...segments([[0,12],[0,SPACE],[WALL,SPACE],[WALL,-SPACE],[0,-SPACE],[0,-14]]),[-ROAD,12,-ROAD,-14]]
const turnLines=[...segments([[CORNER,11],[CORNER,-CORNER],[-15,-CORNER]]),...segments([[-CORNER,11],[-CORNER,CORNER],[-15,CORNER]])]
const flipFrame=flip=>({
 flip,
 in:(x,z,yaw)=>({x:flip?-x:x,z,yaw:angle(flip?-yaw:yaw)}),
 out:p=>({...p,x:flip?-p.x:p.x,yaw:flip?-p.yaw:p.yaw,k:flip?-p.k:p.k})
})
const parkFrame={in:(x,z,yaw)=>({x:z,z:-x,yaw:angle(yaw+H)}),out:p=>({...p,x:-p.z,z:p.x,yaw:p.yaw-H})}
const say={
 gearR:['挂倒挡','Select reverse'],gearD:['挂前进挡','Select drive'],
 back:['松刹车，慢慢倒车','Ease off the brake and reverse slowly'],
 ahead:['松刹车，慢慢前进','Ease off the brake and drive slowly'],
 left:['向左打满方向','Steer FULL LEFT'],right:['向右打满方向','Steer FULL RIGHT'],
 leftSome:['向左打方向，对准标记','Steer left, up to the mark'],
 rightSome:['向右打方向，对准标记','Steer right, up to the mark'],
 straight:['回正方向','Steer STRAIGHT'],stop:['踩刹车，停车','Brake and STOP'],
 signalL:['开左转向灯','Left indicator ON'],signalR:['开右转向灯','Right indicator ON'],
 signalOff:['关闭转向灯','Indicator OFF'],handbrake:['拉紧手刹','Handbrake ON'],
 release:['给油，慢抬离合，稳住后松手刹','Apply throttle, ease up the clutch, then release the handbrake when you feel the car pull'],
 ignition:['踩离合，重新点火','Press the clutch and start the engine again'],
 drive:['继续行驶','Keep driving'],lost:['无法规划路线','No path found']
}
const c1Say={
 gearR:['踩离合，挂倒挡','Press the clutch and select reverse'],
 gearD:['踩离合，挂1挡','Press the clutch and select first gear'],
 gear2:['踩离合，挂2挡','Press the clutch and select second gear'],
 back:['慢抬离合，慢慢倒车','Ease up the clutch and reverse slowly'],
 ahead:['慢抬离合，慢慢前进','Ease up the clutch and drive slowly'],
 stop:['踩离合和刹车，停车','Press the clutch and brake to stop']
}
const held={
 left:['保持向左打满','Hold FULL LEFT'],right:['保持向右打满','Hold FULL RIGHT'],
 leftSome:['保持左转，对准标记','Keep turning left, on the mark'],
 rightSome:['保持右转，对准标记','Keep turning right, on the mark'],
 straight:['方向保持回正','Keep the wheel STRAIGHT'],follow:['方向对准标记','Keep the wheel on the mark'],
 creep:['减速至 1–2 公里/小时，缓慢靠近停车线','Slow to 1–2 km/h and ease up to the stop line']
}
const swapped={left:'right',right:'left',leftSome:'rightSome',rightSome:'leftSome',signalL:'signalR',signalR:'signalL'}
const bilingual=([zh,en])=>({zh,en})
const slow=bilingual(['太快了，慢一点','Too fast, slow down'])
const endOf=pts=>pts[pts.length-1]
const steering=(w,firm)=>abs(w)<.001?'straight':(w>0?'left':'right')+(firm&&abs(w)>.999?'':'Some')

export function lessons({wb,maxSteer,front,rear,half}){
 const K=tan(maxSteer)/wb,radius=1/K,nose=front+rear
 const bayStop=DEPTH-.075-(front-rear)-.2955
 const curvature=w=>tan(maxSteer*w)/wb, wheel=k=>clip(atan(wb*k)/maxSteer,-1,1)
 let L,manualMode=false
 // Integrate the same steering ramp used to schedule each change of lock.
 function trace(p,segs,dir,v,w,points){
  let {x,z,yaw}=p,s=0
  const pts=points?[{x,z,yaw,k:curvature(w),s}]:null
  for(const [length,goal] of segs){
   const rate=(L.analog?2:goal===0?1.55:1.14)/max(v,.24)
   const ramp=min(abs(goal-w)/rate,length)
   const n=max(1,ceil(ramp/.055)),ds=ramp/n
   for(let j=0;j<n&&ramp>0;j++){
    const change=sign(goal-w)*rate*ds
    const da=dir*ds*curvature(w+change/2)
    x-=dir*ds*sin(yaw+da/2)
    z-=dir*ds*cos(yaw+da/2)
    yaw+=da
    w+=change
    s+=ds
    if(pts)pts.push({x,z,yaw,k:curvature(w),s})
   }
   const d=length-ramp,k=curvature(w),count=pts?ceil(d/STEP):d>0?1:0
   for(let j=0;j<count;j++){
    const ds=d/count,da=dir*ds*k,f=abs(da)<1e-8?dir*ds:2*sin(da/2)/k
    x-=f*sin(yaw+da/2)
    z-=f*cos(yaw+da/2)
    yaw+=da
    s+=ds
    if(pts)pts.push({x,z,yaw,k,s})
   }
  }
  return pts||{x,z,yaw,s}
 }
 function roomAlong(pts,type){
  let room=Infinity
  const lines=type==='bay'?bayLines:type==='park'?parkLines:turnLines
  for(const p of pts){
   const c=cos(p.yaw),s=sin(p.yaw)
   if(type==='bay'){
    const cx=p.x-rear*s,cz=p.z-rear*c,h=half+.075,l=front+.075
    for(const [x,z,X,Z] of lines){
     const u=(x-cx)*c-(z-cz)*s,v=(x-cx)*s+(z-cz)*c
     const U=(X-cx)*c-(Z-cz)*s,V=(X-cx)*s+(Z-cz)*c
     const a=U-u,b=V-v,r=hypot(a,b)
     room=min(room,max(min(u,U)-h,-max(u,U)-h,min(v,V)-l,-max(v,V)-l,
      (abs(u*b-v*a)-h*abs(b)-l*abs(a))/r))
    }
   }else for(const axle of [0,wb])for(const side of [-1,1]){
    const t=side*(axle?.73:.75),x=p.x-axle*s+t*c,z=p.z-axle*c-t*s
    if(type==='curve'){
     const first=x+z>(C1+C2+CZ)/2
     const off=first?(z>0?x:hypot(x-C1,z)-5.75):(z<CZ?x-EXIT:hypot(x-C2,z-CZ)-5.75)
     room=min(room,1.585-abs(off))
    }else if(type==='hill')room=min(room,1.585-abs(x))
    else for(const [a,b,A,B] of lines){
     const u=A-a,v=B-b,t=clip(((x-a)*u+(z-b)*v)/(u*u+v*v),0,1)
     room=min(room,hypot(x-a-u*t,z-b-v*t)-.165)
    }
   }
  }
  return room
 }
 function fitted(make,q,error,rounds=5){
  for(let i=0;i<rounds;i++){
   const [u,v]=error(make(q))
   if(max(abs(u),abs(v))<.001)break
   const [a,b]=error(make([q[0]+.025,q[1]])),[c,d]=error(make([q[0],q[1]+.025]))
   const det=(a-u)*(d-v)-(c-u)*(b-v)
   if(abs(det)<1e-8)break
   q=[q[0]+clip(.025*(v*(c-u)-u*(d-v))/det,-2,2),q[1]+clip(.025*(u*(b-v)-v*(a-u))/det,-2,2)]
  }
  return q
 }
 function candidate(p,segs,dir,v,w,type){
  if(segs.some(([d])=>!Number.isFinite(d)||d<-.002))return
  const pts=trace(p,segs,dir,v,w,true)
  return {pts,segs,room:roomAlong(pts,type)}
 }
 function planBay(p,g,v,w=0,piece=0,old){
  const dir=g.dir,side=-dir,to=dir<0?0:-H,axis=dir<0?'x':'z',along=dir<0?'z':'x'
  const finish=dir<0?bayStop:g.stop?10.3-rear:8.8-rear
  let best
  const offsets=dir<0?[0]:old?[old.target]:[-4.4,-4.3,-4.2,-4.04,-3.88]
  // Near the bay mouth, keep the radius and fit the straightening point.
  const finishing=piece===1&&abs(angle(to-p.yaw))<.42
  const locks=finishing?[side*old.segs[1][1]]:piece===1
   ?[side*w,side*old.segs[1][1],side*w*.94,side*w*.87,side*w*.78,1]
   :[1,.97,.93,.88,.82,.75,.67]
  for(const target of offsets)for(const lock of locks){
   if(lock<.35)continue
   const R=1/curvature(lock)
   const e=(segs)=>trace(p,segs,dir,v,w,false)
   const err=e=>[angle(e.yaw-to)*R,e[axis]-target]
   const first=dir<0?-p.x-R:p.z-R-target
   const turn=R*abs(angle(to-p.yaw))
   let a=0,b=turn,goal=lock
   if(piece===0){
    const fit=fitted(([a,b])=>e([[max(a,0),0],[max(b,0),side*lock],[1,0]]),[max(first,0),turn],err)
    a=fit[0]
    b=fit[1]
   }else if(finishing){
    for(let i=0;i<3;i++)b=max(0,b+R*angle(e([[b,side*lock],[1,0]]).yaw-to))
   }else {
    const fit=fitted(([b,goal])=>e([[max(b,0),side*clip(goal,.4,1)],[1,0]]),[turn,lock],err,4)
    b=fit[0]
    goal=clip(fit[1],.4,1)
    if(abs(goal-1)<.004)goal=1
   }
   const segs=[[a,0],[b,side*goal],[1,0]],end=e(segs)
   segs[2][0]=max(.10,1+finish-end[along])
   const q=candidate(p,segs,dir,v,w,'bay')
   if(!q)continue
   const last=endOf(q.pts),error=abs(last[axis]-target)+.85*abs(angle(last.yaw-to))
   const score=q.room-.85*error-.013*abs(goal-1)-(dir>0?.26*abs(target+4.4):0)
   if(!best||score>best.score+.002)best={...q,target,score}
   if(piece&&score>.135)break
  }
  return best
 }
 function planTrim(p,g,w){
  const dir=g.dir,pts=[],to=dir<0?0:-H,target=dir<0?0:L.plan.target
  const remaining=dir<0?bayStop-p.z:(g.stop?10.3-rear:8.8-rear)-p.x
  let q={...p,k:curvature(w),s:0}
  pts.push(q)
  const n=ceil(max(remaining,.1)/STEP),ds=max(remaining,.1)/n
  for(let i=0;i<n;i++){
   const off=dir<0?-q.x:-q.z+target
   const k=clip(-.85*off-dir*1.9*angle(q.yaw-to),-.70*K,.70*K)
   const da=dir*ds*k
   q={x:q.x-dir*ds*sin(q.yaw+da/2),z:q.z-dir*ds*cos(q.yaw+da/2),yaw:q.yaw+da,k,s:q.s+ds}
   pts.push(q)
  }
  return {...L.plan,pts,room:roomAlong(pts,'bay')}
 }
 // Sideways with two locks and a straight between them.
 function sway(p,goal,R,m,dir,first){
  let lo=0,hi=H
  for(let i=0;i<20;i++){
   const t=(lo+hi)/2
   if(2*R*(1-cos(t))+m*sin(t)<abs(goal-p.x))lo=t
   else hi=t
  }
  return max(.1,R*(lo-dir*first*p.yaw))
 }
 function planPark(p,g,v,w=0,piece=0,old){
  const dir=g.dir,first=dir<0?-1:1,tailLength=dir<0?0:1.1
  const guessM=old?.middle??(dir<0?1.2:.85)
  const middles=piece>=2?[guessM]:piece===1?[guessM,guessM-.35,guessM+.35,guessM+.7]:dir<0?[1.2,1.5,.9,1.8,2.1]:[.8,1.05,1.3,1.55]
  const goals=old?[old.target]:dir<0?[1.25,1.40,1.10]:[-1.05,-1.25,-1.45]
  let best
  for(const target of goals)for(const m of middles){
   const err=e=>[radius*angle(e.yaw),e.x-target]
   const at=piece<2?sway(p,target,radius,m,dir,first):0
   const go=(a,b,c,d)=>[[a,0],[b,first],[c,0],[d,-first],[tailLength,0]]
   const end=segs=>trace(p,segs,dir,v,w,false)
   let a=0,b=at,c=m,d=max(.2,at+dir*first*p.yaw*radius)
   if(piece<2){
    const fit=fitted(([b,d])=>end(go(0,max(b,.05),m,max(d,.05))),[b,d],err)
    b=fit[0]
    d=fit[1]
   }else if(piece===2){
    const fit=fitted(([c,d])=>end(go(0,0,max(c,0),max(d,.05))),[m,max(.1,dir*first*p.yaw*radius)],err)
    c=fit[0]
    d=fit[1]
   }else {
    c=0
    d=max(0,dir*first*p.yaw*radius)
    for(let i=0;i<3;i++)d=max(0,d+dir*first*end(go(0,0,0,d)).yaw*radius)
   }
   if(dir<0&&piece===0)a=2.37-end(go(0,b,c,d)).z
   if(dir<0&&piece===3)d=max(.055,d)
   const segs=go(a,b,c,d)
   const straighten=dir>0?end(segs.slice(0,4)).z:0
   if(dir>0)segs.push([max(0,end(segs).z+5),0])
   const q=candidate(p,segs,dir,v,w,'park')
   if(!q)continue
   const e=endOf(q.pts)
   const noseRoom=dir<0?min(1.45-abs(e.z-rear),e.x-.94,WALL-.94-e.x):.4
   const score=min(q.room,noseRoom)-.75*abs(e.yaw)-.12*abs(e.x-target)-.025*abs(m-guessM)-(dir>0?.36*max(0,-2.30-straighten):0)
   if(!best||score>best.score+.002)best={...q,score,target,middle:m}
  }
  return best
 }
 function planTurn(p,v,w){
  let best
  for(const R of [radius*1.08,4.9,5.25,5.6,6,6.45])for(const target of [-.25,0,.25,.5,.75]){
   const lock=wheel(1/R)
   const make=([a,b])=>[[max(a,0),0],[max(b,.1),lock],[6,0]]
   const q=fitted(values=>trace(p,make(values),1,v,w,false),[max(0,p.z-R-target),R*H],
    e=>[R*angle(e.yaw-H),e.z-target],3)
   const c=candidate(p,make(q),1,v,w,'turn')
   if(!best||c.room>best.room)best=c
  }
  return best
 }
 function planCurve(p,v,w){
  const low=radius*1.04
  let values=[max(p.z,0),max(low,5.5),1.2,5.5,1.15,.22,5.5,1.2,5.5]
  function make(q){
   const [a,R,b,S,c,d,T,e,U]=q,f=p.yaw+b+c-e
   if(a<0||d<0||min(b,c,e,f)<.2||min(R,S,T,U)<low||max(R,S,T,U)>11)return
   const segs=[[a,0],[R*b,wheel(1/R)],[S*c,wheel(1/S)],[d,0],[T*e,wheel(-1/T)],[U*f,wheel(-1/U)],[5,0]]
   const end=trace(p,segs,1,v,w,false)
   segs[5][0]+=U*end.yaw
   const plan=candidate(p,segs,1,v,w,'curve')
   if(!plan)return
   let pressure=0
   for(let i=0;i<plan.pts.length;i+=3)pressure+=Math.exp(-roomAlong([plan.pts[i]],'curve')/.11)
   return {...plan,score:pressure}
  }
  let best=make(values)
  const step=[.65,.65,.18,.65,.18,.5,.65,.18,.65]
  for(let pass=0;pass<15;pass++){
   let better=false
   for(let i=0;i<values.length;i++)for(const d of [1,-1]){
    const q=values.slice()
    q[i]+=d*step[i]
    const plan=make(q)
    if(plan&&(!best||plan.score<best.score-.001)){
     values=q
     best=plan
     better=true
    }
   }
   if(!better)for(let i=0;i<step.length;i++)step[i]*=.55
  }
  return best
 }
 // From where the car is over to the line x=goal, and along it to z.
 function planEase(p,goal,z,over,type){
  const d=max(.05,p.z-z),D=min(d,over(d))
  const n=ceil(d/STEP),pts=[]
  let s=0
  for(let i=0;i<=n;i++){
   const t=min(d*i/n/D,1),t2=t*t,t3=t2*t,u=-tan(p.yaw)
   const x=p.x+(goal-p.x)*(3*t2-2*t3)+D*u*(t3-2*t2+t)
   const slope=(goal-p.x)*(6*t-6*t2)/D+u*(3*t2-4*t+1)
   const bend=t===1?0:(goal-p.x)*(6-12*t)/(D*D)+u*(6*t-4)/D
   const z=p.z-d*i/n
   if(i)s+=hypot(x-endOf(pts).x,z-endOf(pts).z)
   pts.push({x,z,s,yaw:-atan(slope),k:-bend/(1+slope*slope)**1.5})
  }
  return {pts,room:roomAlong(pts,type)}
 }
 function planHill(p,g){
  const goal=1.75-.075-half-.17,z=g.hand?(L.full?-45.4:-22.6)+rear:-6.7515+nose
  return planEase(p,goal,z,d=>g.hand?5:min(d*.86,8),'hill')
 }
 function script(item,full){
  const bay=(dir,flip,phase,stop)=>({dir,frame:flipFrame(flip),phase,stop,type:'bay',firm:true,rest:true})
  const park=(dir,stop)=>({dir,frame:parkFrame,type:'park',firm:true,rest:true,stop,phase:dir<0?1:null,signal:dir>0?'signalL':null})
  if(item===0)return [bay(-1,true,1,true),bay(1,true,2,true),bay(-1,false,3,true),bay(1,full,null,false)]
  if(item===1)return [...(full?[{dir:1,frame:parkFrame,type:'pass',stop:true,follow:true}]:[]),park(-1,true),park(1,false)]
  if(item===2)return [{dir:1,frame:flipFrame(true),type:'curve',follow:true}]
  if(item===3)return [{dir:1,frame:flipFrame(true),type:'turn',signal:'signalL',follow:true}]
  return [{dir:1,frame:flipFrame(false),type:'hill',follow:true,phase:1,stop:true},
   {dir:1,frame:flipFrame(false),type:'hill',follow:true,hand:true}]
 }
 function begin({item,full=false,manual=false,mirrored=false,memory}){
  const learned=Number.isFinite(memory?.turn_t)?clip(memory.turn_t,.15,1.9):null
  manualMode=manual
  L={full,manual,mirrored,memory,legs:script(item,full),n:-1,
   react:learned===null?.27:clip(learned-.70,.08,.92),still:0,s:0,want:0,off:0,turn:0}
 }
 function travel(pts,tip,second=false){
  L={n:-1,manual:manualMode,legs:[{dir:1,frame:flipFrame(false),type:'travel',follow:true,second}],
   ready:pts,travelTip:tip,still:0,react:.27,s:0,want:0,off:0,turn:0}
 }
 function stop(){L=null}
 function speedOf(g){
  return L.rolling>.35?L.rolling:g.dir<0?.73:1.05
 }
 function setPath(plan){
  L.plan=plan
  L.pts=plan.pts
  L.path=plan.pts.map(L.leg.frame.out)
  L.length=endOf(plan.pts).s
  L.s=0
  L.index=0
 }
 function poseOf(car,g){
  return g.frame.in(car.x+rear*sin(car.a),car.z+rear*cos(car.a),car.a)
 }
 function openLeg(car){
  const g=L.legs[++L.n]
  L.leg=g
  L.sign=(L.mirrored?-1:1)*(g.frame.flip?-1:1)
  L.pose=poseOf(car,g)
  L.wheel=L.sign*car.wheel
  const p=L.pose,v=speedOf(g),w=L.wheel
  let plan
  if(g.type==='bay')plan=planBay(p,g,v)
  if(g.type==='park')plan=planPark(p,g,v,g.dir>0?1:0)
  if(g.type==='curve')plan=planCurve(p,v,w)
  if(g.type==='turn')plan=planTurn(p,v,w)
  if(g.type==='hill')plan=planHill(p,g)
  if(g.type==='pass'){
   if(p.z<=-7+rear+.25&&L.speed<.14)return openLeg(car)
   plan=planEase(p,-1.3,-7+rear,()=>8,'park')
  }
  if(g.type==='travel'&&L.ready.length)plan={pts:L.ready,room:Infinity}
  const steps=L.steps=[]
  L.i=0
  L.fresh=0
  L.trim=false
  L.align=g.type==='bay'&&g.dir>0&&(abs(p.x)>.06||abs(p.yaw)>.025)
  if(!plan){
   L.lost=true
   L.path=[]
   L.length=L.s=0
   L.plan=null
   return
  }
  setPath(plan)
  if(g.signal)steps.push({kind:g.signal})
  if(g.hand)steps.push({kind:'handbrake',tip:bilingual(['拉紧手刹，准备坡道起步','Set the handbrake and prepare for the hill start'])})
  steps.push({kind:g.dir<0?'gearR':L.manual&&(g.type==='curve'||g.second)?'gear2':'gearD'})
  const start={kind:g.hand?'release':g.dir<0?'back':'ahead'}
  if(g.type==='bay')start.tip=g.dir<0?bilingual(['低速倒车，留意库角','Reverse slowly and watch the bay corner']):bilingual(['先直行，车头出库后再转','Drive straight until the bonnet clears the bay'])
  if(g.type==='park')start.tip=bilingual(['注意车位两端和后视镜','Check your mirrors and watch both ends of the space'])
  if(g.type==='curve')start.tip=bilingual(['低速匀速，中途不要停车','Keep a low, steady speed through the bends'])
  if(g.type==='pass')start.tip=bilingual(['直行驶过车位','Drive straight past the space'])
  if(g.type==='travel')start.tip=L.travelTip
  if(g.type==='hill'&&!g.hand)start.tip=bilingual(['靠近边线，前保险杠对准黄线','Ease towards the edge and stop with the front bumper on the yellow line'])
  L.startTip=start.tip
  let s=0,last=0
  const marks=[]
  for(const [piece,[length,lock]] of (plan.segs||[]).entries()){
   if(length>.025&&lock!==last&&!(g.type==='curve'&&(lock*last>0||piece===3))){
    if(lock||piece>0)marks.push({kind:steering(lock,g.firm),s,piece,lock})
    last=lock
   }
   s+=length
  }
  if(g.type==='turn'){
   const off=plan.pts.find(p=>p.x< -2&&p.yaw>1.4)
   if(off){marks.push({kind:'signalOff',s:off.s+.35});marks.sort((a,b)=>a.s-b.s)}
  }
  if(marks[0]?.s<.07){
   const m=marks.shift()
   delete m.s
   steps.push(m)
  }
  else if(g.firm)steps.push({kind:'straight',lock:0,piece:0})
  steps.push(start,...marks)
  // Ask for reverse as part of braking at the control line.
  if(g.stop)steps.push({kind:g.type==='bay'&&g.dir>0?'gearR':'stop',s:L.length,braking:true})
 }
 function nearest(){
  const {pts,pose:p}=L
  let d=Infinity,index=L.index,s=L.s
  for(let i=max(0,index-12);i<min(pts.length,L.index+30);i++){
   const q=pts[i],e=pts[i+1]
   const dx=e?e.x-q.x:-sin(q.yaw)*L.leg.dir,dz=e?e.z-q.z:-cos(q.yaw)*L.leg.dir
   const t=clip(((p.x-q.x)*dx+(p.z-q.z)*dz)/max(dx*dx+dz*dz,1e-10),0,e?1:3)
   const score=(p.x-q.x-dx*t)**2+(p.z-q.z-dz*t)**2
   if(score<d){
    d=score
    index=i
    s=q.s+(e?e.s-q.s:1)*t
   }
  }
  L.s=s
  L.index=index
  const q=at(s)
  L.off=-cos(q.yaw)*(p.x-q.x)+sin(q.yaw)*(p.z-q.z)
  L.turn=angle(p.yaw-q.yaw)
 }
 function at(s){
  const pts=L.pts
  let i=L.index
  while(i>0&&pts[i].s>s)i--
  while(i+1<pts.length&&pts[i+1].s<=s)i++
  const q=pts[i],e=pts[i+1]
  if(!e)return {...q,x:q.x-L.leg.dir*(s-q.s)*sin(q.yaw),z:q.z-L.leg.dir*(s-q.s)*cos(q.yaw)}
  const t=clip((s-q.s)/max(e.s-q.s,1e-8),0,1)
  return {x:q.x+(e.x-q.x)*t,z:q.z+(e.z-q.z)*t,yaw:q.yaw+angle(e.yaw-q.yaw)*t,k:q.k+(e.k-q.k)*t}
 }
 function cueOf(st){
  if(st?.s===undefined)return
  const v=L.speed,g=L.leg
  if(st.braking)return st.s-L.s-v*((g.type==='hill'?clip(L.react,.22,.68):L.react)+.045)-v*v/14
  if(g.type==='bay'&&st.piece===1)return st.s-L.s-v*L.react-.018
  // The parallel exit can finish as soon as the car clears the space.
  if(g.type==='park'&&g.dir>0&&st.piece===4)return st.s-L.s-v*L.react-.80
  const preview=g.follow?max(.22,v*(L.react+.30)):v*L.react
  return st.s-L.s-preview
 }
 function due(st){
  const q=cueOf(st)
  if(q!==undefined&&q<=.005)st.now=true
  return q===undefined||!!st.now
 }
 function holding(st){
  if(!st||st.s===undefined||due(st))return
  if(L.leg.type==='hill'&&st.kind==='stop'&&st.s-L.s<2)return 'creep'
  if(L.leg.follow||L.trim||L.align&&st.piece===1)return 'follow'
  return L.lastSteer?.kind||'straight'
 }
 function wanted(st,hold){
  if(L.waitSignal)return L.wheel
  const g=L.leg
  if(L.align&&hold&&st.piece===1)return wheel(.85*L.pose.x-1.9*L.pose.yaw)
  if(!g.follow&&!L.trim){
   if(hold)return L.lastSteer?.lock??0
   return st?.lock??L.lastSteer?.lock??0
  }
  const q=at(L.s+max(.17,L.speed*(L.react+.30)))
  const k=q.k-.50*L.off-g.dir*1.25*L.turn
  if(st?.kind==='straight'&&!hold&&abs(L.off)<.12)return 0
  return wheel(k)
 }
 function planAgain(dt,just=false){
  const g=L.leg,st=L.steps[L.i],last=L.lastSteer
  if(!g.rest||!st||!last||L.speed<.12||L.trim)return
  L.fresh+=dt
  if(!just&&(L.fresh<.19||!holding(st)||cueOf(st)<.075))return
  const piece=last.piece
  if(g.type==='bay'&&piece===2){
   if(g.dir>0||abs(L.pose.x)>.045||abs(L.pose.yaw)>.016){
    const plan=planTrim(L.pose,g,L.wheel)
    L.trim=true
    setPath(plan)
    if(st.braking)st.s=L.length
   }
   return
  }
  if(g.type==='park'&&(!piece||piece>=4))return
  if(!piece&&g.type==='bay'&&st.piece!==1)return
  L.fresh=0
  const v=speedOf(g),p=L.pose,w=L.wheel
  const q=g.type==='bay'?planBay(p,g,v,w,piece,L.plan):planPark(p,g,v,w,piece,L.plan)
  if(!q)return
  if(g.type==='bay'&&piece===1&&abs(q.segs[1][1]-last.lock)>.006){
   last.lock=q.segs[1][1]
   last.kind=steering(last.lock,false)
  }
  setPath(q)
  const starts=[]
  let s=0
  for(const [length] of q.segs){
   starts.push(s)
   s+=length
  }
  for(const t of L.steps.slice(L.i)){
   if(t.braking)t.s=L.length
   else if(t.piece!==undefined){
    t.s=starts[t.piece]
    if(g.type==='bay'&&piece===0&&t.piece===1){
     t.lock=q.segs[1][1]
     t.kind=steering(t.lock,true)
    }
   }
  }
 }
 function grade(late){
  L.grade={n:late===undefined?0:abs(late)<=.5?1:abs(late)<=1?2:late<0?3:4,left:late===undefined?.5:1.1}
 }
 function isDone(st,car){
  const g=L.leg
  if(st.kind==='gearR')return car.gear==='R'&&(!st.braking||L.speed<.012&&car.phase>=g.phase)
  if(st.kind==='gearD')return L.manual?car.gear==='1':car.gear==='D'
  if(st.kind==='gear2')return Number(car.gear)>=2
  if(st.kind==='ahead'||st.kind==='back')return car.v*g.dir>.06
  if(st.kind==='handbrake')return car.park&&car.phase>=2
  if(st.kind==='release')return !car.park&&car.v>.14
  if(st.kind==='signalL'||st.kind==='signalR'||st.kind==='signalOff')return car.signal===signalOf(st.kind)
  if(st.kind==='stop')return L.speed<.012&&(g.phase===undefined||g.phase===null||car.phase>=g.phase)
  if(g.follow)return st.kind==='straight'?abs(L.wheel)<.11:Math.sign(st.lock)*L.wheel>.13
  return abs(L.wheel-st.lock)<(st.lock===0?.025:.034)
 }
 function signalOf(kind){
  return (kind==='signalL'?1:kind==='signalR'?-1:0)*L.sign
 }
 function finished(g,car){
  if(g.stop||g.type==='travel')return false
  const {x,z,a}=car
  if(g.type==='bay')return z<0&&(g.frame.flip?-1:1)*(x-1.354*sin(a))-.73*abs(cos(a))>CONTROL
  if(g.type==='park')return x>4&&z+front*abs(cos(a))+half*abs(sin(a))<0
  if(g.type==='curve')return abs(x+EXIT)<1.75&&z<CZ-front&&cos(a)>.7
  if(g.type==='turn')return x>7&&abs(z)<1.8
  return g.hand&&z<(L.full?-45:-22.5)
 }
 function tick(dt,car){
  if(!L||L.lost)return
  if(L.grade){
   L.grade.left-=dt
   if(L.grade.left<=0)L.grade=null
  }
  if(L.finished)return
  L.v=car.v
  L.stalled=L.manual&&car.engine===false
  L.speed=abs(car.v)
  L.analog=car.analog
  if(L.speed>.30)L.rolling=(L.rolling??L.speed)+(L.speed-(L.rolling??L.speed))*min(1,dt*4)
  L.still=L.speed<.045?L.still+dt:0
  if(L.n<0)openLeg(car)
  if(L.lost)return
  const g=L.leg
  L.pose=poseOf(car,g)
  L.wheel=car.wheel*L.sign
  nearest()
  if(finished(g,car)){
   L.finished=true
   L.i=L.steps.length
   L.want=0
   L.waitSignal=false
   grade()
   return
  }
  L.waitSignal=g.signal&&car.signal!==signalOf(g.signal)&&L.steps[L.i]?.kind!==g.signal&&
   (g.type==='turn'?car.x<=.3:car.z>1)
  const st=L.steps[L.i]
  if(st&&due(st)){
   const gearPrompt=st.s===undefined&&st.kind.startsWith('gear')
   if(gearPrompt)st.wait=(st.wait||0)+dt
   if(st.lock!==undefined&&st.s!==undefined){
    if(st.wait===undefined){
     st.wait=0
     st.from=L.wheel
    }
    st.wait+=dt
    if(st.reaction===undefined&&abs(L.wheel-st.from)>.045){
     st.reaction=clip(st.wait-(L.analog?.035:.051),.06,.96)
     st.startedAt=L.s-L.speed*(L.analog?.025:.04)
     L.react=st.reaction
    }
   }
   if(isDone(st,car)){
    // A stationary shift gives a first estimate before the tight turn.
    if(gearPrompt&&st.wait>.075&&st.wait<1.05&&L.speed<.05)L.react=clip(st.wait-dt,.07,.95)
    if(st.reaction!==undefined&&L.memory){
     const t=clip(st.wait,.15,1.9)
     L.memory.turn_t=Number.isFinite(L.memory.turn_t)?(L.memory.turn_t+t)/2:t
    }
    grade(st.s===undefined?undefined:(st.startedAt??L.s)-st.s)
    if(st.lock!==undefined)L.lastSteer=st
    L.i++
    if(!L.steps[L.i]&&L.n+1<L.legs.length){
     L.lastSteer=null
     openLeg(car)
    }else if(st.lock!==undefined)planAgain(0,true)
   }else if(st.kind==='stop'&&g.type!=='hill'&&L.still>.6&&g.phase!=null&&car.phase<g.phase){
    st.now=false
    st.s=L.s+.14
   }
  }else if(st)planAgain(dt)
  if(!L.lost){
   const next=L.steps[L.i]
   L.want=wanted(next,holding(next))
  }
 }
 function current(){
  if(!L)return null
  const st=L.steps?.[L.i],g=L.leg,hold=L.waitSignal||L.stalled?undefined:holding(st)
  const driver=k=>L.sign<0?swapped[k]||k:k
  const kind=L.lost?'lost':L.stalled?'ignition':L.waitSignal?driver(g.signal):st?driver(st.kind):'drive'
  const h=driver(hold)||(!st&&!L.stalled&&g?.follow&&!L.lost&&!L.finished?'follow':undefined)
  const key=h||kind,fast=L.speed>(L.v<0?1.6:2.6)
  const text=st?.braking&&kind==='gearR'?(L.manual?['踩离合和刹车，停稳后挂倒挡','Press the clutch and brake, then select reverse once stopped']:['踩刹车，停稳后挂倒挡','Brake to a stop, then select reverse']):(L.manual&&c1Say[kind])||say[kind]
  const words=h?held[h]:text
  const cue=L.waitSignal||L.stalled?undefined:cueOf(st)
  const next=hold&&cue!==undefined?bilingual([text[0]+' · '+max(0,cue).toFixed(1)+' 米',text[1]+' · '+max(0,cue).toFixed(1)+' m']):null
  const tip=fast?slow:(h?L.startTip:st?.tip)||null
  return {kind,hold:h,now:!h,cue,words:bilingual(words),next,tip,fast,key,
   want:(L.sign||1)*L.want,dir:g?.dir||1,path:L.path||[],s:L.s,length:L.length||0,
   grade:L.grade||null,leg:L.n+1,room:L.plan?.room,off:(L.sign||1)*L.off}
 }
 return {begin,travel,stop,tick,current}
}

