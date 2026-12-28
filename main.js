import {tr,lang,applyDom,setLang,addTranslations} from './i18n.js'
import {createMenu,MENU_EN} from './menu.js'
import {createTutorial,TUTORIAL_EN} from './tutorial.js'
import {suspension,setSuspension} from './suspension.js'
import {acoustics} from './audio.js'
import {music} from './music.js'
import {surfaces} from './surface.js'
import {steeringFeel} from './feedback.js'
import {steerArc} from './steer-arc.js'
import {creepSlider} from './creep.js'
import {route,layouts,approach,nav} from './layout.js'
import {wheelControls} from './wheel-controls.js'
import {chassis,dynamics,CREEP} from './dynamics.js'
import {rallyStage} from './rally.js'
import {BIOMES,goals,medalOf} from './biomes.js'
import {coDriver,beep} from './pace.js'
import {recorder,replay,ghostCar} from './ghost.js'
import {lessons} from './lesson.js'
import {lessonView} from './lesson-view.js'
import {roadWorld} from './road-world.js'
import {roadControls} from './road-controls.js'
import {roadExam} from './road-exam.js'
import {rallyChassis,rallyDynamics} from './rally-dynamics.js'
import {touch,TOUCH_EN,touchText} from './device.js'
import {touchControls} from './touch.js'
import * as T from 'three'
import {valley} from './valley.js'
import {sedan,DOOR} from './sedan.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const $=id=>document.getElementById(id),{sin,cos,tan,atan,atan2,abs,min,max,sign,hypot,PI,round}=Math,V=T.Vector3,clamp=(x,l=-1,h=1)=>max(l,min(h,x)),rad=PI/180
const canvas=document.querySelector('canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(67,1,.025,240)
let sharpness=min(devicePixelRatio,touch?1.5:1.45)
renderer.setPixelRatio(sharpness);renderer.setSize(innerWidth,innerHeight,false)

function group(p=scene){let g=new T.Group();p.add(g);return g}
const mats=new Map(),glass=new T.MeshStandardMaterial({color:0x263e50,metalness:.4,roughness:.16})
function mesh(p,geo,c,x=0,y=0,z=0){
 if(!mats.has(c))mats.set(c,c.isMaterial?c:new T.MeshStandardMaterial({color:c,roughness:.84,envMapIntensity:.46}))
 let m=new T.Mesh(geo,mats.get(c));m.position.set(x,y,z);p.add(m);return m
}
const box=(p,c,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z)
function tex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function signboard(p,x,y,z,w,h,str,color='#1165a6'){
 let map=tex(768,144,c=>{c.fillStyle=color;c.fillRect(0,0,768,144);c.strokeStyle='white';c.lineWidth=5;c.strokeRect(7,7,754,130);c.fillStyle='white';c.textAlign='center';c.font='bold 80px Microsoft YaHei';c.fillText(str,384,100,725)})
 return mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}),x,y,z)
}
let seed=197
function random(){return (seed=seed*16807%2147483647)/2147483647}
const {road,reflection,dir,yard,weather,stage,rallyWeather,sky}=valley({scene,renderer,mesh,group,box,tex,random,signboard})
const L=4.501,W=1.704,wb=2.604,front=2.2505,rear=1.25,half=W/2,turnR=Math.sqrt(5.65**2-wb**2)-.73,maxSteer=atan(wb/turnR)
const names=['倒车入库','侧方停车','曲线行驶','直角转弯','坡道定点停车和起步']
const whole=group(),course=[]
let autoStall=0,onRoad=false,city,exam3,kit,savedSource=null,biome=0,drone=null,lastRender=0
let rally=false,stageWorld=null,lap={},full=false,entering=false,updateNav,field,lines=[],item=0,stages=[],state={},mode=0,exam=false,score=100,phase=0,elapsed=0,started=false,done=false,errors=new Set(),guide='',signal=0,park=false,engine=true,gear='P',manual=false,resultFn=null
let trial={}
const start=[[7.9,-4.4,-PI/2],[7,-1.3,-PI/2],[0,6,0],[-.65,7,0],[.55,5,0]]
const slope=z=>z>=1.5?0:z>=-1.5?(1.5-z)**2/60:z>=-18.5?-z*.1:z>=-21.5?2-(21.5+z)**2/60:2
const hill=z=>slope(full&&z< -22?-44-z:z)
const height=(z,x=state.x)=>onRoad?0:rally?stageWorld.height(z,x):full?(abs(z+35)<=2.31?hill(x):0):item===4?hill(z):0
const surface=z=>item===4?hill(z):0
let rallySeed=7
const rallyRandom=()=>(rallySeed=rallySeed*16807%2147483647)/2147483647
let rallyNav=null,yardView=null
const mapName=()=>BIOMES[biome][lang]
const bestKey=(i=biome)=>'rallyBest:'+BIOMES[i].id
function chooseBiome(i){
 const next=Number.isInteger(+i)&&BIOMES[+i]?Number(i):0
 if(biome===next)return
 biome=next
 if(stageWorld){scene.remove(stageWorld.group);stageWorld.dispose?.();stageWorld=null;rallyNav=null}
}
function rallyWorld(){
 if(!stageWorld){rallySeed=7+biome*151;stageWorld=rallyStage({scene,tex,random:rallyRandom,biome});stageWorld.group.visible=false}
 return stageWorld
}
const params=new URLSearchParams(location.search)
let auto=params.has('auto'),cine=null,timeScale=+params.get('speed')||1
// ?capture: the page stops advancing on its own; kemu.tick(dt) steps exactly dt per call so a
// recorder can take one screenshot per video frame. Each tick returns what the audio mixer saw.
const recording=params.has('capture'),now=()=>recording?captureClock:performance.now()
let captureClock=0
const clock=t=>{const m=Math.floor(t/60);return m+':'+(t-m*60).toFixed(1).padStart(4,'0')}
const stripe=c=>new T.MeshStandardMaterial({color:c,roughness:.82,envMapIntensity:.46,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-.45})
const gold=stripe(0xffb019),white=stripe(0xfafaf0)
function line(x,z,X,Z,c=gold,check=true,width=.15){
 let dy=surface(Z)-surface(z),len=hypot(X-x,Z-z)
 let m=box(field,c,(x+X)/2,(surface(z)+surface(Z))/2+.004,(z+Z)/2,width,.009,hypot(len,dy)+.01)
 m.receiveShadow=true;m.rotation.order='YXZ';m.rotation.y=atan2(X-x,Z-z);m.rotation.x=-atan2(dy,len)
 if(check)lines.push([x,z,X,Z])
}
function path(list,c=gold,check=true){for(let i=1;i<list.length;i++)line(...list[i-1],...list[i],c,check)}
// Dashes with gaps of .25 m between them; the first and the last one reach the ends.
function dashed(x,z,X,Z,c=white,dash=.5){
 const len=hypot(X-x,Z-z),n=max(1,round((len+.25)/(dash+.25))),on=(len-(n-1)*.25)/n,dx=(X-x)/len,dz=(Z-z)/len
 for(let i=0;i<n;i++){const t=i*(on+.25);line(x+t*dx,z+t*dz,x+(t+on)*dx,z+(t+on)*dz,c,false)}
}
function build(){
 whole.traverse(m=>{if(!m.isMesh)return
  m.geometry.dispose();if(m.material.map&&m.material!==road){m.material.map.dispose();m.material.dispose();mats.delete(m.material)}
 })
 whole.clear();stages=[];yard(full);whole.visible=!rally&&!onRoad
 const current=item
 for(const i of full?route:[current]){
  item=i;field=group(whole);lines=course[i]=[]
  if(full){field.matrix.copy(layouts[i].matrix);field.matrixAutoUpdate=false}
  buildItem()
 }
 if(full){
  item=-1;field=group(whole)
  const arrow=(x,z,a)=>{
   for(const k of [-1,1])line(x,z,x+.92*sin(a)+.52*k*cos(a),z+.92*cos(a)-.52*k*sin(a),white,false,.115)
  }
  for(const z of [-27.75,-24.25])line(-46,z,3,z,gold,false)
  for(const x of [-14,-30])arrow(x,-26,PI/2)
  for(const z of [1,6])arrow(-37.95,z,PI)
  for(const x of [-28,10,14])arrow(x,15.2,-PI/2)
  arrow(28.65,-4,0);arrow(9,-18,0);arrow(9,-29,0)
  // Guides are separate from the yellow scored boundaries.
  for(const [x,z,r,a] of [[-32.5,8.7,6.5,PI],[2.43,-19.4,6.6,0],[2.43,-28.4,6.6,0]]){
   for(const k of [-1,1])for(let n=0;n<10;n+=2){
    let u=r+k*2.15
    const corner=t=>[x+u*cos(a-t*PI/20),z+u*sin(a-t*PI/20)]
    line(...corner(n),...corner(n+1),white,false,.11)
   }
  }
  for(let j=0;j<=8;j++)line(-45,-37+j*1.5,-45,-36.25+j*1.5,white,false,.45)
  for(const [x,z,a,label] of [[-32,-11,0,'01  倒车入库'],[-16,11,-PI/2,'02  侧方停车'],[21,10,-PI/2,'03  直角转弯'],[33,-7,0,'04  曲线行驶'],[9,-39,0,'← C1  坡道起步'],[3,-30,0,manual?'↑ C1  直行上坡':'← C2  平道'],[-48,-30,PI/2,'终  点']]){
   const board=signboard(field,x,2.4,z,4.7,.93,label,label.includes('C2')?'#08746c':'#185584');board.rotation.y=a
   box(field,0x838991,x,1,z,.082,2,.082)
  }
  updateNav=nav($('map'),stages,manual)
 }
 item=current;lines=course[item]
 yardView??=$('map').getAttribute('viewBox')
 if(rally)rallyNav=stageWorld.minimap($('map'))
 else $('map').setAttribute('viewBox',yardView)
 $('map').style.display=full||rally?'block':'none'
 renderer.shadowMap.needsUpdate=true
}
function buildItem(){
 if(!item){
  let a=1.152,b=5.201,d=6.7515
  path([[-15,0],[-a,0],[-a,b],[a,b],[a,0],[15,0]])
  line(-15,-d,15,-d)
  // Long dashes: from the start only the last piece shows below the left mirror, and it is what the driver aims with.
  for(let s of [-1,1])dashed(s*(a+d),0,s*(a+d),-d,white,.75)
  dashed(-a,0,a,0)
 }else if(item===1){
  let a=3.87575
  path([[-12,0],[-a,0],[-a,2.504],[a,2.504],[a,0],[14,0]])
  line(-12,-3.356,14,-3.356)
  dashed(-a,0,a,0,gold)
 }else if(item===2){
  let x=0,z=0,a=0
  for(let s of [1,-1])for(let j=0;j<80;j++){
   stages.push([x,z,a]);const da=PI*.75/80*s
   x+=5.75*s*(cos(a)-cos(a+da));z+=5.75*s*(sin(a)-sin(a+da));a+=da
  }
  stages.push([x,z,0])
  for(let s of [-1,1]){
   let w=s*1.75
   path([[w,full?7.55:10],...stages.map(([x,z,a])=>[x+w*cos(a),z+w*sin(a)]),[x+w,z-(full?3:10)]])
  }
 }else if(item===3){
  path([[-1.802,11],[-1.802,-1.802],[15,-1.802]])
  path([[1.802,11],[1.802,1.802],[15,1.802]])
 }else{
  for(let i=0;i<(full?96:70);i++){
   let z=2-i*.5,h=surface(z),H=surface(z-.5)
   let m=box(field,0x7d8184,0,(h+H)/2-.051,z-.25,4.6,.1,hypot(.5,H-h)+.001);m.receiveShadow=true;m.rotation.x=atan2(H-h,.5)
   if(full&&min(h,H)>.06){
    const fill=box(field,0x69717d,0,min(h,H)/2-.06,z-.25,4.59,min(h,H),.502)
    fill.receiveShadow=true
   }
   for(let x of [-1.75,1.75])line(x,z,x,z-.5)
  }
  for(let x of [-1.75,1.75])line(x,2,x,full?4:10)
  line(-1.75,-6.7515,1.75,-6.7515,gold,false)
  for(let z of [-6.2515,-7.2515])dashed(-1.75,z,1.75,z)
  dashed(1.45,-1.7515,1.45,-6.7515)
  for(let i=0;i<7;i++)box(field,i%2?white:0xdd3322,1.97,.78+.2*i,-6.7515,.09,.2,.09)
 }
 const sx=item===2?-4:item===3?5:item===4?-4:0,sz=item===4?-11:-10
 if(!full){signboard(field,sx,2.5,sz,5,.95,'0'+(item+1)+'  '+names[item])
 box(field,0x838991,sx,1,sz,.08,2,.08)}
 for(let mat of new Set(field.children.map(m=>m.material))){
  let list=field.children.filter(m=>m.material===mat)
  if(list.length<3)continue
  let gs=list.map(m=>{m.updateMatrix();return m.geometry.applyMatrix4(m.matrix)})
  mesh(field,mergeGeometries(gs),mat).receiveShadow=true
  list.forEach(m=>{m.geometry.dispose();field.remove(m)})
 }
}
const {car,body,outside,doors,heads,cockpit,tires,steering,needles,running,lights,instrument}=sedan({scene,mesh,group,box,tex,reflection,glass,dir})
const mirrorCamera=new T.PerspectiveCamera(),overlay=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,2)
const tile=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 depthTest:false,depthWrite:false,transparent:true,
 uniforms:{feed:{value:null},aspect:{value:1},side:{value:0}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 v;uniform sampler2D feed;uniform float aspect,side;
 void main(){
  vec2 p=(v-.5)*vec2(aspect,1.);
  p.x*=1.+side*.032*p.y;
  float corner=side==0.?.116:.193;
  vec2 d=abs(p)-vec2(.5*aspect,.5)+corner;
  float edge=min(max(d.x,d.y),0.)+length(max(d,0.))-corner;
  if(edge>0.)discard;
  vec3 c=texture2D(feed,vec2(1.-v.x,v.y)).rgb;
  c*=vec3(.94,1.,1.04)*(1.-.09*dot(p,p));
  vec3 border=mix(vec3(.006,.009,.014),vec3(.125,.138,.145),smoothstep(.26,.5,p.y));
  c=mix(c,border,smoothstep(-.044,-.035,edge));
  gl_FragColor=vec4(c,1.-smoothstep(-.009,0.,edge));
  #include <colorspace_fragment>
 }`
}));overlay.add(tile)
// The glass of the two door mirrors: the same picture, on the car itself.
const doorGlass=[-1,1].map((s,i)=>{
 const h=DOOR.h-.018,w=DOOR.w-.018,m=tile.material.clone()
 m.depthTest=true;m.vertexShader='varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
 m.uniforms.aspect.value=w/h;m.uniforms.side.value=s
 const g=new T.Mesh(new T.PlaneGeometry(w,h),m);g.position.z=.0008;heads[i].add(g)
 return g
})
const mirrors=[-1,0,1].map(s=>{
 const t=touch?new T.WebGLRenderTarget(s?288:320,s?160:94):new T.WebGLRenderTarget(s?448:512,s?248:150)

 return {s,t}
})
doorGlass.forEach((g,i)=>g.material.uniforms.feed.value=mirrors[i*2].t.texture)
// Phones refresh one mirror per frame; stale counts the frames until all three are current.
let mirrorTurn=0,stale=0,underMirror=0
const glassAt=[]
const corner=new V()
// Where the glass of a door mirror is on the screen, or nothing when a part of it is out of view.
function doorAt(g,w,h){
 let l=w,r=0,t=h,b=0
 for(const x of [-.5,.5])for(const y of [-.5,.5]){
  corner.set(x*g.geometry.parameters.width,y*g.geometry.parameters.height,0)
  g.localToWorld(corner).project(cam)
  if(corner.z>1||abs(corner.x)>1||abs(corner.y)>1)return null
  const u=(corner.x+1)*w/2,v=(1-corner.y)*h/2
  l=min(l,u);r=max(r,u);t=min(t,v);b=max(b,v)
 }
 return [l,t,r-l,b-t]
}
const ghost=ghostCar({scene,car,parts:[outside,doors,...tires]})
const tutor=lessons({wb,maxSteer,front,rear,half}),coach=lessonView({scene,tex,car,outside,doors,height:(z,x)=>height(z,x),shape:{wb,front,rear,half,trackF:.73,trackR:.75,radius:.302},ghostCar})
cam.layers.enable(1)
const defaults=[119,0,69,23,22,23,22,0,5]
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('k2'+k))??d}catch{return d}}
const save=(k,v)=>{try{localStorage.setItem('k2'+k,JSON.stringify(v))}catch{}}
let view=read('view',[...defaults]),look=0,tilt=0,orbit=.43,orbitY=2.23
function controls(){
 $('sliders').innerHTML=''
 ;['视点高度','座椅前后','垂直视角','左镜外偏','左镜下倾','右镜外偏','右镜下倾','中央镜左右','中央镜下倾'].forEach((name,i)=>{
  let label=document.createElement('label')
  label.innerHTML=tr(name)+'<input type="range" min="'+[105,-15,48,0,0,0,0,-24,-8][i]+'" max="'+[136,18,85,40,44,40,44,24,24][i]+'" value="'+view[i]+'"><b>'+view[i]+'</b>'
  label.querySelector('input').oninput=e=>{view[i]=+e.target.value;label.lastChild.textContent=view[i];save('view',view)}
  $('sliders').append(label)
 })
}
controls();$('defaults').onclick=()=>{view=[...defaults];save('view',view);controls()}
const worldPos=(x,y,z)=>body.localToWorld(new V(x,y,z))
function render(){
 if(mode!==4)drone=null
 let w=innerWidth,h=innerHeight
 const m=state.chassis
 const roadY=height(state.z)
 car.position.set(state.x,roadY+.002,state.z)
 car.rotation.set(0,state.a,0)
 body.position.y=m.lift-roadY
 body.rotation.set(m.pitch,0,m.roll,'YXZ')
 needles[0].rotation.z=2.3-m.rpm*.000575
 needles[1].rotation.z=2.3-min(abs(state.v)*3.6,178)/160*4.6
 steering.rotation.z=state.wheel*3*PI
 tires.forEach((t,i)=>{
  const spring=m.springs[i]
  t.position.y=.302+spring.ground-roadY
  t.children[0].rotation.x=spring.spin
  if(t.position.z<0)t.rotation.y=atan(wb*state.k/(1+t.position.x*state.k))
 })
 car.updateMatrixWorld();car.userData.project(state.a,height,state.x,state.z)
 cockpit.visible=mode===0;doors.visible=true;doorGlass.forEach(g=>g.visible=!mode);running.visible=outside.visible=!cockpit.visible;lights(gear,brake>.08||park,signal,now()%820<410,activeNight(),onRoad?exam3.c.lights:activeNight(),exam3?.c.beam,exam3?.c.hazard)
 instrument(gear,(abs(state.v)*3.6).toFixed(1),signal,performance.now()%820<410,park)
 // A tall (phone) screen keeps the car and the road in view: wider lens, chase camera further back.
 const tall=h>w
 cam.near=mode?.32:.025;cam.far=rally?1500:onRoad?480:240;cam.aspect=w/h;cam.fov=mode===0?min(100,view[2]*(tall?1.35:1)) :mode===1?(tall?62:43):mode===3?(tall?42:30):45
 // A narrow window widens the view until the left door mirror is in it.
 if(!mode&&!touch&&!onRoad&&!rally&&!tall)cam.fov=min(100,2/rad*atan(tan(cam.fov*rad/2)*max(1,1.8*h/w)))
 if(menuScene&&w>h*1.12)cam.setViewOffset(w,h,-w*.205,h*.035,w,h)
 else if(cam.view?.enabled)cam.clearViewOffset()
 cam.updateProjectionMatrix();cam.up.set(0,1,0)
 if(!mode){
  cam.position.copy(worldPos(-.365,view[0]/100,.144+view[1]/100))
  body.getWorldQuaternion(cam.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(-.137+tilt,glance*1.14+look,0,'YXZ')))
 }else if(mode===1){const r=7.46*(tall?1.3:menuScene?1.06:1);cam.position.copy(car.localToWorld(new V(r*sin(orbit),orbitY*(tall?1.35:1),r*cos(orbit))))
  cam.lookAt(car.localToWorld(new V(0,.85,-.51)))}
 else if(mode===4)chase(tall)
 else if(mode===3){
  const w=stageWorld,L=w.length
  if(!cine||!cine.hold&&(lap.s-cine.s+L)%L<L/2&&(lap.s-cine.s+L)%L>22)cine=pickCine()
  cam.position.set(cine.x,cine.y,cine.z);cam.lookAt(car.position.x,car.position.y+.7,car.position.z)
 }
 else{cam.up.set(0,0,-1);cam.position.copy(car.position).add(new V(0,19,0));cam.lookAt(car.position)}
 if(onRoad&&!paused&&!dialog.open&&!mode&&!done){
  cam.updateMatrixWorld()
  kit.update({...exam3.c,look,tilt,park,signal,engine,mode})
 }else kit?.hide()
 sky.position.copy(cam.position)
 renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);renderer.render(scene,cam)
 if(mode)return
 // In the yard on a computer the mirrors on the doors do the work; a picture stands in for one that is out of view.
 const onDoor=touch||onRoad||rally?[]:doorGlass.map(g=>doorAt(g,w,h))
 cockpit.visible=doors.visible=false;running.visible=outside.visible=true
 mirrorTurn=(mirrorTurn+1)%3
 for(let {s,t} of mirrors){
  const i=s<0?3:s>0?5:7
  mirrorCamera.position.copy(worldPos(s*1.02,s?1.12:1.28,s?-.61:2.33))
  body.getWorldQuaternion(mirrorCamera.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(-view[i+1]*rad,PI+(s||1)*view[i]*rad,0,'YXZ')))
  mirrorCamera.near=.085;mirrorCamera.aspect=t.width/t.height;mirrorCamera.fov=s?47:23;mirrorCamera.updateProjectionMatrix()
  if(!touch||mirrorTurn===s+1){renderer.setRenderTarget(t);renderer.render(scene,mirrorCamera);renderer.setRenderTarget(null)}
  const real=s&&onDoor[s<0?0:1]
  // With the head turned, the far side is not looked at; its own mirror is too small for the picture to go.
  if(!touch&&!onRoad&&!rally&&s*(glance*1.14+look)>.5){glassAt[s+1]=null;continue}
  if(real&&real[2]*real[3]>.016*w*h&&(focus!==s+2||glance)){glassAt[s+1]=real.map(round);continue}
  const width=round(min(w*(s?.208:.19),h*(s?.403:.37))*(focus===s+2?1.56:1)),hh=round(width/mirrorCamera.aspect)
  const edge=touch?ui.inset:{l:4,r:4,t:0,b:0}
  const x=s<0?10+edge.l:s>0?w-width-10-edge.r:round(w*(touch?.5:.517)-width/2),y=s?touch?round(clamp(h*.39,118,176)+edge.b+17):round(h*.342):h-hh-(touch?54+edge.t:w<1050?74:13)
  glassAt[s+1]=[x,h-y-hh,width,hh]
  if(!s&&underMirror!==h-y){underMirror=h-y;document.body.style.setProperty('--under-mirror',underMirror+'px')}
  tile.material.uniforms.aspect.value=mirrorCamera.aspect
  tile.material.uniforms.side.value=s
  tile.material.uniforms.feed.value=t.texture
  renderer.autoClear=false;renderer.setScissorTest(true)
  renderer.setScissor(x,y,width,hh);renderer.setViewport(x,y,width,hh);renderer.render(overlay,flat);renderer.autoClear=true;renderer.setScissorTest(false)
 }
}
onresize=()=>{renderer.setSize(innerWidth,innerHeight,false);rendered=''}
// Swipe distances come from clientX/Y: iOS leaves movementX at 0 for touches.
let grab=null
canvas.onpointerdown=e=>{if(grab)return;drag=0;grab={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)}
canvas.onlostpointercapture=e=>{if(grab?.id===e.pointerId)grab=null}
canvas.onpointerup=e=>{
 if(grab?.id!==e.pointerId)return
 grab=null
 if(drag>=(touch?9:6)||e.button||dialog.open||paused)return
 if(touch)tapped(e.clientX,e.clientY)
 else if(onRoad)interact()
}
// Phone taps: a mirror enlarges (on the road test it is also a glance to that side), a cockpit part works.
function tapped(x,y){
 const hit=mode?-1:glassAt.findIndex(r=>r&&x>r[0]-6&&x<r[0]+r[2]+6&&y>r[1]-6&&y<r[1]+r[3]+6)+1
 if(hit>0){if(onRoad){peek=hit;peekUntil=performance.now()+1100}else focus=focus===hit?0:hit;return}
 if(!onRoad||mode||done)return
 const id=kit.pick(x,y)
 if(id)kit.select(id)
}
canvas.onpointermove=e=>{
 if(grab?.id!==e.pointerId)return
 const dx=e.clientX-grab.x,dy=e.clientY-grab.y;grab.x=e.clientX;grab.y=e.clientY;drag+=hypot(dx,dy)
 if(mode===1){orbit-=dx*.006;orbitY=clamp(orbitY+dy*.018,1.12,8);return}
 look=clamp(look-dx*.005,onRoad?-2.8:-1.58,onRoad?2.8:1.58);tilt=clamp(tilt-dy*.004,onRoad?-1.35:-.55,.65)
}
canvas.ondblclick=()=>{look=tilt=0;orbit=.43;orbitY=2.23}
const keys=new Set(),src=$('source'),idx=$('idx'),dialog=$('settings')
const local=location.hostname==='127.0.0.1'&&location.port==='18753'
const wheel=wheelControls({read,save})
let handHeld=false,peek=0,peekUntil=0
let paused=false,focus=0,glance=0,noticeUntil=0
function notice(msg){$('toast').textContent=msg;noticeUntil=now()+1650}
const force=steeringFeel({$,local,read,save,notice})
const ground=surfaces({scene,tex,height,random}),audio=acoustics(),tunes=music()
let musicVolume=read('music',40),voiceVolume=read('voice',80)
const HOLD=3.7,JUMP=5 // seconds from the start line to green, and the penalty for leaving early
const codriver=coDriver({text:(zh,en)=>textFor(zh,en),english:()=>lang==='en',context:()=>audio.context})
const roadAtmosphere={cloud:.22,fog:new T.Color(0xffe6c6),density:.0048,sun:new T.Color(0xffdfad),sunI:2.45,amb:1.04}
let alerts=read('alerts',true),teach=read('teach',false),trails=read('trails',false),slider=read('slider',true)
const activeNight=()=>rally?(lap.night??BIOMES[biome].night):onRoad?false:night
let season=read('season',0),night=read('night',false)
function climate(){
 if(!rally&&!onRoad)weather(season,night)
 $('env').textContent=(rally?mapName():tr(['春 · 晴','夏 · 雨','秋 · 叶','冬 · 雪'][season]))+(activeNight()?' ☾':'')
 $('night').checked=night
 Array.from($('seasons').children).forEach((b,i)=>{
  b.classList.toggle('active',i===season)
  b.onclick=()=>{season=i;if(!rally&&!onRoad)ground.setSeason(i);climate()}
 })
 // Three r160 uses per-material reflection intensity.
 scene.traverse(m=>{
  if(!m.material?.isMeshStandardMaterial||m.material.envMap)return
  const p=m.material
  p.userData.day??=p.envMapIntensity;p.envMapIntensity=p.userData.day*(activeNight()?.105:1)
 })
 save('night',night);save('season',season);rendered=''
}
$('night').onchange=()=>{night=$('night').checked;climate()}
$('volume').value=read('volume',45)
$('volume').oninput=()=>{$('level').textContent=$('volume').value+'%';save('volume',+$('volume').value)}
$('volume').oninput()
$('clearRubber').onclick=()=>{ground.clear();rendered=''}
function pause(){
 force.off()
 paused=!paused;keys.clear();ui?.release();arc?.release()
 $('toast').textContent=paused?tr('已暂停 · Esc 或选项键继续'):''
}
function wheelAction(k){
 if(menu.isOpen()){if(k==='8'&&!menuScene)resumeGame();return}
 if(k==='8'){if(full&&done){reset();return}if(done&&!paused&&(!exam||score>=80))$('next').click();else{pause();if(paused){$('toast').textContent='';menu.showPause()}else menu.hide()}return}
 if(paused)return
 if(k==='1'||k==='2')shift(k==='1'?-1:1)
 else if(k==='3')$('camera').click()
 else if(k==='4'){if(!rally)$('park').click()}
 else if(k==='5'){if(manual){engine=true;notice(tr('启动发动机'))}else select('R')}
 else if(k==='6'&&!manual)select('D')
 else if(k==='9'||k==='10')$(k==='9'?'right':'left').click()
 else if(k==='restart'){if(rally)checkpoint();else $('restart').click()}
 else if(k==='13')document.body.classList.toggle('minimal')
 else if(k==='HD'){look=tilt=focus=0;orbit=.43;orbitY=2.23}
 else if(k.startsWith('H')){
  const next={HL:1,HR:3,HU:2}[k];focus=focus===next?0:next
  if(mode){mode=0;$('camera').textContent=tr('驾驶室 C')}
 }else if(['11','12','24','25'].includes(k)||(+k>=14&&+k<=21)){
  notice(wheel.adjust(k,view));controls()
 }
}
let devices=[],previous=[],capture=false,conf,latest=0,brake=0,gas=0,clutch=0,steer=0,block=false
src.selectedIndex=local&&!touch?2:0
async function poll(){
 if(src.selectedIndex===2&&local)try{
 const res=await fetch('/wheel',{signal:AbortSignal.timeout(600)})
 devices=await res.json();latest=performance.now()
 }catch{devices=[]}
 setTimeout(poll,src.selectedIndex===2?18:400)
}
if(!touch)poll()
function button(b){return Number(b?.value??b??0)}
function change(){
 force.off()
 gear='P';if(state.v!==undefined){state.v=0;state.chassis.gas=0}if(manual){gear='N';park=true}
 previous=[];capture=false;wizard=null;keys.clear();idle()
}
function cfgKey(){return 'cal'+src.selectedIndex+(idx.options[idx.selectedIndex]?.text||'')}
function idle(){
 conf=read(cfgKey(),{axis:[0,1,5],base:[0,1,1],end:[1,-1,-1],inv:false,valid:false,up:1,down:0})
 $('axes').innerHTML='';$('range').textContent=tr('采集满舵与踏板行程')
 for(let [i,name] of ['转向','油门','制动'].entries()){
  const l=document.createElement('label')
  l.innerHTML=tr(name)+'<select>'+Array.from({length:16},(_,n)=>'<option>'+tr('轴 {n}',{n})+'</option>').join('')+'</select><meter min="-1" max="1"></meter>'+(i?'':'<span><input type="checkbox">'+tr('反转')+'</span>')
  const select=l.querySelector('select');select.selectedIndex=conf.axis[i]
  select.onchange=()=>{conf.axis[i]=select.selectedIndex;conf.valid=false;conf.zero=false}
  if(!i){let input=l.querySelector('input');input.checked=conf.inv;input.onchange=()=>{conf.inv=input.checked;save(cfgKey(),conf)}}
  $('axes').append(l)
 }

}
idle()
src.onchange=()=>{idx.innerHTML='';change()};idx.onchange=change
let pad=null,raw=[],wizard=null
const wiz=$('wizard')
function beginWizard(){
 if(!pad||src.selectedIndex<2)return alert(tr('请先连接并选择方向盘。'))
 wizard={axis:[],end:[],base:Array.from(pad.axes),waiting:false}
 conf.valid=false;capture=false
}
wiz.onclick=beginWizard
function detect(){
 if(!pad||!wizard)return
 const w=wizard,i=w.axis.length
 if(w.waiting){
  wiz.textContent=tr('请回正方向盘并松开踏板')
  if(pad.axes.some((x,j)=>abs(x-w.base[j])>.12))return
  if(i===3){
   conf={...conf,axis:w.axis,base:w.axis.map(j=>w.base[j]),end:w.end,inv:w.end[0]<w.base[w.axis[0]],valid:true,zero:true}
   save(cfgKey(),conf);wizard=null;idle();wiz.textContent=tr('自动识别完成 · 重新标定');return
  }
  w.waiting=false
 }
 wiz.textContent=tr(['向右打满方向盘，再回正','踩到底并松开油门','踩到底并松开制动'][i])
 let j=pad.axes.findIndex((x,n)=>!w.axis.includes(n)&&abs(x-w.base[n])>(i?1.5:.85))
 if(j>=0){w.axis.push(j);w.end.push(w.base[j]<pad.axes[j]?1:-1);w.waiting=true}
}
dialog.onclose=()=>{wizard=null;wiz.textContent=tr('自动识别 · 回正并松开踏板后点击')}

$('zero').onclick=()=>{
 if(!pad||new Set(conf.axis).size!==3||raw.some(x=>!Number.isFinite(x)))return alert(tr('请先连接设备，并选择三个不同的有效轴。'))
 conf.base=[...raw];conf.end=[...raw];conf.zero=true;conf.valid=false;capture=false;$('range').textContent=tr('采集满舵与踏板行程')
}
$('range').onclick=()=>{
 if(!conf.zero)return alert(tr('请先记录零位。'))
 if(capture){
  if(conf.end.some((x,i)=>abs(x-conf.base[i])<.25))return alert(tr('三个轴均需产生明显变化，请继续转动和踩踏。'))
  conf.valid=true;save(cfgKey(),conf)
 }
 capture=!capture;$('range').textContent=tr(capture?'保存标定':'采集满舵与踏板行程')
}
function inputs(dt){
 if(touch){
  if(auto&&rally&&!done){autopilot();return}
  const t=ui.input
  gas=t.gas;brake=t.brake;clutch=t.clutch;steer=-t.steer
  if(onRoad){focus=performance.now()<peekUntil?peek:0;glance=focus===1?1:focus===3?-1:0}
  return
 }
 if(onRoad&&src.selectedIndex>1){src.selectedIndex=0;src.onchange()}
 const n=src.selectedIndex,list=n===2?(performance.now()-latest<500?devices:[]):n?Array.from(navigator.getGamepads?.()||[]).filter(onRoad?standardPad:Boolean):[]
 if(Array.from(idx.options,o=>o.text).join('|')!==list.map(o=>o.id).join('|')){
  idx.replaceChildren(...list.map(o=>new Option(o.id)));idx.selectedIndex=max(0,list.findIndex(o=>/Thrustmaster/i.test(o.id)));change()
 }
 pad=list[idx.selectedIndex];raw=conf.axis.map(i=>pad?.axes[i])
 if(capture&&pad)raw.forEach((v,i)=>{if(abs(v-conf.base[i])>abs(conf.end[i]-conf.base[i]))conf.end[i]=v})
 if(dialog.open){detect();
  $('feed').textContent=tr(!n?'键盘模式':!pad?(n===2&&!local?'请从 Start-Wheel.cmd 启动方向盘连接器':'未检测到设备，请按一下设备按钮'):n===1?'标准手柄':capture?'正在采集，请打满左右方向并分别踩下两踏板':conf.valid?'已标定':conf.zero?'已记录零位，请采集行程':'请完成标定后行驶')
  $('raw').textContent=pad?pad.axes.map((x,i)=>i+': '+x.toFixed(2)).join('  ')+'  '+tr('按键')+' '+Array.from(pad.buttons,(b,i)=>button(b)>.5?i+1:'').join(' '):''
  $('axes').querySelectorAll('meter').forEach((m,i)=>m.value=raw[i]??0)
 }
 block=n>0&&(!pad||n>1&&(!conf.valid||raw.some(x=>!Number.isFinite(x))))
 if(auto&&rally&&!done){block=false;autopilot();return}
 const held=(...k)=>Number(k.some(x=>keys.has(x)))
 gas=held('w','arrowup');brake=held('s','arrowdown');clutch=held('shift');steer=held('a','arrowleft')-held('d','arrowright')
 const actions=wheel.poll(pad,n,conf,dialog,block)
 if(block){brake=1;gas=steer=0;glance=0;return}
 glance=Number(wheel.held('22'))-Number(wheel.held('23'))
 if(!rally&&!glance)glance=held('z')-held('x')
 if(manual&&wheel.held('6'))clutch=1
 if(onRoad&&!paused&&!dialog.open){
  glance=held('z')-held('x')
  focus=held('v')?2:glance===1?1:glance===-1?3:0
 }
 if(pad){
  let b=Array.from(pad.buttons,button)
  if(n===1){
   if(abs(pad.axes[0])>.09)steer=-pad.axes[0]
   if(onRoad&&!paused&&!dialog.open){
    if(abs(pad.axes[2])>.14)look=clamp(look-pad.axes[2]*dt*2.35,-2.8,2.8)
    if(abs(pad.axes[3])>.14)tilt=clamp(tilt-pad.axes[3]*dt*1.72,-1.35,.65)
    if(b[14]||b[15]){glance=b[14]?1:-1;focus=glance===1?1:3}
    if(b[11])focus=2
    if(b[10])clutch=1
   }
   gas=max(gas,b[7]||0);brake=max(brake,b[6]||0)}
  else{
   const axis=i=>clamp((raw[i]-conf.base[i])/(conf.end[i]-conf.base[i]),0,1)
   steer=clamp((raw[0]-conf.base[0])/abs(conf.end[0]-conf.base[0]))*(conf.inv?1:-1)
   if(abs(steer)<.012)steer=0
   gas=max(gas,axis(1));brake=max(brake,axis(2))
  }
  for(let k of actions)wheelAction(k)
  if(n===1&&dialog.open){
   const sliders=Array.from(dialog.querySelectorAll('input[type=range]')).filter(e=>e.offsetWidth)
   const i=Math.max(0,sliders.indexOf(document.activeElement))
   const pressed=j=>b[j]>.5&&previous[j]<=.5
   if(pressed(0)||pressed(1))dialog.close()
   else if(sliders.length){
    if(pressed(12)||pressed(13))sliders[(i+(pressed(12)?-1:1)+sliders.length)%sliders.length].focus()
    if(pressed(14)||pressed(15)){const s=sliders[i];s.focus();s.value=+s.value+(pressed(14)?-1:1);s.dispatchEvent(new Event('input'))}
   }
  }else if(n===1&&!paused)b.forEach((x,i)=>{if(x>.5&&previous[i]<=.5){
   if(onRoad){
    if(i===2){
     if(b[14]||b[15])act(b[14]?'left':'right')
     else interact()
    }
    if(i===1)submit()
    if(i===12||i===13)focusPart(i===12?-1:1)
    if(i===11&&exam3.c.phase==='start')act('mirror')
    if(i===8)act('horn')
   }
   if(i===9&&!menu.isOpen()){pause();$('toast').textContent='';menu.showPause()}
   if(i===4)shift(-1)
   if(i===5)shift(1)
   if(i===0)$('park').click()
   if(i===3)$('camera').click()
  }})
  previous=b
 }
}
let warning='',until=0
function warn(t){warning=t;until=performance.now()+2400}
function gears(){return manual?['R','N','1','2','3','4','5']:['P','R','N','D']}
function select(g){
 if(block||!g||gear===g)return
 if(rally){if((g==='R'||gear==='R'||g==='P')&&abs(state.v)>1)return warn(tr('请先停车'));gear=g;return}
 if(abs(state.v)>.14&&(!manual||g==='R'||gear==='R'))return warn(tr('请先将车辆停稳'))
 if(manual?clutch<.8:brake<.15&&!keys.has('s')&&!keys.has('arrowdown'))return warn(tr(manual?'按住 Shift 踩离合换挡':'踩住制动 S 再换挡'))
 gear=g
}
function shift(d){select(gears()[gears().indexOf(gear)+d])}
const textFor=(zh,en)=>lang==='en'?en:zh
const standardPad=p=>p&&p.mapping==='standard'&&!/thrustmaster|wheel|advanced (mode )?racer|t598|fanatec|simagic|moza/i.test(p.id)
let ping,prevWalk=false,drag=0
function soundCue(id){
 if(!+$('volume').value||recording||!window.AudioContext)return
 ping??=new AudioContext()
 if(ping.state!=='running')ping.resume().catch(()=>{})
 const horn=id==='horn',t=ping.currentTime,d=horn?.34:.08
 for(const hz of horn?[398,502]:id==='penalty'?[244,316]:[720]){
  const tone=ping.createOscillator(),amp=ping.createGain()
  tone.type=horn?'sawtooth':'sine'
  tone.frequency.setValueAtTime(hz,t);tone.frequency.exponentialRampToValueAtTime(hz*(horn?.98:.55),t+d)
  amp.gain.setValueAtTime(.0001,t);amp.gain.linearRampToValueAtTime(+$('volume').value*(touch?.004:.001),t+.007)
  amp.gain.exponentialRampToValueAtTime(.0001,t+d)
  tone.connect(amp);amp.connect(ping.destination);tone.start();tone.stop(t+d)
 }
}
function roadFrame(){
 return {...state,gear,gas,brake,clutch,park,signal,look:look+glance*1.14,center:focus===2||tilt>.23&&look<0,engine}
}
function act(id){
 if(!onRoad||paused||dialog.open||done)return
 const c=exam3.c
 if(c.phase==='walk'){if(id==='confirm')exam3.act(id,roadFrame());return}
 if(id==='ignition'){
  if(!engine&&!['N','P'].includes(gear)&&!(manual&&clutch>.8&&c.phase==='drive')){
   penalty('未在空挡或驻车挡启动',100,'Start attempted in gear');return
  }
  if(Math.abs(state.v)>.2&&engine)return
  engine=!engine
 }else if(id==='left'||id==='right'||id==='park')$(id).click()
 exam3.act(id,roadFrame())
 if((id==='seat'||id==='mirror')&&c.phase==='prep'){
  settings(false);$('sliders').querySelectorAll('input')[id==='seat'?0:3].focus()
 }
}
function focusPart(d){
 if(exam3.c.phase==='walk'||mode)return
 const aim=kit.cycle(d)
 if(aim){look=aim.look;tilt=aim.tilt}
}
function interact(){
 if(exam3.c.phase==='walk')act('confirm')
 else if(exam3.c.phase==='close')act('door')
 else if(!mode)kit.select()
}
function submit(){
 if(exam3.c.phase==='lights'||exam3.c.phase==='walk')act('confirm')
 else if(exam3.c.phase==='close')act('door')
 else{look=tilt=focus=0}
}
$('check').onclick=submit
function roadReset(){
 document.body.classList.toggle('roadtest',onRoad)
 document.body.classList.toggle('onstage',rally)
 $('roadKit').hidden=!onRoad
 for(const i of [2,3])src.options[i].disabled=onRoad
 if(!onRoad){
  if(city)city.group.visible=false
  if(savedSource!=null){src.selectedIndex=savedSource;src.onchange();savedSource=null}
  kit?.hide();exam3=null
  return
 }
 savedSource??=src.selectedIndex
 if(src.selectedIndex>1||src.selectedIndex===0&&Array.from(navigator.getGamepads?.()||[]).some(standardPad)){
  src.selectedIndex=Array.from(navigator.getGamepads?.()||[]).some(standardPad)?1:0;src.onchange()
 }
 city??=roadWorld({scene,tex});city.group.visible=true
 kit??=roadControls({cockpit,tex,cam,canvas,body,act,getLang:()=>lang})
 exam3=roadExam({manual,penalty,feedback:soundCue,finish:()=>{
   done=park=true;engine=false
   resultFn=()=>textFor('科目三 · '+score+' 分 · '+(score>=90?'合格':'未通过')+' · R 再练','Road test · '+score+'/100 · '+(score>=90?'Pass':'Fail')+' · R to retry')
   $('result').textContent=resultFn()
 }})
 mode=1;orbit=exam3.c.orbit;orbitY=2.45;prevWalk=true;park=true;engine=false
}
function roadHud(){
 const c=exam3.c
 $('title').textContent=textFor('科目三　道路驾驶','ROAD TEST')+'   /   '+(manual?'C1':'C2')
 $('status').textContent=score+'/100  ·  '+clock(c.time)+'  ·  '+(c.distance/1000).toFixed(2)+' km  ·  '+(engine?Math.round(state.chassis.rpm)+' rpm':textFor('已熄火','OFF'))
 $('task').textContent=block?textFor('请在输入设置选择键盘或连接手柄','Select keyboard or connect a standard controller'):performance.now()<until?warning:touchText(c[lang])
 $('help').hidden=done
 $('help').textContent=src.selectedIndex===1?textFor('右杆环视 · ↑↓ 选件 · X 操作 · B 确认 · ←/→ + X 转向灯','RS aim · ↑↓ focus · X use · B confirm · ←/→ + X signal'):
 textFor('拖动环视 · Tab 切换 · F 操作 · Z/V/X 看镜 · Enter 回正 / 确认','Drag to look · Tab focus · F use · Z/V/X mirrors · Enter center / confirm')
 $('kitState').textContent=[c.belt?textFor('已系带','Belt on'):textFor('未系带','No belt'),c.lights?(c.beam?textFor('远光','High'):textFor('近光','Low')):textFor('灯关','Lights off'),c.hazard?textFor('双闪','Hazards'):'',signal?textFor(signal===1?'左转':'右转',signal===1?'Left':'Right'):''].filter(Boolean).join('   /   ')
 $('check').textContent=c.phase==='lights'?textFor('提交','Submit'):c.phase==='walk'?textFor('确认检查','Inspect'):c.phase==='close'?textFor('关门','Close door'):textFor('视线回正','Center view')
}
function roadTick(dt){
 if(done)return
 const c=exam3.c
 if(c.phase==='exit'&&mode){mode=0;cameraLabel();look=tilt=0}
 if(c.phase==='walk'&&prevWalk){mode=1;orbit+=clamp(c.orbit-orbit,-dt*4,dt*4)}
 else if(prevWalk){prevWalk=false;mode=0;look=tilt=0;cameraLabel()}
 if(!['drive','start','exit'].includes(c.phase)){park=true;state.v=0}
 exam3.tick(roadFrame(),dt)
}
function cameraLabel(){
 document.querySelector('#topLeft small').textContent=onRoad?textFor('科目三 / 城区','Road test'):rally?textFor('拉力赛 / 计时','Rally'):tr('科目二  /  训练场')
 $('camera').textContent=mode===4?textFor('追车 C','Chase C'):mode===1?textFor('环绕 C','Orbit C'):mode===3?textFor('电影 C','Cinematic C'):tr(mode===2?'俯视 C':'驾驶室 C')
}
function chase(tall){
 // Yaw follows the shortest arc. Residual yaw lag and velocity lead make slides legible.
 const t=now()*.001,dt=clamp(t-lastRender,.001,.1),{a,v}=state
 lastRender=t
 if(!drone)drone={a,speed:abs(v),pitch:0}
 const k=1-Math.exp(-dt*7),d=drone
 d.a+=clamp(atan2(sin(a-d.a),cos(a-d.a)),-.6,.6)*k
 d.speed+=(abs(v)-d.speed)*k
 const speed=min(1,d.speed/37),back=(tall?9:6.7)+speed*1.05
 const yaw=d.a-(state.vy||0)*.009
 let reach=back
 if(rally)for(let r=1.5;r<=back;r+=.4){
  if(stageWorld.collide(state.x+r*sin(yaw),state.z+r*cos(yaw),.4)){reach=max(3.2,r-.65);break}
 }
 const x=state.x+reach*sin(yaw),z=state.z+reach*cos(yaw)
 d.pitch+=((height(z,x)-car.position.y)/reach-d.pitch)*k
 const lift=(tall?3.5:2.55)+speed*.26+(back-reach)*.65
 cam.position.set(x,max(height(z,x)+1.2,car.position.y+lift+d.pitch*reach),z)
 const ahead=2.65+speed*3.1
 cam.lookAt(state.x-sin(a)*ahead,car.position.y+.82-d.pitch*ahead,state.z-cos(a)*ahead)
 cam.rotateZ(clamp(state.chassis.roll*.16,-.024,.024))
 if(rally&&lap.impact&&!reducedMotion.matches){
  const age=(now()-lap.impact)/1000
  if(age<.4){cam.rotateX(.022*Math.sin(61*age)*Math.exp(-age*10));cam.rotateZ(.012*Math.cos(44*age)*Math.exp(-age*9))}
 }
 cam.fov=(tall?64:49)+speed*9;cam.updateProjectionMatrix()
}

function reset(fresh=true){
 $('deductions').replaceChildren();drone=null;cine=null;autoStall=0;endLesson()
 force.off()
 if(paused)pause()
 if(fresh){score=100;$('log').textContent=''}
 if(full)item=0
 entering=false
 if(rally){
  const w=rallyWorld(),[x,z,a]=w.pose(6)
  state={x,z,a,v:0,vy:0,r:0,k:0,wheel:0,c:1,chassis:rallyChassis()}
  lap={time:0,running:false,dist:6,s:6,i:-1,zone:0,gate:0,splits:[],hits:0,best:read(bestKey(),null),bestSplits:read(bestKey()+':splits',[]),count:HOLD,jumped:false,tape:recorder(),ghost:null,gap:null}
  const saved=read(bestKey()+':ghost',null);if(saved)lap.ghost=replay(saved,w)
  codriver.load(w)
  w.group.visible=true
 }else{
  const [x,z,a]=onRoad?[5.96,0,0]:full?[-37.95,-10.9,0]:start[item]
  state={x,z,a,v:0,k:0,wheel:0,c:1,chassis:chassis()}
  if(stageWorld)stageWorld.group.visible=false
  ghost.hide()
 }
 stage(rally||onRoad);ground.stage(rally||onRoad)
 trial={};started=done=park=false;focus=phase=elapsed=signal=look=tilt=until=0;engine=true
 roadReset();cameraLabel()
 gear=rally?(manual?'1':'D'):manual?'N':'P';keys.clear();errors.clear();build();ground.reset(full,item,stages);ground.setSeason(rally?BIOMES[biome].weather:onRoad?0:season);climate()
 $('gear').replaceChildren(...gears().map(g=>{let b=document.createElement('button');b.textContent=g;b.onclick=()=>select(g);return b}))
 $('title').textContent=rally?mapName():full?tr('全场连练  /  0{n}  {name}',{n:1,name:tr(names[0])}):tr('{mode}  /  {name}',{mode:tr(exam?'模拟考试':'自由练习'),name:tr(names[item])});resultFn=null;$('result').textContent=''
 $('item').hidden=$('next').hidden=$('exam').hidden=full||rally||onRoad;$('track').selectedIndex=onRoad?3:rally?2:Number(full)
 $('item').selectedIndex=item;$('exam').classList.toggle('active',exam);$('exam').textContent=tr(exam?'退出考试':'模拟考试')
}
function license(){
 manual=$('license').selectedIndex===1
 $('item').replaceChildren(...names.slice(0,manual?5:4).map(n=>new Option(tr(n))))
 item=0;exam=false;reset()
}
$('track').onchange=()=>{auto=false;mode=0;onRoad=$('track').selectedIndex===3;full=$('track').selectedIndex===1;rally=$('track').selectedIndex===2;if(rally)mode=4;license()}
$('license').onchange=license;$('item').onchange=()=>{exam=false;item=$('item').selectedIndex;reset()}
$('restart').onclick=()=>{if(exam)item=0;reset()}
$('exam').onclick=()=>{exam=!exam;item=0;reset()}
$('next').onclick=()=>{
 if(full||rally||onRoad)return
 if(exam&&(!done||score<80))return warn(tr('请先通过当前项目'))
 if(++item>=(manual?5:4)){item=0;exam=false;reset()}else reset(!exam)
}
$('park').onclick=()=>park=!park
$('left').onclick=()=>signal=signal===1?0:1;$('right').onclick=()=>signal=signal===-1?0:-1
$('camera').onclick=()=>{
 if(onRoad&&!['drive','start'].includes(exam3.c.phase))return
 mode=({0:4,4:1,1:2,2:0,3:4})[mode]??0
 drone=null;look=tilt=0;cameraLabel()
}
function settings(dev){
 force.off();document.body.classList.remove('minimal')
 $('inputs').hidden=dev!==true;$('views').hidden=dev!==false;$('conditions').hidden=dev!=='env'
 keys.clear();dialog.showModal();dialog.scrollTop=0
}
$('env').onclick=()=>settings('env')
$('device').onclick=()=>settings(true);$('adjust').onclick=()=>settings(false);$('hide').onclick=()=>dialog.close()
onkeydown=e=>{
 if(dialog.open||menu.isOpen())return
 const k=e.key.toLowerCase();if(k===' '||k.startsWith('arrow'))e.preventDefault()
 if(k==='tab'&&onRoad)e.preventDefault()
 keys.add(k);if(e.repeat)return
 if(onRoad&&!paused){
  if(k==='tab')focusPart(e.shiftKey?-1:1)
  if(k==='f')interact()
  if(k==='enter')submit()
  const shortcut={i:'ignition',j:'horn',g:'hazard',b:manual?null:'belt',u:'lights',y:'beam'}[k]
  if(shortcut){act(shortcut);return}
 }
 if(rally&&(k===' '||k==='r')){if(k==='r')checkpoint();return}
 let id={c:'camera',q:'left',e:'right',r:'restart',' ':'park'}[k];if(id)$(id).click()
 if(k==='escape'){if(!paused)pause();$('toast').textContent='';menu.showPause()}
 if(k==='h')document.body.classList.toggle('minimal')
 if(k==='t'&&!onRoad&&!rally&&!tutorial.active)setTeach(!teach)
 if(k==='l'&&!rally)setTrails(!trails)
 if(k==='i'&&(gear==='N'||clutch))engine=true
 if(manual){if(/^[0-5]$/.test(k)||k==='b')select(k==='b'?'R':k==='0'?'N':k)}
 else if(/^[1-4]$/.test(k))select(gears()[+k-1])
}
onkeyup=e=>keys.delete(e.key.toLowerCase());onblur=()=>{keys.clear();if(abs(state.v)>.01&&!rally&&!touch)park=true}
// Low-speed bicycle model integrated at the rear axle, with independent inner and outer steering angles.
function step(dt){
 const s=state
 if(rally)return rallyStep(dt)
 if(onRoad&&(done||!['start','drive','exit'].includes(exam3.c.phase)))return roadTick(dt)
 const stalled=dynamics(s,dt,{wb,maxSteer,rear,manual,gear,gas,brake,clutch,steer,pad:pad||touch||arc.active,park,engine,height,road:onRoad,creep:onRoad||touch?CREEP:creep.speed})
 if(stalled){engine=false;warn(tr('发动机熄火，踩离合按 I 点火'));penalty('熄火',10)}
 if(onRoad)return roadTick(dt)
 if(abs(s.x)>(full?51:29)||s.z< (full?-45:-42)||s.z>(full?21:18)){park=true;warn(tr('已离开训练区域，请按 R 重练'))}
 judge(dt)
}
const soundOf={asphalt:'asphalt',wet:'wet',gravel:'gravel',snow:'snow',grass:'gravel'}
let groundKind='asphalt',lastX=0,lastZ=0
// Demo driver for tests and the trailer: pure pursuit on the centreline, speed from the
// tightest bend it can still brake for (cornering limit scaled by the surface grip).


function autopilot(){
 const w=stageWorld,{K,count}=w.samples,L=w.length,s=state
 const loc=w.locate(s.x,s.z,lap.i),v=max(abs(s.v),4),grip=w.surfaceAt(s.x,s.z,lap.i).grip
 const [tx,tz]=w.pose((loc.s+5+v*.62)%L)
 let err=atan2(-(tx-s.x),-(tz-s.z))-s.a;err=atan2(sin(err),cos(err))
 steer=clamp(err*2.3-(s.r||0)*.1)
 let vmax=52
 for(let d=0;d<18+v*v/(9*grip);d+=4){
  const at=(loc.s+d)%L,k=abs(K[Math.floor(at/2)%count]),g=grip
  // brake for the bend with the grip of the surface the car is on now
  vmax=min(vmax,Math.sqrt(g*(g<.5?3.85:g<.7?5.25:7.2)/max(k,1e-4)+2*4.2*min(grip,g)*d))
 }
 gas=clamp((vmax-v)*.45,0,1);brake=clamp((v-vmax)*.6,0,1);clutch=0
 // Stuck against a tree or rock: put the car back on the road a little further on.
 autoStall=abs(s.v)<.5&&lap.running?autoStall+1/60:0
 if(autoStall>2.5){autoStall=0;kemu.place((loc.s+4)%L,4)}
}
function rallyStep(dt){
 const s=state,w=stageWorld,hand=park||handHeld||keys.has(' ')||!touch&&wheel.held('4')
 const waiting=lap.count>0&&!lap.running
 if(waiting){
  if(auto){gas=0;brake=1}
  const was=Math.ceil(lap.count);lap.count-=dt
  const n=Math.ceil(lap.count)
  if(n<was&&n<4&&!recording)beep(audio.context,n<1,+$('volume').value/100*(touch?.5:.22))
  if(n<1){
   lap.running=started=true;lap.time=lap.jumped?JUMP:0
   if(!(lap.jumped&&codriver.talking))codriver.say(['go'],textFor('出发','Go'),recording?0:voiceVolume/100)
  }
 }else if(lap.count>-2)lap.count-=dt
 lastX=s.x;lastZ=s.z
 groundKind=w.surfaceAt(s.x,s.z,lap.i).kind
 rallyDynamics(s,dt,{wb,maxSteer,manual,gear,gas,brake,steer,handbrake:hand?1:0,wheelDevice:auto||piloted||src.selectedIndex>1&&!!pad,engine,height,surface:(x,z)=>w.surfaceAt(x,z,lap.i)})
 // On the line the car stays put while the handbrake is on, so the engine can be revved.
 if(waiting&&(hand||gas<.08)&&!lap.jumped){s.x=lastX;s.z=lastZ;s.v=s.vy=s.r=0}
 if(w.collide(s.x,s.z,1.05)){
  s.x=lastX;s.z=lastZ;s.v*=-.2;s.vy=0;s.r=0
  if(performance.now()>until-1600){lap.hits++;lap.impact=now();warn(tr('撞上障碍物'))}
 }
 const loc=w.locate(s.x,s.z,lap.i),L=w.length
 lap.i=loc.i
 let ds=loc.s-lap.s;if(ds>L/2)ds-=L;if(ds<-L/2)ds+=L
 lap.s=loc.s
 if(abs(ds)<40)lap.dist+=ds
 if(waiting&&!lap.jumped&&lap.dist>6.6){lap.jumped=true;soundCue('penalty');notice(textFor('抢跑 · 罚时 5 秒','Jump start · 5 s penalty'))}
 if(done)lap.over=(lap.over||0)+dt
 if(lap.running&&!done){
  lap.time+=dt;lap.tape.add(lap.time,s)
  const gates=w.zoneStarts
  while(lap.gate<3&&lap.dist>=gates[lap.gate+1]){
   lap.gate++;lap.splits.push(lap.time)
   const b=lap.bestSplits[lap.gate-1]
   notice(mapName()+'  /  0'+(lap.gate+1)+'  ·  '+clock(lap.time)+(b?'  ('+(lap.time<b?'−':'+')+abs(lap.time-b).toFixed(1)+')':''))
  }
  if(lap.dist>=L){
   done=true;lap.running=false
   const t=lap.time,best=lap.best
   if(!auto&&!recording&&(!best||t<best)){save(bestKey(),t);save(bestKey()+':splits',lap.splits);lap.best=t}
   if(!auto&&!recording&&(!lap.ghost||t<lap.ghost.time))save(bestKey()+':ghost',lap.tape.pack(t))
   lap.end={t,best,medal:auto?'':medalOf(BIOMES[biome],t)}
   resultFn=()=>{if(auto)return textFor('自动驾驶演示 · ','Demo lap · ')+clock(t);const detail=(lap.end.medal?medalName(lap.end.medal)+'  ·  ':'')+(best?(t<best?tr('新纪录！'):tr('最佳 {time}',{time:clock(best)})):tr('首次完赛'));return tr('完赛 · {time}  ·  {detail}  ·  按 R 重跑',{time:clock(t),detail})}
   $('result').textContent=resultFn()
  }
 }
 const zone=w.zoneAt(lap.s)
 lap.zone=zone
 if(abs(loc.lateral)>38)warn(tr('已偏离赛道 · 按 R 回到检查点'))
}
// R on the stage: back onto the road at the last gate passed (or the start); the clock keeps running.
const medalName=id=>({gold:textFor('金牌','Gold'),silver:textFor('银牌','Silver'),bronze:textFor('铜牌','Bronze')})[id]??textFor('未获奖牌','No medal')
function checkpoint(){
 if(!rally)return
 if(done||!lap.running){reset();return}
 drone=null;cine=null
 const w=stageWorld,s=w.zoneStarts[lap.gate]+(lap.gate?8:6),[x,z,a]=w.pose(s)
 Object.assign(state,{x,z,a,v:0,vy:0,r:0,k:0,wheel:0});state.chassis=rallyChassis()
 lap.i=-1;lap.s=s;lap.dist=s;if(lap.running)lap.time+=5
 notice(tr('回到检查点 · 罚时 5 秒'));codriver.back()
}
function penalty(msg,n,en){
 if(en)addTranslations({[msg]:en})
 if(done||errors.has(msg))return
 errors.add(msg);score=max(0,score-n)
 const alert=$('deductions'),line=document.createElement('div')
 alert.classList.toggle('small',!alerts)
 const reason=document.createElement('span'),loss=document.createElement('strong'),remaining=document.createElement('small')
 reason.textContent=tr(msg);loss.textContent='−'+n;remaining.textContent=score+'/100'
 line.append(loss,reason,remaining);alert.prepend(line)
 const card=$('guide');card.classList.remove('hit');void card.offsetWidth;card.classList.add('hit');soundCue('penalty')
 if(alert.children.length>3)alert.lastChild.remove()
 setTimeout(()=>line.remove(),4600)
 const p=document.createElement('div');p.dataset.msg=msg;p.dataset.n=n;p.textContent=tr('{msg}  −{n} 分',{msg:tr(msg),n});$('log').prepend(p)
 if(exam&&score<80){done=true;park=true;resultFn=()=>tr('本次未通过 · 按 R 重新考试');$('result').textContent=resultFn()}
}
function repeatFault(msg,n,active,dt,clearOf=!active){
 const clear=trial.clear??={}
 if(active){clear[msg]=0;penalty(msg,n)}
 else if(errors.has(msg)){
  clear[msg]=clearOf?(clear[msg]||0)+dt:0
  if(clear[msg]>=.3-1e-8)errors.delete(msg)
 }
}
function bodyHits(A,B,dx,dz,x,z,c,s){
 let lo=0,hi=1
 for(const [p,q,h] of [[(A-x)*c-(B-z)*s,dx*c-dz*s,half+.075],[(A-x)*s+(B-z)*c,dx*s+dz*c,front+.075]]){
  if(abs(q)<1e-8){if(abs(p)>h)return false;continue}
  const u=(-h-p)/q,t=(h-p)/q;lo=max(lo,min(u,t));hi=min(hi,max(u,t))
 }
 return lo<=hi
}
function judge(dt){
 if(done)return
 if(full&&entering){
  guide=approach(item,state,manual)
  if(guide)return
  entering=false
 }
 const {x,z,a,v}=full?layouts[item].local(state):state,c=cos(a),s=sin(a),moving=abs(v)>.045,stopped=abs(v)<.012
 const X=(u,t)=>x+u*c+t*s,Z=(u,t)=>z-u*s+t*c
 const pts=[-half,half].flatMap(u=>[-front,front].map(t=>[X(u,t),Z(u,t)]))
 const wheels=[-1,1].flatMap(k=>[-1.354,1.25].map(t=>[X(k*(t<0?.73:.75),t),Z(k*(t<0?.73:.75),t)]))
 const inside=(w,d)=>pts.every(([u,t])=>abs(u)<w-.075&&t>.075&&t<d-.075)
 const over=(n,limit)=>n-limit>1e-8
 guide=[['挂 R 挡，向右倒入车库并停稳','挂 D 挡，向左驶出至控制线','挂 R 挡，向左倒入车库并停稳','向右驶出车库，返回起点'],['挂 R 挡，倒入右侧车位并停稳','开左转向灯，挂 D 挡驶出车位'],['沿 S 弯行驶，保持车轮在线内'],['开右转向灯，向右转弯后直行'],['前保险杠对准中间黄线后停车','拉起手刹，准备坡道起步','松手刹，平稳驶上坡顶']][item][phase]
 if(full){
  if(item===0)guide=['向左倒车入库，停稳','右转出库，越过南侧控制线','向右倒车入库，停稳','再次右转出库，向南行驶'][phase]
  if(item===1&&!phase&&x<5&&gear!=='R')guide='直行越过车位，停车后挂倒挡'
  if(item===3)guide='开左转向灯，左转后直行'
  if(item===4){
   const lane=abs(x+9)<1.85
   if(!manual)guide='沿选定车道向西行驶，越过终点线'
   else if(phase===2&&z< -20)guide='沿坡道下行，越过终点线'
   if((!manual||phase===2)&&z< -44.9&&(abs(x)<1.9||!manual&&lane)){finish();return}
   if(!manual){
    if(wheels.some(([u,t])=>t<=(lane?3:4)&&min(abs(u),abs(u+9))>1.585))penalty('车轮压线',100)
    elapsed+=dt;return
   }
  }
 }
 if(manual)guide=item===2?'挂 2 挡或更高挡位，沿 S 弯行驶':guide.replaceAll('D 挡','1 挡')
 if(moving&&!(item===1&&full)||item===1&&gear==='R'||item===4&&park)started=true
 if(!started&&item!==1)return
 if(started)elapsed+=dt
 if(!item&&over(elapsed,210)||item===1&&over(elapsed,90))penalty('项目超时',100)
 let bodyLine=false,wheelLine=false
 for(let [A,B,C,D] of lines){
  let dx=C-A,dz=D-B
  if(!item||item===1&&(B>0||D>0)){
   bodyLine||=bodyHits(A,B,dx,dz,x,z,c,s)
  }else if(wheels.some(([u,t])=>{
   const f=clamp(((u-A)*dx+(t-B)*dz)/(dx*dx+dz*dz),0,1)
   return hypot(u-A-f*dx,t-B-f*dz)<.165
  }))wheelLine=true
 }
 if(!item&&bodyLine)penalty('车身出线',100)
 if(item===1){
  repeatFault('车轮压线',10,wheelLine,dt)
  repeatFault('车身触碰库位边线',10,!stopped&&bodyLine,dt,!bodyLine)
 }else if(wheelLine)penalty('车轮压线',100)
 if(done)return
 let distance=0
 if(item<2){
  const axle=[X(0,rear),Z(0,rear)],last=trial.axle??axle
  distance=hypot(axle[0]-last[0],axle[1]-last[1])
  trial.axle=axle
  if(v<-.012){trial.reverse=(trial.reverse||0)+distance;trial.forward=0}
  else if(v>.012)trial.forward=(trial.forward||0)+distance
 }
 let end=false,stopCounts=item<4
 if(item===0){
  const parked=inside(1.152,5.201),before=phase
  const side=phase===1||phase===2||phase===3&&full?-1:1
  const past=wheels[0][0]*side>7.9035&&wheels[2][0]*side>7.9035
  stopCounts=!parked&&(phase%2!==0||!past)
  if(phase%2===0){
   if(parked&&stopped&&c>.97)phase++
   else if(over(trial.reverse,2)&&over(trial.forward,.3))penalty('倒库不入',100)
  }else if(z<0){
   if(-side*X(0,-front)>7.9035)penalty('未按规定路线行驶',100)
   if(past){
    if(phase===1)phase++
    else end=true
   }else if(phase===1&&z< -1&&abs(s)>.5){
    trial.early=v<-.012?(trial.early||0)+distance:v>.012?0:trial.early
    if(over(trial.early,.15))penalty('倒车前两前轮未过控制线',100)
   }
  }
  if(phase!==before)trial.reverse=trial.forward=trial.early=0
 }else if(item===1){
  const parked=inside(3.87575,2.504)
  stopCounts=!parked&&(trial.reverse>0||v<-.012)
  if(!phase){
   if(parked&&stopped&&s<-.8)phase++
   else{
    if(stopped&&over(trial.reverse,3))trial.parkAttempt=true
    if(trial.parkAttempt&&over(trial.forward,.3))penalty('停车后车身出线',100)
   }
  }
  if(phase&&moving&&gear!=='R'&&signal!==1&&z>1)penalty('驶出未开左转向灯',10)
  end=phase&&pts.every(p=>p[1]<0)&&x>4
 }else if(item===2){
  trial.first=manual&&gear==='1'&&moving&&Z(0,-1.354)<0?(trial.first||0)+dt:0
  if(over(trial.first,.5))penalty('未使用二挡及以上',5)
  let p=stages.at(-1);end=abs(x-p[0])<1.75&&z<p[1]-front&&c>.7
 }else if(item===3){
  if(x>.3&&z<1.802&&(!trial.turn||s>-.95)){
   trial.turn=true
   if(signal!==(full?1:-1))penalty(full?'未开左转向灯':'未开右转向灯',10)
  }
  if(trial.turn&&s<=-.95)guide='关闭转向灯，继续直行'
  end=x>7&&abs(z)<1.8
  if(end&&signal)penalty('转弯后未关闭转向灯',10)
 }else{
  const delta=Z(0,-front)+6.7515
  if(!phase){
   trial.still=stopped&&delta<=4?(trial.still||0)+dt:0
   const atStop=delta<=4&&(park||trial.still>=.6-1e-8)
   if(atStop||over(-delta,.5)){
    if(over(abs(delta),.5))penalty('未定点停车',100)
    else if(over(abs(delta),.15))penalty('停车未对准停车线',10)
    if(atStop){
     const gap=1.675-max(...pts.map(p=>p[0]))
     if(over(gap,.5))penalty('车身距右侧边线超过 50 厘米',100)
     else if(over(gap,.3))penalty('车身距右侧边线超过 30 厘米',10)
     trial.stop={delta,time:elapsed,hand:park}
     phase=park?2:1
    }else phase=2
   }
  }
  const stop=trial.stop
  if(stop){
   const roll=delta-stop.delta
   if(over(roll,.1))penalty('起步后溜超过 10 厘米',5)
   if(over(roll,.3))penalty('后溜超过 30 厘米',100)
   if(!stop.off){
    if(over(elapsed-stop.time,30))penalty('起步超过 30 秒',100)
    if(park){stop.hand=true;phase=2}
    if(over(-roll,.1)){
     stop.off=true;phase=2
     if(!stop.hand)penalty('未拉紧手刹',10)
    }
   }
  }
  end=!full&&phase===2&&z< -22
 }
 if(item<4){
  trial.stopped=stopped&&stopCounts?(trial.stopped||0)+dt:0
  repeatFault('中途停车',item===2?100:5,over(trial.stopped,2),dt,!stopCounts||!stopped)
 }
 if(done)return
 if(end&&full){
  item=route[route.indexOf(item)+1];lines=course[item]
  trial={};phase=elapsed=0;started=false;entering=true;errors.clear()
  $('title').textContent=tr('全场连练  /  0{n}  {name}',{n:route.indexOf(item)+1,name:tr(item===4&&!manual?'终点区':names[item])})
  notice(tr('项目完成 · {score} 分',{score}))
  return
 }
 if(end&&!done){done=true;park=true;resultFn=()=>exam&&item===(manual?4:3)?tr('模拟考试结束 · {score} 分',{score}):tr('项目完成 · {score} 分，点击下一项',{score});$('result').textContent=resultFn()}
}
function finish(){
 done=park=true;guide='已抵达终点'
 resultFn=()=>tr('全场完成 · {score} 分 · 按 R 再练',{score})
 $('result').textContent=resultFn()
}
// Teaching: prompts, a shadow car on the right path and the lanes its wheels take. Practice only, never in the mock exam.
let lesson='',lanes=null,lanesOf=null
const habits=read('habits',{})
function endLesson(){
 if(lesson)save('habits',habits)
 lesson='';lanes=lanesOf=null;tutor.stop()
}
function setTeach(on){
 teach=on;save('teach',teach);endLesson();rendered=''
 const key=touch?'':' · T'
 notice(textFor(on?'教学模式已开启':'教学模式已关闭',on?'Teaching mode on':'Teaching mode off')+key)
 // A lesson begins at the start of its exercise.
 if(on&&!full&&!onRoad&&!rally&&!exam&&started)reset()
}
function setTrails(on){
 trails=on;save('trails',trails);rendered=''
 notice(textFor(on?'车轮轨迹已显示':'车轮轨迹已隐藏',on?'Wheel paths shown':'Wheel paths hidden')+(touch?'':' · L'))
}
// The way from here to the next exercise: straight lines with rounded corners, for the rear axle.
function wayTo(i){
 const x=state.x+rear*sin(state.a),z=state.z+rear*cos(state.a),pts=[[x,z],...{
  1:[[x,15.2],[6,15.2]],3:[[max(x+4,12),15.1],[26,15.1]],2:[[28.65,z-5],[28.65,-14]],
  4:manual?[[9,-35.25],[-12,-35.25]]:[[9,-26],[-50,-26]]}[i]],out=[],R=i===4?5.6:6.6
 const put=([x,z])=>{
  const q=out.at(-1),d=q?hypot(x-q.x,z-q.z):0
  if(q&&d<1e-3)return
  const yaw=q?atan2(q.x-x,q.z-z):state.a
  if(out.length===1)q.yaw=yaw
  out.push({x,z,yaw,k:0,s:q?q.s+d:0})
 }
 const run=([x,z],[X,Z])=>{const n=max(1,Math.ceil(hypot(X-x,Z-z)/.2));for(let j=0;j<=n;j++)put([x+(X-x)*j/n,z+(Z-z)*j/n])}
 let at=pts[0]
 for(let j=1;j<pts.length;j++){
  const p=pts[j],next=pts[j+1],a=atan2(at[0]-p[0],at[1]-p[1])
  if(!next){run(at,p);break}
  let turn=atan2(p[0]-next[0],p[1]-next[1])-a;turn=atan2(sin(turn),cos(turn))
  const cut=R*tan(abs(turn)/2),n=Math.ceil(abs(turn)*R/.2),d=n&&2*R*sin(abs(turn)/n/2)
  let q=[p[0]+cut*sin(a),p[1]+cut*cos(a)]
  run(at,q)
  for(let m=0;m<n;m++){const b=a+turn*(m+.5)/n;q=[q[0]-d*sin(b),q[1]-d*cos(b)];put(q)}
  at=q
 }
 // Averaged over two metres, so that each bend starts and ends as gradually as a wheel can be turned.
 const soft=out.map((q,j)=>{
  const n=min(5,j,out.length-1-j),part=out.slice(j-n,j+n+1)
  return {x:part.reduce((v,p)=>v+p.x,0)/part.length,z:part.reduce((v,p)=>v+p.z,0)/part.length,yaw:q.yaw,k:0,s:0}
 })
 for(let j=1;j<soft.length;j++){const p=soft[j-1],q=soft[j];q.s=p.s+hypot(q.x-p.x,q.z-p.z);q.yaw=atan2(p.x-q.x,p.z-q.z)}
 for(let j=1;j<soft.length-1;j++){const d=soft[j+1].yaw-soft[j].yaw;soft[j].k=atan2(sin(d),cos(d))/max(.05,soft[j+1].s-soft[j].s)}
 return soft
}
function teachTick(dt){
 if(!teach||exam||onRoad||rally||done||menuScene||tutorial.active){if(lesson)endLesson();return}
 // The lanes to the next exercise stay until the car is straight: the judge counts it as arrived halfway round the bend.
 const turning=()=>{
  const c=tutor.current(),e=c?.path.at(-1)
  return e&&c.s<c.length-1&&(abs(sin(state.a-e.yaw))>.05||abs(state.wheel)>.15)
 }
 const way=full&&(entering||item===4&&!manual||lesson==='way'+item&&!phase&&turning()),name=(way?'way':'item')+item
 if(lesson!==name){
  // Switched on in the middle of an exercise of the full course: wait for the next one.
  if(!way&&full&&phase&&!lesson)return
  if(lesson)save('habits',habits)
  lesson=name
  if(way)tutor.travel(wayTo(item),{zh:'慢慢开，车轮沿着彩色车道走',en:'Slowly, wheels on the coloured lanes'},manual&&item===2)
  else tutor.begin({item,full,manual,mirrored:full&&layouts[item].side<0,memory:habits})
 }
 const p=full&&!way?layouts[item].local(state):state
 tutor.tick(dt,{x:p.x,z:p.z,a:p.a,v:state.v,wheel:state.wheel,gear,signal,park,c:state.c,engine,phase,analog:!!pad||touch})
}
// The key that does it on the device in use.
function keyOf(kind){
 const at={gearR:0,gearD:1,back:2,ahead:2,stop:2,creep:2,left:3,leftSome:3,right:4,rightSome:4,signalL:5,signalR:6,signalOff:signal===1?5:6,handbrake:7,release:7,ignition:8,gear2:9}[kind]
 if(at==null)return 'wheel'
 const brake=textFor('刹','Brk')
 return (touch?['R',manual?'1':'D',brake,'↺','↻','◀','▶','P',textFor('点火','Start'),'2']:
  src.selectedIndex===1?['LB','RB','LT','L←','L→','Q','E','A','I','RB']:
  src.selectedIndex>1?[manual?'R':'○',manual?'1':'×',brake,'↺','↻','◀','▶','□','I','2']:
  [manual?'B':'2',manual?'1':'4','S','A','D','Q','E',textFor('空格','Space'),'I','2'])[at]
}
function teachHud(dt){
 const c=lesson&&!menuScene&&!done?tutor.current():null
 document.body.classList.toggle('lessoning',!!c)
 document.body.classList.toggle('outside',!!mode)
 if(c&&c.path!==lanesOf){
  lanesOf=c.path
  const l=full&&lesson.startsWith('item')?layouts[item]:null
  lanes=c.path?.map(p=>{const [x,z]=l?l.world(p.x,p.z):[p.x,p.z];return {x,z,a:l?l.yaw+p.yaw*l.side:p.yaw,k:(p.k||0)*(l?l.side:1),s:p.s}})
 }
 coach.update(c&&{...c,path:lanes||[],wheel:state.wheel},{dt:paused?0:dt,cockpit:!mode,eye:cam.position.toArray(),x:state.x,z:state.z,a:state.a,key:c?keyOf(c.key||c.kind):'',lang,
  status:touch?tr('{score} 分  ·  {sec} 秒',{score,sec:elapsed.toFixed(0)}):'',hidden:paused||menu.isOpen()})
 const free=trails&&!c&&!rally&&!menuScene&&!done&&!exam&&(!onRoad||['start','drive'].includes(exam3.c.phase))
 coach.live(free?{x:state.x+rear*sin(state.a),z:state.z+rear*cos(state.a),a:state.a,k:tan(maxSteer*state.wheel)/wb,v:state.v,dir:gear==='R'||state.v<-.2?-1:1}:null)
}
// Ghost, co-driver, countdown and finish card.
function stageHud(){
 const on=rally&&!menuScene
 if(on&&lap.ghost&&!auto&&(lap.running||done)){
  lap.pose=lap.ghost.pose(lap.time+(lap.over||0))
  ghost.show(lap.pose,hypot(lap.pose.x-state.x,lap.pose.z-state.z),height)
  if(lap.pose.over)lap.pose=null
  if(lap.running&&now()>(lap.gapAt??0)){lap.gap=lap.ghost.gap(lap.dist,lap.time);lap.gapAt=now()+200}
 }else{ghost.hide();lap.pose=null}
 if(!on){codriver.update({on:false});return}
 const end=done&&lap.end,b=BIOMES[biome]
 if(paused)codriver.hush()
 const {grip,lateral}=stageWorld.surfaceAt(state.x,state.z,lap.i)
 codriver.update({on,dist:lap.dist,length:stageWorld.length,lateral,v:abs(state.v),grip,time:lap.time,hits:lap.hits,paused,auto,count:lap.running&&lap.count>0?-9:lap.count,running:lap.running&&!paused,done,
  jumped:lap.jumped,hint:textFor('绿灯亮起再走 · 抢跑罚 5 秒','Go on green · Jumping costs 5 s'),
  volume:recording||!(touch?!document.hidden:document.hasFocus())?0:voiceVolume/100,gap:lap.running?lap.gap:null,cabin:!mode,
  end:end&&{key:[biome,end.t,auto].join(),medal:end.medal,record:!!end.best&&end.t<end.best,name:mapName()+(auto?textFor(' · 自动驾驶演示',' · Demo lap'):' · '+medalName(end.medal)),time:clock(end.t),
   detail:auto?'':(end.best?end.t<end.best?tr('新纪录！')+'  −'+(end.best-end.t).toFixed(1)+textFor(' 秒',' s'):tr('最佳 {time}',{time:clock(end.best)}):tr('首次完赛'))+nextGoal(b,end),
   goals:goals(b).map(g=>({...g,won:!auto&&end.t<=g.time,name:medalName(g.id),time:clock(g.time)})),keys:textFor('R 再来一次　Esc 菜单','R to run again　Esc for menu')}})
}
function nextGoal(b,end){
 const g=goals(b).reverse().find(g=>end.t>g.time)
 return g?'　'+textFor('距'+medalName(g.id)+'还差 '+(end.t-g.time).toFixed(1)+' 秒',(end.t-g.time).toFixed(1)+' s from '+medalName(g.id).toLowerCase()):''
}
function hud(){
 if(full)updateNav(state,item)
 if(rally)rallyNav?.(state,lap.pose)
 stageHud()
 if(!paused&&!menuScene){
  document.documentElement.style.setProperty('--rpm',clamp(state.chassis.rpm/(rally?7400:6300),0,1).toFixed(2))
 }
 if(!paused&&now()>noticeUntil)$('toast').textContent=''
 $('help').hidden=started||gear!=='P';$('help').textContent=tr(src.selectedIndex>1?'○ 倒挡　× 前进　□ 手刹　△ 视角':src.selectedIndex===1?'LB / RB 换挡　A 手刹　Y 视角':'W / S 油门制动　A / D 转向　Q / E 灯')
 $('speed').textContent=(abs(state.v)*3.6).toFixed(1)
 for(let b of $('gear').children)b.classList.toggle('active',b.textContent===gear)
 $('park').classList.toggle('active',park);$('left').classList.toggle('active',signal===1);$('right').classList.toggle('active',signal===-1)
 $('tele').textContent=tr('转向 {steer}°  油 {gas}%  刹 {brake}%',{steer:round(-state.wheel*540),gas:round(gas*100),brake:round(brake*100)})

 if(onRoad){roadHud();return}
 if(rally){
  const L=stageWorld.length,b=lap.bestSplits
  $('title').textContent=mapName()+'   /   0'+(lap.zone+1)
  $('task').textContent=block?tr('请打开输入设置，连接设备并标定'):performance.now()<until?warning:!lap.running&&!done?tr('按住空格可以先给油 · 绿灯起步'):
   tr('赛段 {n} / 4',{n:lap.gate+1})+'  ·  '+(max(0,lap.dist)/1000).toFixed(2)+' / '+(L/1000).toFixed(2)+' km'
  $('status').textContent=tr('用时 {time}',{time:clock(lap.time)})+(lap.splits.length&&!touch?'  ·  '+tr('分段 {splits}',{splits:lap.splits.map((t,i)=>clock(t)+(b[i]?'('+(t<b[i]?'−':'+')+abs(t-b[i]).toFixed(1)+')':'')).join(' ')}):'')+(lap.best&&!touch?'  ·  '+tr('最佳 {time}',{time:clock(lap.best)}):'')+'  ·  '+(state.chassis.autoGear>0?tr('挡位 {g}',{g:state.chassis.autoGear}):gear)
  return
 }
 $('task').textContent=block?tr('请打开输入设置，连接设备并标定'):performance.now()<until?warning:!engine?tr('已熄火 · 踩离合按 I'):gear==='P'?tr(src.selectedIndex>1?'踩住制动，按 ○ 倒挡或 × 前进':src.selectedIndex===1?'踩住制动，按 LB / RB 换挡':'踩住 S 制动，按 2 倒挡或 4 前进挡'):tr(guide)
 $('status').textContent=tr('{score} 分  ·  {sec} 秒',{score,sec:elapsed.toFixed(1)})+(item<2?tr(' / {limit} 秒',{limit:[210,90][item]}):'')+(park?'  ·  '+tr('手刹已拉起'):touch?'':'  ·  '+src.options[src.selectedIndex].text)
}
let last=0,rendered=''
const ui=touch?touchControls({text:textFor,select,
 resized(){rendered=''},
 hidden(){if(!paused&&!menu.isOpen()){pause();$('toast').textContent='';menu.showPause()}},
 hand(v){handHeld=v},
 press(id){
  if(id==='menu'){if(!paused)pause();$('toast').textContent='';menu.showPause()}
  else if(id==='reset'){if(rally)checkpoint();else $('restart').click()}
  else if(id==='center'){look=tilt=0;orbit=.43;orbitY=2.23}
  else if(id==='down'||id==='up')shift(id==='up'?1:-1)
  else if(id==='confirm')submit()
  else if(id==='use')interact()
  else if(id==='again'){if(rally)reset();else $('restart').click()}
  else if(id==='quit')toMenu()
  else if(onRoad&&['left','right','park','horn','ignition'].includes(id))act(id)
  else if(id==='ignition'){if(gear==='N'||clutch>.5)engine=true;else warn(textFor('先踩离合或挂空挡，再点火','Press the clutch or select N, then start'))}
  else $(id).click()
 }}):null
function touchHud(){
 ui.update({gears:gears(),gear,kmh:abs(state.v)*3.6,wheel:state.wheel,clutch:manual&&!rally,manual,rally,signal,park,engine,cabin:!mode,
  phase:onRoad?exam3.c.phase:'',aim:onRoad&&!mode&&kit?.focused,turned:mode!==1&&hypot(look,tilt)>.12,
  done,next:done&&!full&&!rally&&!onRoad&&(!exam||score>=80),
  result:resultFn?resultFn().replace(/ · R .*$/,''):'',medal:rally&&lap.end?.medal||'',
  faults:()=>rally?goals(BIOMES[biome]).map(g=>medalName(g.id)+'  '+clock(g.time)):Array.from($('log').children,p=>p.textContent)})
}
// Hold a steady frame rate on slower phones by giving up sharpness first.
let slow=0,seen=0
function adapt(dt){
 if(paused||dt>.1)return
 slow+=dt
 if(++seen<50)return
 if(slow/seen>1/40&&sharpness>.8){sharpness=max(.8,sharpness*.85);renderer.setPixelRatio(sharpness);rendered=''}
 slow=seen=0
}
chooseBiome(params.get('biome')||0)
if(params.get('track')==='rally'){rally=true;mode=4}
if(params.get('track')==='road')onRoad=true
if(params.has('cam')){
 const desired=params.get('cam')==='cine'?3:+params.get('cam')
 if([0,1,2,4].includes(desired)||rally&&desired===3)mode=desired
}
license()
function relabel(){
 const setText=(el,v)=>{if(el.textContent!==v)el.textContent=v}
 $('title').textContent=rally?mapName():full?tr('全场连练  /  0{n}  {name}',{n:route.indexOf(item)+1,name:tr(item===4&&!manual?'终点区':names[item])}):tr('{mode}  /  {name}',{mode:tr(exam?'模拟考试':'自由练习'),name:tr(names[item])})
 cameraLabel()
 climate()
 setText($('exam'),tr(exam?'退出考试':'模拟考试'))
 const sel=$('item').selectedIndex;$('item').replaceChildren(...names.slice(0,manual?5:4).map(n=>new Option(tr(n))));$('item').selectedIndex=sel
 setText($('next'),tr('下一项 →'))
 controls();wheel.draw()
 Array.from($('axes').children).forEach((l,i)=>{
  l.firstChild.nodeValue=tr(['转向','油门','制动'][i])
  Array.from(l.querySelector('select').options).forEach((o,n)=>o.textContent=tr('轴 {n}',{n}))
  if(!i)l.querySelector('span').lastChild.nodeValue=tr('反转')
 })
 setText($('range'),tr(capture?'保存标定':'采集满舵与踏板行程'))
 if(!wizard)setText(wiz,tr('自动识别 · 回正并松开踏板后点击'))
 if(full){updateNav=nav($('map'),stages,manual);updateNav(state,item)}
 for(const p of $('log').children)if(p.dataset.msg)p.textContent=tr('{msg}  −{n} 分',{msg:tr(p.dataset.msg),n:p.dataset.n})
 if(resultFn)$('result').textContent=resultFn()
 if(paused)$('toast').textContent=tr('已暂停 · Esc 或选项键继续')
 if(full&&entering)guide=approach(item,state,manual)
 hud()
}
addEventListener('langchange',relabel)
document.documentElement.lang=lang==='en'?'en':'zh-CN'
document.title=tr('iKun驾校 · 科目二、科目三与拉力赛')
addTranslations(MENU_EN);addTranslations(TUTORIAL_EN);addTranslations(TOUCH_EN)
applyDom(document.body)
// Front end: title, main menu, pause menu and the beginner tutorial. The game keeps rendering
// behind the menu, with the camera circling the car.
{const s=read('suspension',null);if(s)setSuspension(s.hz,s.zeta)}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let menuScene=false
const menu=createMenu({tr,getLang:()=>lang,setLang,start:play,
 items:l=>names.slice(0,l==='C1'?5:4),
 best:(i=biome)=>{const b=read(bestKey(i),null);return b==null?null:clock(b)},
 getSettings:()=>({alerts,teach,trails,slider,spring:suspension.hz,damping:suspension.zeta,volume:+$('volume').value,music:musicVolume,voice:voiceVolume,season,night}),
 medals:(i=biome)=>({won:medalOf(BIOMES[i],read(bestKey(i),null)),goals:goals(BIOMES[i]).map(g=>({id:g.id,name:medalName(g.id),time:clock(g.time)}))}),
 setSettings(p){
  if(p.alerts!=null){alerts=!!p.alerts;save('alerts',alerts);$('deductions').classList.toggle('small',!alerts)}
  if(p.teach!=null&&p.teach!==teach)setTeach(!!p.teach)
  if(p.trails!=null&&p.trails!==trails)setTrails(!!p.trails)
  if(p.slider!=null){slider=!!p.slider;save('slider',slider)}
  if(p.spring!=null||p.damping!=null){setSuspension(p.spring??suspension.hz,p.damping??suspension.zeta);save('suspension',{hz:suspension.hz,zeta:suspension.zeta})}
  if(p.volume!=null){$('volume').value=p.volume;$('volume').oninput()}
  if(p.music!=null){musicVolume=p.music;save('music',musicVolume)}
  if(p.voice!=null){voiceVolume=p.voice;save('voice',voiceVolume)}
  if(p.season!=null){season=p.season;if(!rally&&!onRoad)ground.setSeason(season)}
  if(p.night!=null)night=!!p.night
  if(p.season!=null||p.night!=null)climate()
 },
 openDialog:k=>settings(k==='inputs'),
 resume:resumeGame,
 restart(){menu.hide();if(tutorial.active)play({kind:'tutorial'});else if(rally)reset();else $('restart').click()},
 toMenu})
const tutorial=createTutorial({tr,finish(next){
 tutorial.stop()
 if(next==='menu')toMenu();else play(next==='rally'?{kind:'rally',license:'C2',demo:false}:{kind:'yard',license:'C2',mode:'single',item:0})
}})
function play(cfg){
 tutorial.stop();menu.hide();menuScene=false;document.body.classList.remove('tutoring','menuopen')
 auto=false;script=null;cine=null;mode=0;orbit=.43;orbitY=2.23
 const lesson=cfg.kind==='tutorial'
 onRoad=cfg.kind==='road';rally=cfg.kind==='rally'
 if(rally){chooseBiome(cfg.biome??biome);mode=4}
 full=!onRoad&&!rally&&!lesson&&cfg.mode==='full'
 $('license').selectedIndex=cfg.license==='C1'&&!lesson?1:0
 $('track').selectedIndex=onRoad?3:rally?2:full?1:0
 license()
 if(cfg.kind==='yard'&&!full){exam=cfg.mode==='exam';item=exam?0:cfg.item||0;reset()}
 if(lesson){item=2;reset();document.body.classList.add('tutoring');tutorial.start()}
 if(rally&&cfg.demo){auto=true;mode=3}
 relabel()
}
function resumeGame(){menu.hide();if(paused)pause();$('toast').textContent=''}
function toMenu(){
 tutorial.stop();document.body.classList.remove('tutoring')
 auto=false;script=null;cine=null
 if(!paused)pause()
 $('toast').textContent='';menuScene=true;mode=1;orbit=2.48;orbitY=1.41
 menu.showMain()
}
if(params.has('menu')||!navigator.webdriver&&![...params.keys()].some(k=>!['framed','mobile','desktop'].includes(k))){toMenu();menu.showTitle()}
// Test hook (also used to record the trailer).
window.kemu={play,hud,penalty,get arc(){return arc},get creep(){return creep},get mirrors(){return glassAt},eye:()=>[-.365,view[0]/100,.144+view[1]/100],pilot(){piloted=true;autopilot();return {}},get codriver(){return codriver},get ghost(){return ghost},get music(){return [tunes.track,tunes.level]},chooseBiome,get biome(){return biome},get road(){return exam3?.c},get focus(){return kit?.focused},aimOf(id){const t=kit.aimOf(id);return {dx:look-t.look,dy:tilt-t.tilt}},get score(){return score},get lesson(){return lesson&&tutor.current()},get phase(){return phase},get item(){return item},get done(){return done},get manual(){return manual},get signal(){return signal},get park(){return park},get faults(){return Array.from($('log').children,p=>p.dataset.msg)},setTeach,setTrails,get gear(){return gear},get paused(){return paused},get state(){return state},get lap(){return lap},get world(){return stageWorld},get auto(){return auto},set auto(v){auto=v},
 get mode(){return mode},set mode(v){mode=v;cine=null},set night(v){if(rally)lap.night=v;else night=v;climate()},reset,checkpoint,
 // Put the car on the stage at distance s, already moving at v m/s.
 place(s,v=0){
  const w=rallyWorld(),[x,z,a]=w.pose(s)
  Object.assign(state,{x,z,a,v,vy:0,r:0,k:0,wheel:0});state.chassis=rallyChassis();state.chassis.rpm=1500+v*60
  Object.assign(lap,{i:-1,s,dist:s,zone:w.zoneAt(s),running:true,count:-9});done=false;cine=null;ground.setSeason(BIOMES[biome].weather);climate()
 },
 // Yard set-up for the trailer's opening shot.
 yard(i,g){rally=false;full=false;$('track').selectedIndex=0;$('license').selectedIndex=0;license();item=i;reset();gear=g},
 set rally(v){rally=v;full=false;script=null;license()},
 set drive(f){script=f;piloted=false},
 set look(v){look=v},set orbit(v){orbit=v},set orbitY(v){orbitY=v},
 // Roadside camera ahead metres up the road, side metres off the centreline, h metres up.
 shoot(ahead,side,h=1.5,hold=false){mode=3;cine=pickCine(ahead,side,h);cine.hold=hold;return clearView(cine,ahead,hold)},
 clear:clearView,
 tick(dt=1/30,draw=true){
  captureClock+=dt*1000;advance(dt,captureClock,draw)
  const m=state.chassis
  return {rpm:m.rpm,gas:m.gas,kmh:abs(state.v)*3.6,slip:tireSlip(),surface:rally?soundOf[groundKind]:'asphalt',cabin:!mode,engine,s:rally?lap.s:0}
 }}
// Roadside camera for the cine view: a spot ahead of the car that sees the road from the car's
// position up to just past the camera, with no tree trunk, rock or hillside in the way.
function pickCine(ahead,side,h){
 const w=stageWorld,L=w.length
 let first=null
 for(let k=0;k<16;k++){
  const d=ahead??25+abs(state.v)*3+rallyRandom()*25,sd=side??(rallyRandom()<.5?-1:1)*(7+rallyRandom()*7)
  const s=(lap.s+d)%L,[x,z]=w.pose(s,sd),c={s,x,z,y:height(z,x)+(h??1+rallyRandom()*3)}
  if(ahead!=null||clearView(c,d))return c
  first??=c
 }
 return first
}
function clearView(c,d,geometry=false){
 const w=stageWorld,L=w.length
 if(w.collide(c.x,c.z,1.5))return false
 // A final framing pass checks the actual scenery, including non-colliding canopies.
 if(geometry){
  w.group.updateMatrixWorld()
  const origin=new V(c.x,c.y,c.z),ray=new T.Raycaster()
  for(let offset=-22;offset<=25;offset+=3){
   const [x,z]=w.pose((c.s+offset+L)%L)
   const delta=new V(x,height(z,x)+.85,z).sub(origin)
   ray.far=delta.length()-.7
   ray.set(origin,delta.normalize())
   if(ray.intersectObject(w.group,true).some(hit=>hit.object.material?.opacity>.6))return false
  }
 }
 for(let t=lap.s;t<=lap.s+d+18;t+=2){
  const [tx,tz]=w.pose((t+L)%L),ty=height(tz,tx)+1,dx=tx-c.x,dz=tz-c.z,len=Math.hypot(dx,dz),n=Math.ceil(len/.9)
  for(let i=1;i<n-1;i++){
   const f=i/n,px=c.x+dx*f,pz=c.z+dz*f,py=c.y+(ty-c.y)*f
   if(w.collide(px,pz,1.1)||height(pz,px)>py-.25)return false
  }
 }
 return true
}
function tireSlip(){
 if(rally)return clamp(state.chassis.slip||0,0,1)
 const speed=abs(state.v),ch=state.chassis
 const turn=(abs(ch.lateral)-3.4)/2.8
 const emergency=(max(brake,ch.brake,park?1:0)-.7)*3.5*clamp((speed-.48)/1.7,0,1)
 return clamp(max(turn,emergency),0,1)
}
let script=null,piloted=false
// The steering slider of the yard. Phones keep their plain one for the road test and the rally stages.
const arc=steerArc({text:textFor,touch,fine:()=>!manual})
// How fast the car creeps with no foot on the gas.
const creep=creepSlider({text:textFor,read,save});$('guide').after(creep.el)
if(touch)document.querySelector('.t-right').append(arc.el);else $('actions').prepend(arc.el)
function frame(t){
 // 60 fps is plenty on a phone; 120 Hz screens would only drain the battery.
 if(touch&&t-last<14){requestAnimationFrame(frame);return}
 if(!recording)advance(min(.12,(t-last)*.001),t)
 if(touch)adapt((t-last)*.001)
 last=t
 requestAnimationFrame(frame)
}
function advance(dt,t,draw=true){
 inputs(dt)
 const sliding=slider&&!onRoad&&!rally&&!menuScene
 document.body.classList.toggle('yard',!touch&&!onRoad&&!rally)
 document.body.classList.toggle('arc',sliding)
 if(!sliding||dialog.open)arc.release()
 if(!paused&&!dialog.open)arc.step(dt,state.wheel,abs(steer)>.03)
 if(arc.active&&!block)steer=arc.wheel
 if(script){const o=script(state)||{};if(o.gas!=null)gas=o.gas;if(o.brake!=null)brake=o.brake;if(o.steer!=null)steer=o.steer}
 const active=!dialog.open&&!block&&!paused,delta=dt
 force.tick(t,pad,conf,src.selectedIndex,state.v,brake,gear,block,paused,dialog)
 if(active){dt*=timeScale;const span=dt;while(dt>0){step(min(.01,dt));dt-=.01}teachTick(span)}
 if(!draw)return
 const skid=tireSlip()
 if(!paused&&!dialog.open)ground.update(delta,state,rally&&groundKind!=='asphalt'&&groundKind!=='wet'?0:skid,mode===3&&cine?cine:null)
 audio.update(state,active&&(touch?!document.hidden:document.hasFocus())?+$('volume').value/100*(codriver.talking?.6:1):0,skid,engine,!mode,rally?soundOf[groundKind]:season===1?'wet':'asphalt',rally)
 // Music plays in the menu and on rally stages only: the yard and the road test stay quiet, like the real exam.
 tunes.update(audio.context,recording?null:menuScene?'menu':rally?lap.gate>2?'final':'rally':null,
  (touch?!document.hidden:document.hasFocus())?musicVolume/100*(paused&&!menuScene?.4:codriver.talking?.55:1):0)
 if(onRoad){
  city.update(exam3.c)
  rallyWeather(roadAtmosphere,false,state.x,0,state.z)
 }
 if(rally)rallyWeather(stageWorld.atmosphere(lap.s),activeNight(),state.x,height(state.z),state.z)
 hud();teachHud(delta)
 creep.draw()
 // In the yard a lost point drops in right under the task, high in the middle.
 const alert=$('deductions')
 if(alert.firstChild){
  const card=document.body.classList.contains('yard')&&$('guide').getBoundingClientRect()
  alert.style.top=card?.height?round(card.bottom+10)+'px':''
 }
 if(sliding)arc.draw(lesson&&!done?tutor.current()?.want:null)
 if(touch&&!menu.isOpen())touchHud()
 document.body.classList.toggle('menuopen',menu.isOpen())
 if(menuScene&&!reducedMotion.matches){orbit+=delta*.068;orbitY=1.52+.22*sin(orbit*2.4)}
 if(tutorial.active)tutorial.tick({kmh:abs(state.v)*3.6,v:state.v,gear,gas,brake,steer:-steer,mode,signal,handbrake:!!park,paused:paused||dialog.open,dt:delta})
 // Parked cars and paused scenes do not need four identical renders on every animation frame.
 const m=state.chassis
 const stamp=[(onRoad||mode===4||rally||season===1||season===3||ground.moving())&&!paused&&!dialog.open?round(t/(rally?8:33)):0,lesson&&!paused?round(t/16):0,trails,innerWidth,innerHeight,item,mode,view.join(),look,tilt,orbit,orbitY,focus,glance,gear,park,brake>.08,signal,signal&&t%820<410,state.x,state.z,state.a,state.wheel,round(m.rpm),round(m.pitch*10000),round(m.roll*10000),round(m.lift*10000),round(state.v*100)].join('|')
 if(stamp!==rendered)stale=touch?3:2
 if(stale>0||recording){stale--;render();rendered=stamp}
}
requestAnimationFrame(frame)
