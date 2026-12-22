// Steering by tilting the phone, held sideways like a steering wheel.
// The motion sensor says which way is up. Projected onto the picture, that gives how far the phone is
// turned, whichever way round it is held and however far it leans back.
const {abs,min,max,sign,sin,cos,atan2,hypot,PI}=Math,RAD=PI/180
const LEAN=.6 // how much a phone lying flat still reacts: raising one edge then steers too

// beta and gamma: the sensor's angles. screenAngle: how far the page is rotated from upright.
// turned: the game is drawn a quarter turn clockwise inside an upright page (phone.js).
// Returns degrees, positive when the phone is turned clockwise (to the right).
export function rollOf(beta,gamma,screenAngle=0,turned=false){
 const up=[-cos(beta*RAD)*sin(gamma*RAD),sin(beta*RAD),cos(beta*RAD)*cos(gamma*RAD)]
 const a=(screenAngle+(turned?90:0))*RAD,c=cos(a),s=sin(a)
 const right=up[0]*c-up[1]*s,top=up[0]*s+up[1]*c
 return atan2(-right,hypot(top,LEAN*up[2]))/RAD
}
// Finer around the middle, with a small rest zone for unsteady hands.
export function steerOf(roll,full){
 const v=min(1,max(0,(abs(roll)-1.2)/(full-1.2)))
 return sign(roll)*(.6*v+.4*v*v)
}

export function tiltSteering(){
 const Sensor=globalThis.DeviceOrientationEvent
 let roll=0,at=0,live=false,pending=null,asked=false
 const turned=()=>{try{return parent!==self&&parent.innerHeight>parent.innerWidth}catch{return false}}
 function read(e){
  if(e.beta==null||e.gamma==null)return
  const now=performance.now(),r=rollOf(e.beta,e.gamma,globalThis.orientation??screen.orientation?.angle??0,turned())
  roll+=(r-roll)*(live?1-Math.exp(-min(100,now-at)/35):1);at=now;live=true
 }
 return {
  get live(){return live},get asked(){return asked},get roll(){return roll},
  steer:full=>steerOf(roll,full),
  // iPhones show a question the first time, and only during a tap. Resolves to whether tilting works.
  ask(){
   if(live)return Promise.resolve(true)
   return pending??=(async()=>{
    asked=true
    if(!Sensor||!isSecureContext)return false
    try{if(Sensor.requestPermission&&await Sensor.requestPermission()!=='granted')return false}catch{return false}
    addEventListener('deviceorientation',read)
    // Browsers without the sensor either send nothing or one empty event.
    for(let i=0;i<16&&!live;i++)await new Promise(r=>setTimeout(r,50))
    return live
   })().finally(()=>{pending=null})
  }
 }
}
