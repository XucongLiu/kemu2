// SI units. Vehicle position refers to the body centre, path integration to the rear axle.
import {corner,transferRate} from './suspension.js'
const {abs,sign,min,max,sin,cos,tan,atan,hypot}=Math
const clip=(v,m)=>max(-m,min(v,m))
export function chassis(){
 return {springs:[-1,1].flatMap(side=>[-1.354,1.25].map(z=>({z,x:side*(z<0?.73:.75),travel:0,velocity:0,spin:0,ground:0}))),
  roll:0,pitch:0,lift:0,accel:0,lateral:0,yawRate:0,rpm:820,gas:0,brake:0}
}
// The speed (m/s) an automatic, or first gear, settles at with no gas on level ground.
export const CREEP=1.267
export function dynamics(s,dt,{wb,maxSteer,rear,manual,gear,gas,brake,clutch,steer,pad,park,engine,height,road=false,creep:walk=CREEP}){
 const m=s.chassis,oldV=s.v,turning=abs(steer)>.01
 // A physical wheel reports absolute position. Keys turn at a finite hand speed.
 const sensitivity=road?1/(1+.012*s.v*s.v):1
 const command=steer*sensitivity
 s.wheel=pad&&!road?command:s.wheel+clip(command-s.wheel,dt*(turning?1.14*sensitivity:1.55))
 const curvature=tan(maxSteer*s.wheel)/wb
 const forward=gear==='D'||Number(gear)>0,dir=gear==='R'?-1:forward?1:0
 if(road&&!manual&&forward){
  // Shift hysteresis avoids gear hunting near each threshold.
  let g=m.autoGear||1
  if(s.v>[0,5.8,9.2,13,16,Infinity][g])g++
  else if(s.v<[0,0,4.2,7.7,11,14][g])g--
  m.autoGear=g
 }
 const ratio=[0,1,.61,.41,.31,.25][manual?Number(gear):road&&forward?m.autoGear:1]||1
 s.c+=clip(clutch-s.c,dt*(clutch>s.c?5:.96))
 const coupled=manual?max(0,min(1,(.78-s.c)/.57)):1
 const a=cos(s.a),b=sin(s.a)
 const grade=(height(s.z+a*rear,s.x+b*rear)-height(s.z-a*(wb-rear),s.x-b*(wb-rear)))/wb
 // Progressive pedal response makes small corrections around the idle creep speed possible.
 m.gas+=(gas-m.gas)*(1-Math.exp(-dt*11))
 m.brake+=(brake-m.brake)*(1-Math.exp(-dt*20))
 const drive=m.gas*(.45+.55*m.gas),wheelSpeed=dir*s.v
 // The idle pull is the same for every creep speed, so a slow one still climbs the ramp.
 const idle=walk/(1-(.125+.012*walk*walk)/2.094),creep=clip((idle/(manual?ratio:1)-wheelSpeed)*2.094/idle,1.45)
 const torque=drive*3.26+max(-.41,creep)*(1-drive)
 const resistance=.125+(road?.0015:.012)*s.v*s.v+(park||gear==='P'?13:m.brake*8.15)
 const longitudinal=engine?dir*coupled*ratio*torque:0
 let next=s.v+dt*(longitudinal+9.81*grade/hypot(1,grade))
 next-=clip(next,resistance*dt)
 s.v=min(road?min(19.45,12/ratio):6,max(-3.6,next))
 // Below walking pace the instantaneous centre of rotation is set by the steering rack.
 // At speed response builds over a short relaxation time and tire grip limits yaw.
 const target=clip(s.v*curvature,6.2/max(.1,abs(s.v)))
 const blend=max(0,min(1,(abs(s.v)-1.5)/2.2))
 m.yawRate=target+(m.yawRate-target)*blend*Math.exp(-dt/.118)
 s.k=curvature
 const da=abs(s.v)<1.5?s.v*dt*curvature:m.yawRate*dt,ds=s.v*dt
 s.x-=ds*sin(s.a+da/2)+rear*(sin(s.a+da)-b)
 s.z-=ds*cos(s.a+da/2)+rear*(cos(s.a+da)-a)
 s.a+=da
 m.accel+=((s.v-oldV)/dt-m.accel)*(1-Math.exp(-dt*transferRate()))
 m.lateral+=(m.yawRate*s.v-m.lateral)*(1-Math.exp(-dt*17))
 // Feed the tachometer and the sound mixer the same crank speed. The automatic
 // converter slips under load at parking speeds, then follows the driven axle.
 const shaft=abs(s.v)*ratio*510
 const free=810+drive*2450
 const inGear=manual
  ? free+(max(810,shaft)-free)*coupled
  : max(810+drive*950,shaft+drive*max(160,840-shaft*.22))
 const targetRpm=dir?inGear:free
 m.rpm=engine?m.rpm+(targetRpm-m.rpm)*(1-Math.exp(-dt*(targetRpm>m.rpm?8:5.4))):0
 // Four independent dampers. Wheel contact follows the road, vertical motion of
 // the sprung body follows slope changes, dive, squat and lateral load transfer.
 const slope=atan(-grade)
 m.lift=m.roll=m.pitch=0
 for(const spring of m.springs){
  const {x,z}=spring
  const roadZ=s.z+z*cos(s.a)-x*sin(s.a)
  const axleV=s.v+x*m.yawRate
  spring.spin-=sign(s.v)*hypot(axleV,(rear-z)*m.yawRate)*dt/.302
  const uneven=.0018*sin(s.x*2.35+s.z*2.8+z*2.8+x)+.0012*sin(roadZ*5.7)
  const ground=height(roadZ,s.x+x*cos(s.a)+z*sin(s.a))+uneven
  spring.ground=ground
  const load=-m.accel*z*.0064-m.lateral*x*.012
  if(!spring.ready){spring.travel=ground;spring.ready=true}
  corner(spring,ground,load,dt)
  spring.travel=ground+clip(spring.travel-ground,.11)
  m.lift+=spring.travel*.25
  m.pitch+=(z<0?1:-1)*spring.travel/(2*wb)
  m.roll+=spring.travel/(4*x)
 }
 m.pitch=atan(m.pitch);m.roll=atan(m.roll)
 m.slope=slope
 const stallSpeed=!road&&gear==='2'?.14:.29
 return manual&&dir&&coupled>.93&&wheelSpeed<stallSpeed*min(1,walk/CREEP)&&gas<.17&&engine
}
