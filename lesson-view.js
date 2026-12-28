import * as T from 'three'

const {abs,atan,atan2,cos,sin,hypot,min,max,PI}=Math
const clamp=(x,lo=0,hi=1)=>max(lo,min(hi,x))
const mix=(a,b,t)=>a+(b-a)*t
const turn=(a,b)=>atan2(sin(b-a),cos(b-a))
const colors=[0xff7d1a,0x38a8ff]
const labels=['左前 LF','右前 RF','左后 LR','右后 RR']
const grades=[null,['完美','PERFECT'],['不错','GOOD'],['早了一点','A BIT EARLY'],['慢了一点','A BIT LATE']]
const steps=28, outlineSteps=12

function cardView(){
 const body=document.body,card=document.createElement('aside')
 card.id='lesson';card.hidden=true
 card.innerHTML=`<div class="lesson-grade"></div>
 <div class="lesson-cue"><div class="lesson-key">
  <svg class="lesson-ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><circle class="lesson-progress" cx="24" cy="24" r="21" pathLength="100" stroke-dashoffset="100"/></svg>
  <kbd></kbd><svg class="lesson-wheel" viewBox="0 0 24 24" role="img" hidden><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M4 9l6 2m4 0 6-2m-8 5v7"/></svg>
 </div><div class="lesson-distance"></div></div>
 <div class="lesson-copy">
  <div aria-live="polite" aria-atomic="true"><div class="lesson-words"></div><div class="lesson-en" lang="en"></div></div>
  <div class="lesson-next"></div><div class="lesson-tip"></div>
  <div class="lesson-steer" aria-hidden="true"><i></i><b></b></div><div class="lesson-status"></div>
 </div>`
 body.append(card)
 const find=s=>card.querySelector(s),key=find('kbd'),icon=find('.lesson-wheel'),ring=find('.lesson-progress')
 const distance=find('.lesson-distance'),words=find('.lesson-words'),en=find('.lesson-en'),next=find('.lesson-next'),tip=find('.lesson-tip'),steer=find('.lesson-steer'),status=find('.lesson-status'),grade=find('.lesson-grade')
 const write=(node,value)=>{if(node.textContent!==value)node.textContent=value}
 const flag=(node,name,value)=>{if(node.classList.contains(name)!==value)node.classList.toggle(name,value)}
 const attr=(node,name,value)=>{if(node.getAttribute(name)!==value)node.setAttribute(name,value)}
 const prop=(node,name,value)=>{if(node.style.getPropertyValue(name)!==value)node.style.setProperty(name,value)}
 return (q,o)=>{
  const active=!!q,hidden=!active||!!o.hidden
  flag(body,'lessoning',active)
  if(card.hidden!==hidden)card.hidden=hidden
  if(hidden)return
  const lang=o.lang,english=lang==='en',wheel=o.key==='wheel',now=!!q.now,far=Number.isFinite(q.cue),cue=far?max(0,q.cue):0
  attr(card,'lang',lang)
  if(key.hidden!==wheel)key.hidden=wheel
  if(icon.hasAttribute('hidden')===wheel)icon.toggleAttribute('hidden',!wheel)
  if(wheel)attr(icon,'aria-label',english?'Steering wheel':'方向盘')
  else write(key,o.key)
  flag(card,'is-now',now);flag(tip,'is-fast',!!q.fast)
  attr(ring,'stroke-dashoffset',((now?0:far?clamp(cue/3.5):1)*100).toFixed(1))
  write(distance,now?(english?'NOW':'现在'):far?`${cue.toFixed(1)} m`:'')
  write(words,q.words[lang]);write(en,english?'':q.words.en)
  write(next,q.next?.[lang]??'');write(tip,q.tip?.[lang]??'');write(status,o.status)
  prop(steer,'--want',`${(50*(1-clamp(q.want,-1,1))).toFixed(1)}%`)
  prop(steer,'--wheel',`${(50*(1-clamp(q.wheel,-1,1))).toFixed(1)}%`)
  flag(steer,'is-aligned',abs(q.want-q.wheel)<.1)
  const n=q.grade?.n??0,result=grades[n]
  write(grade,result?.[english?1:0]??'')
  attr(grade,'data-grade',String(n))
  if(result)prop(grade,'opacity',clamp((q.grade.left??1)/.2).toFixed(2))
 }
}

