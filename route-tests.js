// Servo holds 1 m/s through the same step(), suspension, steering and score logic.
// No pose changes between gates. Check the flat C2 finish and both hill variants.
window.routeTests=()=>{
 const results=[]
 for(const lane of ['C2 flat','C2 hill','C1 hill']){
  full=true;manual=lane==='C1 hill';exam=false;reset()
  const check=(i,p=0)=>{
   if(item!==i||phase!==p||score!==100)throw Error(JSON.stringify({lane,i,p,item,phase,guide,score,x:state.x,z:state.z,a:state.a,log:$('log').textContent}))
  }
  const X=()=>state.x+rear*sin(state.a),Z=()=>state.z+rear*cos(state.a)
  function drive(d,k=0){
   gear=d<0?'R':manual?'1':'D'
   park=false;gas=brake=clutch=0;state.wheel=steer=k
   // Distance feedback avoids accumulating error in the scripted turns.
   let left=abs(d),n=0
   while(left>.00005){
    if(n++>10000)throw Error('limit')
    const x=X(),z=Z()
    state.v=sign(d)
    step(min(.01,left))
    left-=hypot(X()-x,Z()-z)
   }
  }
  function stop(hand=false){gear='N';park=hand;brake=1;state.v=0;step(.01)}
  function arc(radius,angle){drive(radius*angle,sign(radius)*atan(wb/abs(radius))/maxSteer)}
  let straight=3.85-(turnR-3.35)
  drive(-(9-rear-turnR));arc(turnR,-PI/2);drive(-straight);stop();check(0,1)
  drive(straight);arc(-turnR,-PI/2);drive(4);check(0,2)
  drive(-4);arc(-turnR,PI/2);drive(-straight);stop();check(0,3)
  drive(straight);arc(-turnR,-PI/2);drive(15.2-6.5-Z());check(1)
  arc(6.5,PI/2);drive(-1-state.x);check(1)
  let a=Math.acos(1-2.552/(2*turnR))
  drive(-(7-2*turnR*sin(a)));arc(-turnR,a);arc(turnR,-a);stop();check(1,1)
  signal=1;arc(turnR,a);arc(-turnR,-a);drive(28.65-turnR-X());check(3)
  arc(turnR,PI/2);drive(Z()+8);signal=0;check(2)
  arc(5.75,PI*.75);arc(-5.75,-PI*.75)
  const flat=lane==='C2 flat'
  drive(Z()+(flat?26:35)-6.6);check(4)
  arc(6.6,PI/2)
  if(manual){
   drive(state.x+6.7515-front);stop();check(4,1);stop(true);check(4,2)
  }
  drive(state.x+45)
  check(4,manual?2:0)
  if(!done)throw Error('no finish '+lane)
  results.push([lane,score,state.x.toFixed(2),state.z.toFixed(2)])
 }
 return results
}
