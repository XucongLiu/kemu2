import * as T from 'three'
import {layouts,route} from './layout.js'
const {cos,sin,abs,min,max,hypot,PI}=Math
// Use the very same centrelines for ploughing snow and scattering leaves.
function clearways(full,item,curve){
 const paths=[]
 const add=(width,...pts)=>paths.push({width,pts})
 for(const i of full?route:[item]){
  const local=(w,...ps)=>add(w,...ps.map(p=>full?layouts[i].world(...p):p))
  switch(i){
   case 0:local(10,[-16,-4.4],[16,-4.4]);local(5,[0,-3],[0,6]);break
   case 1:local(7,[-13,-1.4],[15,-1.4]);local(4.5,[-4,1.3],[4,1.3]);break
   case 2:local(7,[0,11],...curve, [curve.at(-1)[0],curve.at(-1)[1]-10]);break
   case 3:local(7,[0,13],[0,0],[16,0]);break
   case 4:local(7,[0,11],[0,full?-47:-34]);break
  }
 }
 if(full){
  add(10,[-37.95,4],[-37.95,10],[-34,15],[-21,15],[19,15])
  add(10,[9,-16],[9,-35],[0,-35])
  add(9,[9,-19],[7,-24],[3,-26],[-47,-26])
 }
 return paths
}
export function surfaces({scene,tex,height,random}){
 let season=0,paths=[]
 const snow=new T.Mesh(new T.PlaneGeometry(112,72),new T.MeshStandardMaterial({roughness:.93,alphaTest:.5}))
 snow.rotation.x=-PI/2;snow.position.set(0,.007,-12);snow.receiveShadow=true;scene.add(snow)
 function plough(){
  snow.material.map?.dispose()
  snow.material.map=tex(1536,1024,c=>{
   c.scale(1536/112,1024/72);c.translate(56,12+36)
   c.fillStyle='#d5e5f1';c.fillRect(-56,-48,112,72)
   for(let i=0;i<14000;i++){
    c.fillStyle=i%3?'#ffffff46':'#7998b72b'
    c.fillRect(random()*112-56,random()*72-48,.07+random()*.23,.09)
   }
   c.globalCompositeOperation='destination-out'
   c.lineCap=c.lineJoin='round'
   for(let {pts,width} of paths){
    c.lineWidth=width;c.beginPath();for(let [x,z] of pts)c.lineTo(x,z)
    c.stroke()
   }
  })
  snow.material.needsUpdate=true
 }
 const dummy=new T.Object3D()
 const leafShape=new T.Shape()
 leafShape.moveTo(-.11,0);leafShape.lineTo(-.035,.051);leafShape.lineTo(.029,.044);leafShape.lineTo(.104,0);leafShape.lineTo(-.012,-.056);leafShape.closePath()
 const leaves=new T.InstancedMesh(new T.ShapeGeometry(leafShape),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.84}),2800)
 leaves.frustumCulled=false;leaves.receiveShadow=true;scene.add(leaves)
 let pile=[],animating=false
 function scatter(){
  pile=[]
  for(let {pts,width} of paths)for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[X,Z]=pts[i],d=hypot(X-x,Z-z)
   const n=d*7.7
   for(let j=0;j<Math.floor(n+random())&&pile.length<2800;j++){
    const u=(j+random())/Math.ceil(n),v=(j%3===0?(j%2?1:-1)*(.5+random()*.51):(random()-.5)*width)/d
    const l={x:x+(X-x)*u+(Z-z)*v,z:z+(Z-z)*u-(X-x)*v,a:random()*6.28,size:.44+random()*.6,life:0}
    const k=pile.length
    leaves.setColorAt(k,new T.Color([0xeaa236,0xc43812,0xffcb43,0xbc4b17,0xf58d16][k%5]))
    pile.push(l);put(l,k)
   }
  }
  leaves.count=pile.length;leaves.instanceMatrix.needsUpdate=leaves.instanceColor.needsUpdate=true
 }
 function put(l,k){
  dummy.position.set(l.x,.024+height(l.z,l.x)+sin(l.life*PI)*.37,l.z)
  dummy.rotation.set(-PI/2+l.life*4,l.a,l.life*9,'YXZ')
  dummy.scale.setScalar(l.size);dummy.updateMatrix();leaves.setMatrixAt(k,dummy.matrix)
 }
 const count=1400
 function precipitation(rain){
  const g=new T.BufferGeometry(),a=new T.BufferAttribute(new Float32Array(count*(rain?6:3)),3)
  g.setAttribute('position',a)
  const obj=rain?new T.LineSegments(g,new T.LineBasicMaterial({color:0xc2e6ff,transparent:true,opacity:.39,depthWrite:false})):
   new T.Points(g,new T.PointsMaterial({color:0xffffff,size:.055,transparent:true,opacity:.87,depthWrite:false}))
  obj.frustumCulled=false;scene.add(obj)
  return obj
 }
 const rain=precipitation(true),flakes=precipitation(false)
 const cloud=Array.from({length:count},()=>[random()*31,random()*12,random()*31])
 let clock=0
 // eye: where the camera is, when it is away from the car (roadside camera); rain and snow fall
 // around it, starting at the ground there, so hillside roads get weather too.
 function fall(dt,s,eye){
  const wet=season===1
  const p=(wet?rain:flakes).geometry.attributes.position
  clock+=dt
  const base=rally?height(eye?eye.z:s.z,eye?eye.x:s.x)-2:0
  for(let i=0;i<count;i++){
   let [x,y,z]=cloud[i]
   const aheadX=eye?eye.x:s.x-3*sin(s.a),aheadZ=eye?eye.z:s.z-3*cos(s.a)
   x+=clock*(wet?1.7:.34)+(wet?0:.19*sin(i+clock*2))
   x-=31*Math.round((x-aheadX)/31);z-=31*Math.round((z-aheadZ)/31)
   y-=clock*(wet?10.6:1.04);y-=12*Math.floor((y-base)/12)
   if((x-s.x)**2+(z-s.z)**2<5.4&&y<s.chassis.lift+1.6||y<height(z,x))y+=12
   if(wet){p.setXYZ(i*2,x,y,z);p.setXYZ(i*2+1,x-.044,y+.28,z)}
   else p.setXYZ(i,x,y,z)
  }
  p.needsUpdate=true
 }
 // A fixed-size ring keeps stops and tight arcs on the road across camera changes.
 const limit=1600,marks=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x10121a,transparent:true,opacity:.56,depthWrite:false}),limit)
 marks.count=0;marks.frustumCulled=false;scene.add(marks)
 let cursor=0,last=[]
 function clear(){cursor=marks.count=0;last=[]}
 function rubber(wheels,burn){
  if(!burn){last=[];return}
  for(let i=0;i<4;i++){
   let [x,z]=wheels[i]
   if(last[i]){
    const [X,Z]=last[i],len=hypot(x-X,z-Z)
    if(len<.064)continue
    if(len<1.6){
     const y=height(z,x),Y=height(Z,X)
     dummy.position.set((x+X)/2,.016+(y+Y)/2,(z+Z)/2)
     dummy.rotation.set(-PI/2-Math.atan2(y-Y,len),Math.atan2(x-X,z-Z),0,'YXZ')
     dummy.scale.set(.166,hypot(len,y-Y)+.024,1);dummy.updateMatrix()
     marks.setMatrixAt(cursor,dummy.matrix);cursor=(cursor+1)%limit
     marks.count=min(limit,marks.count+1);marks.instanceMatrix.needsUpdate=true
    }
   }
   last[i]=[x,z]
  }
 }
 function update(dt,s,skid,eye){
  if(season===1||season===3)fall(dt,s,eye)
  const c=cos(s.a),r=sin(s.a)
  const wheels=s.chassis.springs.map(({x,z})=>[s.x+c*x+r*z,s.z+c*z-r*x])
  rubber(wheels,skid>.08)
  animating=false
  if(season!==2)return
  let dirty=false
  pile.forEach((l,k)=>{
   if(!l.life){
    if(abs(s.v)<.055||abs(l.x-s.x)>2||abs(l.z-s.z)>2)return
    const index=wheels.findIndex(([x,z])=>(l.x-x)**2+(l.z-z)**2<.105)
    if(index<0)return
    l.life=1
    let out=(index<2?-1:1)*(.68+random()*1.7),v=s.v*.29
    l.dx=out*c-r*v;l.dz=-out*r-c*v
   }
   l.life=max(0,l.life-dt*1.6);l.x+=l.dx*dt;l.z+=l.dz*dt;l.a+=dt*8
   put(l,k);dirty=true
  })
  if(dirty)animating=leaves.instanceMatrix.needsUpdate=true
 }
 let rally=false
 function setSeason(n){
  season=n
  rain.visible=n===1;flakes.visible=n===3;snow.visible=n===3&&!rally;leaves.visible=n===2&&!rally
  if(rally)return
  if(n===2)scatter()
  if(n===3)plough()
 }
 // On the rally stage only rain and snowfall follow the car; the yard's snow cover and leaf piles stay hidden.
 function stage(on){rally=on;if(on){pile=[];leaves.count=0}}
 function reset(full,item,curve){paths=rally?[]:clearways(full,item,curve);clear();setSeason(season)}
 return {setSeason,reset,update,clear,stage,moving:()=>animating,marks,leaves,rain,flakes,snow}
}

