window.tests=()=>{
 const results=[]
 function drive(distance,wheel){
  state.wheel=steer=wheel;gear=distance<0?'R':'D';gas=brake=0
  for(let i=0;i<round(abs(distance)*100);i++){state.v=sign(distance);step(.01)}
 }
 function halt(){state.v=0;gear='N';step(.01)}
 function check(label){results.push([label,phase,score,done,state.x.toFixed(2),state.z.toFixed(2),$('log').textContent])}
 let arc=turnR*PI/2
 reset();drive(-(9-rear-turnR),0);drive(-arc,-1);drive(-(3.85-(turnR-3.35)),0);halt();check('right bay')
 drive(3.85-(turnR-3.35),0);drive(arc,1);drive(4,0);check('left exit')
 drive(-4,0);drive(-arc,1);drive(-(3.85-(turnR-3.35)),0);halt();check('left bay')
 drive(3.85-(turnR-3.35),0);drive(arc,-1);drive(4,0);check('right exit')
 item=1;reset();let a=Math.acos(1-2.552/(2*turnR))
 drive(-(7-2*turnR*sin(a)),0);drive(-a*turnR,-1);drive(-a*turnR,1);halt();check('parallel')
 signal=1;drive(a*turnR,1);drive(a*turnR,-1);drive(3,0);check('parallel exit')
 item=2;reset();drive(7.25,0);drive(5.75*PI*.75,-atan(wb/5.75)/maxSteer);drive(5.75*PI*.75,atan(wb/5.75)/maxSteer);drive(4,0);check('curve')
 item=3;reset();signal=-1;drive(8.25-turnR,0);drive(arc,-1);drive(6,0);check('corner')
 return results
}
