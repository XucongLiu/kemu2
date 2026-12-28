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
  function drive(d,k=0,g){
   gear=d<0?'R':manual?(g||(item===2?'2':'1')):'D'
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
  function stop(hand=false){gear='N';park=hand;brake=1;state.v=0;for(let i=0;i<61;i++)step(.01)}
  function arc(radius,angle){drive(radius*angle,sign(radius)*atan(wb/abs(radius))/maxSteer)}
  const bayR=4.4,straight=3.85
  drive(-(start[0][0]-rear-bayR));arc(bayR,-PI/2);drive(-straight);stop();check(0,1)
  drive(straight);arc(-bayR,-PI/2);drive(4);check(0,2)
  drive(-4);arc(-bayR,PI/2);drive(-straight);stop();check(0,3)
  drive(straight);arc(-bayR,-PI/2);drive(15.2-6.5-Z());check(1)
  arc(6.5,PI/2);drive(-1-state.x);check(1)
  const m=1.2,a=Math.acos((2*turnR-2.552)/hypot(2*turnR,m))-atan(m/(2*turnR))
  drive(-(8.05-2*turnR*sin(a)-m*cos(a)));arc(-turnR,a);drive(-m);arc(turnR,-a);stop();check(1,1)
  signal=1;arc(turnR,a);drive(m);arc(-turnR,-a);drive(28.65-turnR-X());check(3)
  arc(turnR,PI/2);signal=0;drive(Z()+8,0,'2');check(2)
  arc(5.75,PI*.75);arc(-5.75,-PI*.75)
  const flat=lane==='C2 flat',r=manual?5.2:6.6
  drive(Z()+(flat?26:manual?35.25:35)-r);check(4)
  arc(r,PI/2)
  if(manual){
   const R=16,a=Math.acos(1-.35/(2*R))
   arc(-R,-a);arc(R,a)
   drive(state.x+6.7515-front);stop();check(4,1);stop(true);check(4,2)
  }
  drive(state.x+45)
  check(4,manual?2:0)
  if(!done)throw Error('no finish '+lane)
  results.push([lane,score,state.x.toFixed(2),state.z.toFixed(2)])
 }
 return results
}
