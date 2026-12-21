import {tr,lang,applyDom,setLang,addTranslations} from './i18n.js'
import {createMenu,MENU_EN} from './menu.js'
import {createTutorial,TUTORIAL_EN} from './tutorial.js'
import {suspension,setSuspension} from './suspension.js'
import {acoustics} from './audio.js'
import {surfaces} from './surface.js'
import {steeringFeel} from './feedback.js'
import {route,layouts,approach,nav} from './layout.js'
import {wheelControls} from './wheel-controls.js'
import {chassis,dynamics} from './dynamics.js'
import {rallyStage,ZONES} from './rally.js'
import {rallyChassis,rallyDynamics} from './rally-dynamics.js'
import * as T from 'three'
import {valley} from './valley.js'
import {sedan} from './sedan.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const $=id=>document.getElementById(id),{sin,cos,tan,atan,atan2,abs,min,max,sign,hypot,PI,round}=Math,V=T.Vector3,clamp=(x,l=-1,h=1)=>max(l,min(h,x)),rad=PI/180
const canvas=document.querySelector('canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(67,1,.025,240)
renderer.setPixelRatio(min(devicePixelRatio,1.45));renderer.setSize(innerWidth,innerHeight,false)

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
let rally=false,stageWorld=null,lap={},full=false,entering=false,updateNav,field,lines=[],item=0,stages=[],state={},mode=0,exam=false,score=100,phase=0,elapsed=0,started=false,done=false,errors=new Set(),guide='',stopTime=0,wasMoving=false,signal=0,park=false,engine=true,gear='P',manual=false,resultFn=null
const start=[[9,-3.35,-PI/2],[7,-1.3,-PI/2],[0,6,0],[-.65,7,0],[.55,5,0]]
const slope=z=>z>=1.5?0:z>=-1.5?(1.5-z)**2/60:z>=-18.5?-z*.1:z>=-21.5?2-(21.5+z)**2/60:2
const hill=z=>slope(full&&z< -22?-44-z:z)
const height=(z,x=state.x)=>rally?stageWorld.height(z,x):full?(abs(z+35)<=2.31?hill(x):0):item===4?hill(z):0
const surface=z=>item===4?hill(z):0
let rallySeed=7
const rallyRandom=()=>(rallySeed=rallySeed*16807%2147483647)/2147483647
let rallyNav=null,yardView=null
function rallyWorld(){
 if(!stageWorld){stageWorld=rallyStage({scene,tex,random:rallyRandom});stageWorld.group.visible=false}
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
function build(){
 whole.traverse(m=>{if(!m.isMesh)return
  m.geometry.dispose();if(m.material.map&&m.material!==road){m.material.map.dispose();m.material.dispose();mats.delete(m.material)}
 })
 whole.clear();stages=[];yard(full);whole.visible=!rally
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
  for(const z of [1,6])arrow(-39,z,PI)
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
  for(let s of [-1,1])line(s*(a+d),0,s*(a+d),-d,white,false)
 }else if(item===1){
  let a=3.87575
  path([[-12,0],[-a,0],[-a,2.504],[a,2.504],[a,0],[14,0]])
  line(-12,-3.356,14,-3.356)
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
  for(let z of [-6.7515,-6.1015,-7.4015])line(-1.75,z,1.75,z,z===-6.7515?gold:white,false)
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
const {car,body,outside,cockpit,tires,steering,needles,running,lights,instrument}=sedan({scene,mesh,group,box,tex,reflection,glass,dir})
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
const mirrors=[-1,0,1].map(s=>{
 const t=new T.WebGLRenderTarget(s?448:512,s?248:150)
 
 return {s,t}
})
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
 cockpit.visible=mode===0;running.visible=outside.visible=!cockpit.visible;lights(gear,brake>.08||park,signal,performance.now()%820<410,night)
 instrument(gear,(abs(state.v)*3.6).toFixed(1),signal,performance.now()%820<410,park)
 // A tall (phone) screen keeps the car and the road in view: wider lens, chase camera further back.
 const tall=h>w
 cam.near=mode?.32:.025;cam.far=rally?1500:240;cam.aspect=w/h;cam.fov=mode===0?min(100,view[2]*(tall?1.35:1)):mode===1?(tall?62:43):mode===3?(tall?42:30):45
 cam.updateProjectionMatrix();cam.up.set(0,1,0)
 if(!mode){
  cam.position.copy(worldPos(-.365,view[0]/100,.144+view[1]/100))
  body.getWorldQuaternion(cam.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(-.137+tilt,glance*1.14+look,0,'YXZ')))
 }else if(mode===1){const r=7.46*(tall?1.3:1);cam.position.copy(car.localToWorld(new V(r*sin(orbit),orbitY*(tall?1.35:1),r*cos(orbit))))
  cam.lookAt(car.localToWorld(new V(0,.85,-.51)))}
 else if(mode===3){
  const w=stageWorld,L=w.length
  if(!cine||!cine.hold&&(lap.s-cine.s+L)%L<L/2&&(lap.s-cine.s+L)%L>22)cine=pickCine()
  cam.position.set(cine.x,cine.y,cine.z);cam.lookAt(car.position.x,car.position.y+.7,car.position.z)
 }
 else{cam.up.set(0,0,-1);cam.position.copy(car.position).add(new V(0,19,0));cam.lookAt(car.position)}
 sky.position.copy(cam.position)
 renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);renderer.render(scene,cam)
 if(mode)return
 cockpit.visible=false;running.visible=outside.visible=true
 for(let {s,t} of mirrors){
  const i=s<0?3:s>0?5:7
  mirrorCamera.position.copy(worldPos(s*1.02,s?1.12:1.28,s?-.61:2.33))
  body.getWorldQuaternion(mirrorCamera.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(-view[i+1]*rad,PI+(s||1)*view[i]*rad,0,'YXZ')))
  mirrorCamera.near=.085;mirrorCamera.aspect=t.width/t.height;mirrorCamera.fov=s?47:23;mirrorCamera.updateProjectionMatrix()
  renderer.setRenderTarget(t);renderer.render(scene,mirrorCamera);renderer.setRenderTarget(null)
  const width=round(min(w*(s?.208:.19),h*(s?.403:.37))*(focus===s+2?1.56:1)),hh=round(width/mirrorCamera.aspect)
  const x=s<0?14:s>0?w-width-14:round(w*.517-width/2),y=s?round(h*.342):h-hh-(w<1050?74:13)
  tile.material.uniforms.aspect.value=mirrorCamera.aspect
  tile.material.uniforms.side.value=s
  tile.material.uniforms.feed.value=t.texture
  renderer.autoClear=false;renderer.setScissorTest(true)
  renderer.setScissor(x,y,width,hh);renderer.setViewport(x,y,width,hh);renderer.render(overlay,flat);renderer.autoClear=true;renderer.setScissorTest(false)
 }
}
onresize=()=>{renderer.setSize(innerWidth,innerHeight,false);rendered=''}
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){if(mode===1){orbit-=e.movementX*.006;orbitY=clamp(orbitY+e.movementY*.018,1.12,8);return}look=clamp(look-e.movementX*.005,-1.58,1.58);tilt=clamp(tilt-e.movementY*.004,-.55,.53)}}
canvas.ondblclick=()=>{look=tilt=0;orbit=.43;orbitY=2.23}
const keys=new Set(),src=$('source'),idx=$('idx'),dialog=$('settings')
const local=location.hostname==='127.0.0.1'&&location.port==='18753'
const wheel=wheelControls({read,save})
let paused=false,focus=0,glance=0,noticeUntil=0
function notice(msg){$('toast').textContent=msg;noticeUntil=now()+1650}
const force=steeringFeel({$,local,read,save,notice})
const ground=surfaces({scene,tex,height,random}),audio=acoustics()
let season=read('season',0),night=read('night',false)
function climate(){
 if(!rally)weather(season,night)
 $('env').textContent=tr(rally?ZONES[lap.zone||0].name:['春 · 晴','夏 · 雨','秋 · 叶','冬 · 雪'][season])+(night?' ☾':'')
 $('night').checked=night
 Array.from($('seasons').children).forEach((b,i)=>{
  b.classList.toggle('active',i===season)
  b.onclick=()=>{season=i;if(!rally)ground.setSeason(i);climate()}
 })
 // Three r160 uses per-material reflection intensity.
 scene.traverse(m=>{
  if(!m.material?.isMeshStandardMaterial||m.material.envMap)return
  const p=m.material
  p.userData.day??=p.envMapIntensity;p.envMapIntensity=p.userData.day*(night?.105:1)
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
 paused=!paused;keys.clear()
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
src.selectedIndex=local?2:0
async function poll(){
 if(src.selectedIndex===2&&local)try{
 const res=await fetch('/wheel',{signal:AbortSignal.timeout(600)})
 devices=await res.json();latest=performance.now()
 }catch{devices=[]}
 setTimeout(poll,src.selectedIndex===2?18:400)
}
poll()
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
function inputs(){
 const n=src.selectedIndex,list=n===2?(performance.now()-latest<500?devices:[]):n?Array.from(navigator.getGamepads?.()||[]).filter(Boolean):[]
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
 if(manual&&wheel.held('6'))clutch=1
 if(pad){
  let b=Array.from(pad.buttons,button)
  if(n===1){steer=abs(pad.axes[0])>.09?-pad.axes[0]:0;gas=max(gas,b[7]||0);brake=max(brake,b[6]||0)}
  else{
   const axis=i=>clamp((raw[i]-conf.base[i])/(conf.end[i]-conf.base[i]),0,1)
   steer=clamp((raw[0]-conf.base[0])/abs(conf.end[0]-conf.base[0]))*(conf.inv?1:-1)
   if(abs(steer)<.012)steer=0
   gas=max(gas,axis(1));brake=max(brake,axis(2))
  }
  for(let k of actions)wheelAction(k)
  if(n===1&&!dialog.open&&!paused)b.forEach((x,i)=>{if(x>.5&&previous[i]<=.5){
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
function reset(fresh=true){
 force.off()
 if(paused)pause()
 if(fresh){score=100;$('log').textContent=''}
 if(full)item=0
 entering=false
 if(rally){
  const w=rallyWorld(),[x,z,a]=w.pose(6)
  state={x,z,a,v:0,vy:0,r:0,k:0,wheel:0,c:1,chassis:rallyChassis()}
  lap={time:0,running:false,dist:6,s:6,i:-1,zone:0,gate:0,splits:[],hits:0,best:read('rallyBest',null),bestSplits:read('rallySplits',[])}
  w.group.visible=true
 }else{
  const [x,z,a]=full?[-39,-12,0]:start[item]
  state={x,z,a,v:0,k:0,wheel:0,c:1,chassis:chassis()}
  if(stageWorld)stageWorld.group.visible=false
 }
 stage(rally);ground.stage(rally)
 started=done=park=wasMoving=false;focus=phase=elapsed=signal=stopTime=look=tilt=until=0;engine=true
 gear=rally?(manual?'1':'D'):manual?'N':'P';keys.clear();errors.clear();build();ground.reset(full,item,stages);ground.setSeason(rally?0:season);climate()
 $('gear').replaceChildren(...gears().map(g=>{let b=document.createElement('button');b.textContent=g;b.onclick=()=>select(g);return b}))
 $('title').textContent=rally?tr('iKun拉力 · 山麓赛段'):full?tr('全场连练  /  0{n}  {name}',{n:1,name:tr(names[0])}):tr('{mode}  /  {name}',{mode:tr(exam?'模拟考试':'自由练习'),name:tr(names[item])});resultFn=null;$('result').textContent=''
 $('item').hidden=$('next').hidden=$('exam').hidden=full||rally;$('track').selectedIndex=rally?2:Number(full)
 $('item').selectedIndex=item;$('exam').classList.toggle('active',exam);$('exam').textContent=tr(exam?'退出考试':'模拟考试')
}
function license(){
 manual=$('license').selectedIndex===1
 $('item').replaceChildren(...names.slice(0,manual?5:4).map(n=>new Option(tr(n))))
 item=0;exam=false;reset()
}
$('track').onchange=()=>{full=$('track').selectedIndex===1;rally=$('track').selectedIndex===2;license()}
$('license').onchange=license;$('item').onchange=()=>{exam=false;item=$('item').selectedIndex;reset()}
$('restart').onclick=()=>{if(exam)item=0;reset()}
$('exam').onclick=()=>{exam=!exam;item=0;reset()}
$('next').onclick=()=>{
 if(full)return
 if(exam&&(!done||score<80))return warn(tr('请先通过当前项目'))
 if(++item>=(manual?5:4)){item=0;exam=false;reset()}else reset(!exam)
}
$('park').onclick=()=>park=!park
$('left').onclick=()=>signal=signal===1?0:1;$('right').onclick=()=>signal=signal===-1?0:-1
$('camera').onclick=()=>{$('camera').textContent=tr(['驾驶室 C','跟车 C','俯视 C'][mode=(mode+1)%3])}
function settings(dev){
 force.off();document.body.classList.remove('minimal')
 $('inputs').hidden=dev!==true;$('views').hidden=dev!==false;$('conditions').hidden=dev!=='env'
 keys.clear();dialog.showModal();dialog.scrollTop=0
}
$('env').onclick=()=>settings('env')
$('device').onclick=()=>settings(true);$('adjust').onclick=()=>settings(false);$('hide').onclick=()=>dialog.close()
onkeydown=e=>{
 if(dialog.open)return
 const k=e.key.toLowerCase();if(k===' '||k.startsWith('arrow'))e.preventDefault()
 keys.add(k);if(e.repeat)return
 if(rally&&(k===' '||k==='r')){if(k==='r')checkpoint();return}
 let id={c:'camera',q:'left',e:'right',r:'restart',' ':'park'}[k];if(id)$(id).click()
 if(k==='escape'){if(!paused)pause();$('toast').textContent='';menu.showPause()}
 if(k==='h')document.body.classList.toggle('minimal')
 if(k==='i'&&(gear==='N'||clutch))engine=true
 if(manual){if(/^[0-5]$/.test(k)||k==='b')select(k==='b'?'R':k==='0'?'N':k)}
 else if(/^[1-4]$/.test(k))select(gears()[+k-1])
}
onkeyup=e=>keys.delete(e.key.toLowerCase());onblur=()=>{keys.clear();if(abs(state.v)>.01&&!rally)park=true}
// Low-speed bicycle model integrated at the rear axle, with independent inner and outer steering angles.
function step(dt){
 const s=state
 if(rally)return rallyStep(dt)
 const stalled=dynamics(s,dt,{wb,maxSteer,rear,manual,gear,gas,brake,clutch,steer,pad,park,engine,height})
 if(stalled){engine=false;warn(tr('发动机熄火，踩离合按 I 点火'));penalty('熄火',10)}
 if(abs(s.x)>(full?51:29)||s.z< (full?-45:-42)||s.z>(full?21:18)){park=true;warn(tr('已离开训练区域，请按 R 重练'))}
 judge(dt)
}
const soundOf={asphalt:'asphalt',wet:'wet',gravel:'gravel',snow:'snow',grass:'gravel'}
let groundKind='asphalt',lastX=0,lastZ=0
// Demo driver for tests and the trailer: pure pursuit on the centreline, speed from the
// tightest bend it can still brake for (cornering limit scaled by the surface grip).
const zoneGrip=[1,.74,.62,.36]
let autoStall=0
function autopilot(){
 const w=stageWorld,{K,count}=w.samples,L=w.length,s=state
 const loc=w.locate(s.x,s.z,lap.i),v=max(abs(s.v),4),grip=w.surfaceAt(s.x,s.z,lap.i).grip
 const [tx,tz]=w.pose((loc.s+5+v*.62)%L)
 let err=atan2(-(tx-s.x),-(tz-s.z))-s.a;err=atan2(sin(err),cos(err))
 steer=clamp(err*2.3-(s.r||0)*.1)
 let vmax=44
 for(let d=0;d<18+v*v/(9*grip);d+=4){
  const at=(loc.s+d)%L,k=abs(K[Math.floor(at/2)%count]),g=min(grip,zoneGrip[w.zoneAt(at)])
  // brake for the bend with the grip of the surface the car is on now
  vmax=min(vmax,Math.sqrt(g*(g<.5?6:7.2)/max(k,1e-4)+2*4.2*min(grip,g)*d))
 }
 gas=clamp((vmax-v)*.45,0,1);brake=clamp((v-vmax)*.6,0,1);clutch=0
 // Stuck against a tree or rock: put the car back on the road a little further on.
 autoStall=abs(s.v)<.5&&lap.running?autoStall+1/60:0
 if(autoStall>2.5){autoStall=0;kemu.place((loc.s+4)%L,4)}
}
function rallyStep(dt){
 const s=state,w=stageWorld,hand=park||keys.has(' ')||wheel.held('4')
 lastX=s.x;lastZ=s.z
 groundKind=w.surfaceAt(s.x,s.z,lap.i).kind
 rallyDynamics(s,dt,{wb,maxSteer,manual,gear,gas,brake,steer,handbrake:hand?1:0,wheelDevice:auto||src.selectedIndex>1&&!!pad,engine,height,surface:(x,z)=>w.surfaceAt(x,z,lap.i)})
 if(w.collide(s.x,s.z,1.05)){
  s.x=lastX;s.z=lastZ;s.v*=-.2;s.vy=0;s.r=0
  if(performance.now()>until-1600){lap.hits++;warn(tr('撞上障碍物'))}
 }
 const loc=w.locate(s.x,s.z,lap.i),L=w.length
 lap.i=loc.i
 let ds=loc.s-lap.s;if(ds>L/2)ds-=L;if(ds<-L/2)ds+=L
 lap.s=loc.s
 if(abs(ds)<40)lap.dist+=ds
 if(!lap.running&&!done&&(gas>.08||abs(s.v)>3)){lap.running=started=true}
 if(lap.running&&!done){
  lap.time+=dt
  const gates=w.zoneStarts
  while(lap.gate<3&&lap.dist>=gates[lap.gate+1]){
   lap.gate++;lap.splits.push(lap.time)
   const b=lap.bestSplits[lap.gate-1]
   notice(tr(ZONES[lap.gate].title)+'  ·  '+clock(lap.time)+(b?'  ('+(lap.time<b?'−':'+')+abs(lap.time-b).toFixed(1)+')':''))
  }
  if(lap.dist>=L){
   done=true;lap.running=false
   const t=lap.time,best=lap.best
   if(!best||t<best){save('rallyBest',t);save('rallySplits',lap.splits);lap.best=t}
   resultFn=()=>{const detail=best?(t<best?tr('新纪录！'):tr('最佳 {time}',{time:clock(best)})):tr('首次完赛');return tr('完赛 · {time}  ·  {detail}  ·  按 R 重跑',{time:clock(t),detail})}
   $('result').textContent=resultFn()
  }
 }
 const zone=w.zoneAt(lap.s)
 if(zone!==lap.zone){lap.zone=zone;ground.setSeason(zone);climate()}
 if(abs(loc.lateral)>38)warn(tr('已偏离赛道 · 按 R 回到检查点'))
}
// R on the stage: back onto the road at the last gate passed (or the start); the clock keeps running.
function checkpoint(){
 if(!rally)return
 if(done){reset();return}
 const w=stageWorld,s=w.zoneStarts[lap.gate]+(lap.gate?8:6),[x,z,a]=w.pose(s)
 Object.assign(state,{x,z,a,v:0,vy:0,r:0,k:0,wheel:0});state.chassis=rallyChassis()
 lap.i=-1;lap.s=s;lap.dist=s;if(lap.running)lap.time+=5
 notice(tr(lap.running?'回到检查点 · 罚时 5 秒':'回到起点'))
}
function penalty(msg,n){
 if(done||errors.has(msg))return
 errors.add(msg);score=max(0,score-n)
 const p=document.createElement('div');p.dataset.msg=msg;p.dataset.n=n;p.textContent=tr('{msg}  −{n} 分',{msg:tr(msg),n});$('log').prepend(p)
 if(exam&&score<80){done=true;park=true;resultFn=()=>tr('本次未通过 · 按 R 重新考试');$('result').textContent=resultFn()}
}
function judge(dt){
 if(done)return
 if(full&&entering){
  guide=approach(item,state,manual)
  if(guide)return
  entering=false
 }
 const {x,z,a,v}=full?layouts[item].local(state):state,c=cos(a),s=sin(a),moving=abs(v)>.045
 const X=(u,t)=>x+u*c+t*s,Z=(u,t)=>z-u*s+t*c
 const pts=[-half,half].flatMap(u=>[-front,front].map(t=>[X(u,t),Z(u,t)]))
 const wheels=[-1,1].flatMap(k=>[-1.354,1.25].map(t=>[X(k*(t<0?.73:.75),t),Z(k*(t<0?.73:.75),t)]))
 const inside=(w,d)=>pts.every(([u,t])=>abs(u)<w-.075&&t>.075&&t<d-.075)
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
 if(manual)guide=guide.replaceAll('D 挡','1 挡')
 if((moving&&!(item===1&&full))||item===1&&gear==='R')started=true
 if(!started)return
 elapsed+=dt
 if(!item&&elapsed>210||item===1&&elapsed>90)penalty('项目超时',100)
 // Clip each painted segment against the vehicle rectangle in vehicle space.
 for(let [A,B,C,D] of lines){
  let dx=C-A,dz=D-B
  if(item===0){
   let lo=0,hi=1
   for(let [p,q,h] of [[(A-x)*c-(B-z)*s,dx*c-dz*s,half+.075],[(A-x)*s+(B-z)*c,dx*s+dz*c,front+.075]]){
    if(abs(q)<1e-8){if(abs(p)>h)lo=2;continue}
    const u=(-h-p)/q,t=(h-p)/q;lo=max(lo,min(u,t));hi=min(hi,max(u,t))
   }
   if(lo<=hi)penalty('车身出线',100)
  }else if(wheels.some(([u,t])=>{
   const f=clamp(((u-A)*dx+(t-B)*dz)/(dx*dx+dz*dz),0,1)
   return hypot(u-A-f*dx,t-B-f*dz)<.165
  }))penalty('车轮压线',100)
 }
 if(done)return
 let end=false,stopped=abs(v)<.012
 if(item===0){
  if((phase===0||phase===2)&&inside(1.152,5.201)&&stopped&&c>.97)phase++
  else if(phase===1&&X(0,-front)<-7.9035&&z<0)phase++
  else if(phase===3&&(full?-1:1)*X(0,-front)>7.9035&&z<0)end=true
 }else if(item===1){
  if(!phase&&inside(3.87575,2.504)&&stopped&&s<-.95)phase++
  if(phase&&moving&&gear!=='R'&&signal!==1&&z>1)penalty('驶出未开左转向灯',10)
  end=phase&&pts.every(p=>p[1]<0)&&x>4
 }else if(item===2){
  let p=stages.at(-1);end=abs(x-p[0])<1.75&&z<p[1]-front&&c>.7
 }else if(item===3){
  if(x>.3&&signal!==(full?1:-1))penalty(full?'未开左转向灯':'未开右转向灯',10)
  end=x>7&&abs(z)<1.8
 }else{
  const delta=Z(0,-front)+6.7515
  if(!phase&&abs(delta)<.65&&stopped){phase++;state.stopZ=z}
  if(!phase&&delta<-.65)penalty('未定点停车',100)
  if(phase===1&&park)phase++
  if(phase&&z-state.stopZ>.3)penalty('后溜超过 30 厘米',100)
  end=!full&&phase===2&&z< -22
 }
 if(moving){stopTime=0;wasMoving=true}
 else if(wasMoving&&(item===0&&phase%2===0||item===1&&!phase||item===2)){
  stopTime+=dt;if(stopTime>1.5){wasMoving=false;errors.delete('中途停车');penalty('中途停车',5)}
 }
 if(end&&full){
  item=route[route.indexOf(item)+1];lines=course[item]
  phase=elapsed=stopTime=0;started=wasMoving=false;entering=true;errors.clear()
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
function hud(){
 if(full)updateNav(state,item)
 if(rally)rallyNav?.(state)
 if(!paused&&now()>noticeUntil)$('toast').textContent=''
 $('help').hidden=started||gear!=='P';$('help').textContent=tr(src.selectedIndex>1?'○ 倒挡　× 前进　□ 手刹　△ 视角':src.selectedIndex===1?'LB / RB 换挡　A 手刹　Y 视角':'W / S 油门制动　A / D 转向　Q / E 灯')
 $('speed').textContent=(abs(state.v)*3.6).toFixed(1)
 for(let b of $('gear').children)b.classList.toggle('active',b.textContent===gear)
 $('park').classList.toggle('active',park);$('left').classList.toggle('active',signal===1);$('right').classList.toggle('active',signal===-1)
 $('tele').textContent=tr('转向 {steer}°  油 {gas}%  刹 {brake}%',{steer:round(-state.wheel*540),gas:round(gas*100),brake:round(brake*100)})

 if(rally){
  const L=stageWorld.length,b=lap.bestSplits
  $('title').textContent=tr('iKun拉力 · 山麓赛段  /  {zone}',{zone:tr(ZONES[lap.zone].title)})
  $('task').textContent=block?tr('请打开输入设置，连接设备并标定'):performance.now()<until?warning:!lap.running&&!done?tr('踩油门出发 · 空格 手刹 · R 回检查点'):
   tr('赛段 {n} / 4',{n:lap.gate+1})+'  ·  '+(max(0,lap.dist)/1000).toFixed(2)+' / '+(L/1000).toFixed(2)+' km'
  $('status').textContent=tr('用时 {time}',{time:clock(lap.time)})+(lap.splits.length?'  ·  '+tr('分段 {splits}',{splits:lap.splits.map((t,i)=>clock(t)+(b[i]?'('+(t<b[i]?'−':'+')+abs(t-b[i]).toFixed(1)+')':'')).join(' ')}):'')+(lap.best?'  ·  '+tr('最佳 {time}',{time:clock(lap.best)}):'')+'  ·  '+(state.chassis.autoGear>0?tr('挡位 {g}',{g:state.chassis.autoGear}):gear)
  return
 }
 $('task').textContent=block?tr('请打开输入设置，连接设备并标定'):performance.now()<until?warning:!engine?tr('已熄火 · 踩离合按 I'):gear==='P'?tr(src.selectedIndex>1?'踩住制动，按 ○ 倒挡或 × 前进':src.selectedIndex===1?'踩住制动，按 LB / RB 换挡':'踩住 S 制动，按 2 倒挡或 4 前进挡'):tr(guide)
 $('status').textContent=tr('{score} 分  ·  {sec} 秒',{score,sec:elapsed.toFixed(1)})+(item<2?tr(' / {limit} 秒',{limit:[210,90][item]}):'')+'  ·  '+(park?tr('手刹已拉起'):src.options[src.selectedIndex].text)
}
let last=0,rendered=''
if(params.get('track')==='rally')rally=true
if(params.has('cam'))mode=params.get('cam')==='cine'?3:+params.get('cam')||0
license()
function relabel(){
 const setText=(el,v)=>{if(el.textContent!==v)el.textContent=v}
 $('title').textContent=rally?tr('iKun拉力 · 山麓赛段  /  {zone}',{zone:tr(ZONES[lap.zone||0].title)}):full?tr('全场连练  /  0{n}  {name}',{n:route.indexOf(item)+1,name:tr(item===4&&!manual?'终点区':names[item])}):tr('{mode}  /  {name}',{mode:tr(exam?'模拟考试':'自由练习'),name:tr(names[item])})
 setText($('camera'),tr(['驾驶室 C','跟车 C','俯视 C'][mode]||'驾驶室 C'))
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
document.title=tr('iKun驾校 · 科目二模拟训练')
applyDom(document.body)
// Front end: title, main menu, pause menu and the beginner tutorial. The game keeps rendering
// behind the menu, with the camera circling the car.
addTranslations(MENU_EN);addTranslations(TUTORIAL_EN)
{const s=read('suspension',null);if(s)setSuspension(s.hz,s.zeta)}
let menuScene=false
const menu=createMenu({tr,getLang:()=>lang,setLang,start:play,
 items:l=>names.slice(0,l==='C1'?5:4),
 best:()=>{const b=read('rallyBest',null);return b==null?null:clock(b)},
 getSettings:()=>({spring:suspension.hz,damping:suspension.zeta,volume:+$('volume').value,season,night}),
 setSettings(p){
  if(p.spring!=null||p.damping!=null){setSuspension(p.spring??suspension.hz,p.damping??suspension.zeta);save('suspension',{hz:suspension.hz,zeta:suspension.zeta})}
  if(p.volume!=null){$('volume').value=p.volume;$('volume').oninput()}
  if(p.season!=null){season=p.season;if(!rally)ground.setSeason(season)}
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
 rally=cfg.kind==='rally';full=!rally&&!lesson&&cfg.mode==='full'
 $('license').selectedIndex=cfg.license==='C1'&&!lesson?1:0
 $('track').selectedIndex=rally?2:full?1:0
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
 $('toast').textContent='';menuScene=true;mode=1
 menu.showMain()
}
if(params.has('menu')||!navigator.webdriver&&![...params.keys()].length){toMenu();menu.showTitle()}
// Test hook (also used to record the trailer).
window.kemu={get state(){return state},get lap(){return lap},get world(){return stageWorld},get auto(){return auto},set auto(v){auto=v},
 get mode(){return mode},set mode(v){mode=v;cine=null},set night(v){night=v;climate()},reset,checkpoint,
 // Put the car on the stage at distance s, already moving at v m/s.
 place(s,v=0){
  const w=rallyWorld(),[x,z,a]=w.pose(s)
  Object.assign(state,{x,z,a,v,vy:0,r:0,k:0,wheel:0});state.chassis=rallyChassis();state.chassis.rpm=1500+v*60
  Object.assign(lap,{i:-1,s,dist:s,zone:w.zoneAt(s),running:true});done=false;cine=null;ground.setSeason(lap.zone);climate()
 },
 // Yard set-up for the trailer's opening shot.
 yard(i,g){rally=false;full=false;$('track').selectedIndex=0;$('license').selectedIndex=0;license();item=i;reset();gear=g},
 set rally(v){rally=v;full=false;script=null;license()},
 set drive(f){script=f},
 set look(v){look=v},set orbit(v){orbit=v},set orbitY(v){orbitY=v},
 // Roadside camera ahead metres up the road, side metres off the centreline, h metres up.
 shoot(ahead,side,h=1.5,hold=false){mode=3;cine=pickCine(ahead,side,h);cine.hold=hold;return clearView(cine,ahead)},
 clear:clearView,
 tick(dt=1/30){
  captureClock+=dt*1000;advance(dt,captureClock)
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
function clearView(c,d){
 const w=stageWorld,L=w.length
 if(w.collide(c.x,c.z,1.5))return false
 for(const t of [lap.s+d*.1,lap.s+d*.5,c.s-12,c.s+15]){
  const [tx,tz]=w.pose((t+L)%L),ty=height(tz,tx)+1,dx=tx-c.x,dz=tz-c.z,len=Math.hypot(dx,dz),n=Math.ceil(len/1.5)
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
let script=null
function frame(t){
 if(!recording)advance(min(.12,(t-last)*.001),t)
 last=t
 requestAnimationFrame(frame)
}
function advance(dt,t){
 inputs()
 if(script){const o=script(state)||{};if(o.gas!=null)gas=o.gas;if(o.brake!=null)brake=o.brake;if(o.steer!=null)steer=o.steer}
 const active=!dialog.open&&!block&&!paused,delta=dt
 force.tick(t,pad,conf,src.selectedIndex,state.v,brake,gear,block,paused,dialog)
 if(active){dt*=timeScale;while(dt>0){step(min(.01,dt));dt-=.01}}
 const skid=tireSlip()
 if(!paused&&!dialog.open)ground.update(delta,state,rally&&groundKind!=='asphalt'&&groundKind!=='wet'?0:skid,mode===3&&cine?cine:null)
 audio.update(state,active&&document.hasFocus()?+$('volume').value/100:0,skid,engine,!mode,rally?soundOf[groundKind]:season===1?'wet':'asphalt')
 if(rally)rallyWeather(stageWorld.atmosphere(lap.s),night,state.x,height(state.z),state.z)
 hud()
 document.body.classList.toggle('menuopen',menu.isOpen())
 if(menuScene)orbit+=delta*.05
 if(tutorial.active)tutorial.tick({kmh:abs(state.v)*3.6,v:state.v,gear,gas,brake,steer:-steer,mode,signal,handbrake:!!park,paused:paused||dialog.open,dt:delta})
 // Parked cars and paused scenes do not need four identical renders on every animation frame.
 const m=state.chassis
 const stamp=[(rally||season===1||season===3||ground.moving())&&!paused&&!dialog.open?round(t/(rally?8:33)):0,innerWidth,innerHeight,item,mode,view.join(),look,tilt,orbit,orbitY,focus,glance,gear,park,brake>.08,signal,signal&&t%820<410,state.x,state.z,state.a,state.wheel,round(m.rpm),round(m.pitch*10000),round(m.roll*10000),round(m.lift*10000),round(state.v*100)].join('|')
 if(stamp!==rendered||recording){render();rendered=stamp}
}
requestAnimationFrame(frame)