const groundMaterial=(color,opacity)=>new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,
 side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})

function groundMesh(parent,material,order){
 const mesh=new T.Mesh(new T.BufferGeometry(),material)
 mesh.frustumCulled=false;mesh.renderOrder=order;parent.add(mesh)
 return mesh
}

function fixedPositions(geometry,count){
 const points=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('position',points)
 return points
}

function ribbon(points,segments,bands){
 const indices=[]
 for(let b=0;b<bands;b++)for(let i=0;i<segments;i++){
  const j=2*(b*(segments+1)+i)
  indices.push(j,j+1,j+2,j+1,j+3,j+2)
 }
 points.setIndex(indices)
}

export function lessonView({scene,tex,car,outside,doors,height,shape,ghostCar}){
 const {wb,front,rear,half,trackF,trackR,radius}=shape
 const card=cardView(),body=ghostCar({scene,car,parts:[outside,doors]})
 const group=()=>{const g=new T.Group();g.visible=false;scene.add(g);return g}
 const lanes=group(),shadow=group(),preview=group(),cut={value:0}
 const bodyPose={x:0,z:0,a:0,over:false}
 const wheels=labels.map((_,i)=>({axle:i>>1,side:i%2?1:-1,along:i<2?wb:0,offset:(i%2?1:-1)*(i<2?trackF:trackR),x:0,z:0,a:0}))
 const lift=[.018,.026],width=[.28,.15]
 const planMesh=(color,opacity,order)=>{
  const material=groundMaterial(color,opacity)
  material.onBeforeCompile=shader=>{
   shader.uniforms.lessonCut=cut
   shader.vertexShader='attribute float lessonS; varying float lessonAlong;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlessonAlong=lessonS;')
   shader.fragmentShader='uniform float lessonCut; varying float lessonAlong;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(lessonAlong<lessonCut) discard;')
  }
  return groundMesh(lanes,material,order)
 }
 const fill=colors.map((c,i)=>planMesh(c,.55,1+i))
 const edges=colors.map((c,i)=>planMesh(new T.Color(c).lerp(new T.Color(0xffffff),.3),.95,3+i))
 const arrows=planMesh(0xffffff,.94,5)
 const liveMesh=colors.map((c,i)=>groundMesh(preview,groundMaterial(c,.85),1+i))
 const livePoints=liveMesh.map(mesh=>{
  ribbon(mesh.geometry,steps,2)
  return fixedPositions(mesh.geometry,4*(steps+1))
 })

 function wheelPose(w,x,z,a,k){
  w.x=x+w.offset*cos(a)-w.along*sin(a)
  w.z=z-w.offset*sin(a)-w.along*cos(a)
  w.a=a+(w.along&&abs(k)>1e-6?atan(wb*k/(1+w.offset*k)):0)
 }

 function rebuild(path){
  const samples=[]
  for(let i=0;i<path.length;i++){
   const b=path[i],a=path[i-1]
   if(a){
    const n=max(1,Math.ceil(hypot(b.x-a.x,b.z-a.z)/.24))
    const da=turn(a.a,b.a)
    for(let j=1;j<n;j++){
     const t=j/n
     samples.push({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),a:a.a+da*t,k:mix(a.k,b.k,t),s:mix(a.s,b.s,t)})
    }
   }
   samples.push(b)
  }
  const fills=[[],[]],borders=[[],[]],marks=[]
  const vertex=(out,x,z,y,s)=>out.push(x,height(z,x)+y,z,s)
  for(const w of wheels){
   const i=w.axle,y=lift[i],halfWidth=width[i]/2
   const roll=[]
   for(const p of samples){
    wheelPose(w,p.x,p.z,p.a,p.k)
    const x=w.x,z=w.z,dx=cos(w.a),dz=-sin(w.a)
    const pair=(out,left,right,h)=>{
     vertex(out,x+dx*left,z+dz*left,h,p.s)
     vertex(out,x+dx*right,z+dz*right,h,p.s)
    }
    pair(fills[i],-halfWidth,halfWidth,y)
    roll.push({x,z,s:p.s,dx,dz})
   }
   for(const side of [-1,1])for(const p of roll){
    const d=halfWidth*side
    vertex(borders[i],p.x+p.dx*(d-.009),p.z+p.dz*(d-.009),y+.001,p.s)
    vertex(borders[i],p.x+p.dx*(d+.009),p.z+p.dz*(d+.009),y+.001,p.s)
   }
   let distance=0,next=.31
   for(let j=1;j<roll.length;j++){
    const a=roll[j-1],b=roll[j],d=hypot(b.x-a.x,b.z-a.z)
    if(d<1e-6)continue
    const dx=(b.x-a.x)/d,dz=(b.z-a.z)/d
    for(;next<=distance+d;next+=.62){
     const t=(next-distance)/d,x=mix(a.x,b.x,t),z=mix(a.z,b.z,t),s=mix(a.s,b.s,t)
     const mark=(u,v)=>vertex(marks,x+dx*u-dz*v,z+dz*u+dx*v,y+.002,s+u*(b.s-a.s)/d)
     for(const side of [-1,1]){
      const v=side*width[i]*.32
      mark(.052,0);mark(-.042,v);mark(-.064,v)
      mark(.052,0);mark(-.064,v);mark(.027,0)
     }
    }
    distance+=d
   }
  }
  function apply(mesh,data,bands){
   const position=[],along=[]
   for(let i=0;i<data.length;i+=4){position.push(data[i],data[i+1],data[i+2]);along.push(data[i+3])}
   mesh.geometry.dispose();mesh.geometry=new T.BufferGeometry()
   mesh.geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
   mesh.geometry.setAttribute('lessonS',new T.Float32BufferAttribute(along,1))
   if(bands)ribbon(mesh.geometry,max(0,samples.length-1),bands)
  }
  for(let i=0;i<2;i++){apply(fill[i],fills[i],2);apply(edges[i],borders[i],4)}
  apply(arrows,marks,0)
 }

 const outlineMaterial=new T.LineBasicMaterial({color:0x5ad2ff,transparent:true,opacity:.9,depthWrite:false,toneMapped:false})
 function outline(parent){
  const line=new T.LineLoop(new T.BufferGeometry(),outlineMaterial)
  const points=fixedPositions(line.geometry,4*outlineSteps)
  line.frustumCulled=false;line.renderOrder=6;parent.add(line)
  return points
 }
 const shadowOutline=outline(shadow),liveOutline=outline(preview)
 function bodyOutline(points,x,z,a){
  const c=cos(a),s=sin(a)
  for(let i=0;i<4;i++)for(let j=0;j<outlineSteps;j++){
   const t=j/outlineSteps,u=i===0?mix(-half,half,t):i===1?half:i===2?mix(half,-half,t):-half
   const v=i===0?-front:i===1?mix(-front,front,t):i===2?front:mix(front,-front,t)
   const X=x+u*c+v*s,Z=z-u*s+v*c
   points.setXYZ(i*outlineSteps+j,X,height(Z,X)+.035,Z)
  }
  points.needsUpdate=true
 }

 const cylinder=(r,d)=>new T.CylinderGeometry(r,r,d,32).rotateZ(PI/2)
 const tire=cylinder(radius,.2),rim=cylinder(radius*.71,.208),hub=cylinder(radius*.2,.222)
 const spoke=new T.BoxGeometry(.012,radius*.48,.025).translate(0,radius*.42,0)
 const ring=new T.RingGeometry(radius*.92,radius*1.14,36).rotateX(-PI/2)
 const tyreMats=colors.map(color=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.42,roughness:.72}))
 const ringMats=colors.map(color=>groundMaterial(color,.8))
 const rimMat=new T.MeshStandardMaterial({color:0xfff4de,emissive:0xfff4de,emissiveIntensity:.23,roughness:.42})
 const ink=new T.MeshStandardMaterial({color:0x202935,roughness:.72})
 const leaders=new T.LineBasicMaterial({color:0xfff4de,transparent:true,opacity:.85,depthWrite:false,toneMapped:false})
 const up=new T.Vector3(0,1,0),normal=new T.Vector3(),eye=new T.Vector3()
 for(let i=0;i<wheels.length;i++){
  const w=wheels[i],pivot=new T.Group(),spin=new T.Group()
  shadow.add(pivot);pivot.add(spin)
  spin.add(new T.Mesh(tire,tyreMats[w.axle]),new T.Mesh(rim,rimMat),new T.Mesh(hub,ink))
  for(let j=0;j<5;j++)for(const side of [-1,1]){
   const bar=new T.Mesh(spoke,ink)
   bar.position.x=side*.106;bar.rotation.x=j*2*PI/5;spin.add(bar)
  }
  const glow=new T.Mesh(ring,ringMats[w.axle]);glow.renderOrder=6;shadow.add(glow)
  const map=tex(192,64,c=>{
   c.beginPath();c.roundRect(2,2,188,60,14);c.fillStyle='#161c25ed';c.fill()
   c.strokeStyle=w.axle?'#38a8ff':'#ff7d1a';c.lineWidth=4;c.stroke()
   c.font='bold 34px "Microsoft YaHei", sans-serif';c.fillStyle='#fff4de';c.textAlign='center';c.textBaseline='middle'
   c.fillText(labels[i],96,34,170)
  })
  const tag=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,toneMapped:false}))
  tag.layers.set(1);tag.frustumCulled=false;tag.renderOrder=11;shadow.add(tag)
  tag.onBeforeRender=(_renderer,_scene,camera)=>{
   eye.copy(tag.position).applyMatrix4(camera.matrixWorldInverse)
   const h=clamp(.092*(camera.isPerspectiveCamera?-eye.z:1)/camera.projectionMatrix.elements[5],.16,.85)
   tag.scale.set(3*h,h,1);tag.updateMatrixWorld()
  }
  const line=new T.Line(new T.BufferGeometry(),leaders)
  w.leader=fixedPositions(line.geometry,2)
  line.layers.set(1);line.frustumCulled=false;line.renderOrder=10;shadow.add(line)
  w.pivot=pivot;w.spin=spin;w.glow=glow;w.tag=tag
 }

 let plan=null,active=false,position=0,lastS=0,wait=0
 function update(q,o){
  card(q,o)
  if(!q||!q.path.length){
   active=lanes.visible=shadow.visible=false;body.hide()
   return
  }
  const path=q.path,start=path[0].s,end=min(q.length,path[path.length-1].s),s=clamp(q.s,start,end)
  if(!active){position=s;lastS=s;wait=0;active=true}
  if(path!==plan){
   position=clamp(s+(plan?max(0,position-lastS):0),s,end)
   if(position<end)wait=0
   plan=path;rebuild(path)
  }
  lanes.visible=path.length>1;cut.value=q.s;lastS=s
  position=max(position,s)
  let dt=max(0,o.dt),travel=0
  const runTime=(end-s)/1.7
  if(runTime>0){
   const toEnd=(end-position)/1.7
   if(dt>=toEnd+1-wait){
    dt=(dt-toEnd-1+wait)%(runTime+1)
    position=s;wait=0
   }
   travel=min(end-position,dt*1.7)
   position+=travel;wait+=max(0,dt-travel/1.7)
  }
  shadow.visible=position-s>=.5
  if(!shadow.visible){body.hide();return}
  let lo=0,hi=path.length-1
  while(hi-lo>1){const mid=(lo+hi)>>1;if(path[mid].s<=position)lo=mid;else hi=mid}
  const a=path[lo],b=path[hi],t=a.s===b.s?0:clamp((position-a.s)/(b.s-a.s))
  const x=mix(a.x,b.x,t),z=mix(a.z,b.z,t),yaw=a.a+turn(a.a,b.a)*t,k=mix(a.k,b.k,t)
  const c=cos(yaw),d=sin(yaw)
  bodyPose.x=x-rear*d;bodyPose.z=z-rear*c;bodyPose.a=yaw
  // Not around the driver's eyes, nor through the camera when reversing in the chase view.
  const [ex,ey,ez]=o.eye,near=ey<4&&hypot(bodyPose.x-ex,bodyPose.z-ez)<front+1.6
  if(!near&&(!o.cockpit||hypot(bodyPose.x-o.x,bodyPose.z-o.z)>2*front+.3))body.show(bodyPose,6.4,height)
  else body.hide()
  bodyOutline(shadowOutline,bodyPose.x,bodyPose.z,yaw)
  for(const w of wheels){
   wheelPose(w,x,z,yaw,k)
   const X=w.x,Z=w.z,y=height(Z,X),hubY=y+radius
   w.pivot.position.set(X,hubY,Z);w.pivot.rotation.y=w.a
   w.spin.rotation.x=(w.spin.rotation.x-q.dir*travel*hypot(1+w.offset*k,w.along*k)/radius)%(2*PI)
   w.glow.position.set(X,y+.034,Z)
   normal.set(height(Z,X-.2)-height(Z,X+.2),.4,height(Z-.2,X)-height(Z+.2,X)).normalize()
   w.glow.quaternion.setFromUnitVectors(up,normal)
   w.tag.position.set(X+w.side*.48*c,hubY+.52,Z-w.side*.48*d)
   w.leader.setXYZ(0,X+w.side*.116*cos(w.a),hubY,Z-w.side*.116*sin(w.a))
   w.leader.setXYZ(1,w.tag.position.x,w.tag.position.y,w.tag.position.z);w.leader.needsUpdate=true
  }
 }

 function live(p){
  preview.visible=!!p
  if(!p)return
  const length=min(20,5+2*abs(p.v)),k=abs(p.k)<.001?0:p.k,c=cos(p.a),s=sin(p.a)
  let x=p.x,z=p.z,a=p.a
  for(let i=0;i<=steps;i++){
   const d=p.dir*length*i/steps
   a=p.a+k*d
   // Integrate the rear axle around its turn centre, then place each wheel on its own arc.
   x=p.x+(k?(cos(a)-c)/k:-d*s);z=p.z+(k?(s-sin(a))/k:-d*c)
   for(let j=0;j<wheels.length;j++){
    const w=wheels[j]
    wheelPose(w,x,z,a,k)
    const base=2*(i+(w.side===1?steps+1:0)),dx=.025*cos(w.a),dz=-.025*sin(w.a),y=lift[w.axle]+.004
    const points=livePoints[w.axle]
    points.setXYZ(base,w.x-dx,height(w.z-dz,w.x-dx)+y,w.z-dz)
    points.setXYZ(base+1,w.x+dx,height(w.z+dz,w.x+dx)+y,w.z+dz)
   }
  }
  livePoints[0].needsUpdate=livePoints[1].needsUpdate=true
  bodyOutline(liveOutline,x-rear*sin(a),z-rear*cos(a),a)
 }
 return {update,live}
}
