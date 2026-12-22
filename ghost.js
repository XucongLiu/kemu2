import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
// The ghost: a recording of the fastest run on each stage, and a see-through car that drives it.
const RATE=10 // poses per second
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))

export function recorder(){
 const rows=[]
 return {
  // Fills any gap (a time penalty) with the pose the car had, so row n is always at n/RATE seconds.
  add(t,s){for(const n=Math.floor(t*RATE)+1;rows.length<n*3;)rows.push(s.x,s.z,s.a)},
  pack(time){
   const u=new Uint8Array(new Float32Array(rows).buffer);let s=''
   for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192))
   return {time,data:btoa(s)}
  }
 }
}

export function replay(saved,w){
 try{
  const rows=new Float32Array(Uint8Array.from(atob(saved.data),c=>c.charCodeAt(0)).buffer),n=rows.length/3|0
  if(n<2)return null
  // How far along the stage the ghost was at each row, to tell the gap at the same spot on the road.
  const far=new Float32Array(n),L=w.length
  let hint=-1,s=0,d=0,best=0
  for(let i=0;i<n;i++){
   const loc=w.locate(rows[i*3],rows[i*3+1],hint);hint=loc.i
   let ds=i?loc.s-s:loc.s;if(ds>L/2)ds-=L;if(ds<-L/2)ds+=L
   s=loc.s;d+=ds;far[i]=best=Math.max(best,d)
  }
  return {time:saved.time,
   pose(t){
    const k=Math.min(t*RATE,n-1),i=Math.min(k|0,n-2),f=k-i,a=i*3,b=a+3,jump=Math.hypot(rows[b]-rows[a],rows[b+1]-rows[a+1])>9
    if(jump)return {x:rows[a],z:rows[a+1],a:rows[a+2],over:false}
    return {x:rows[a]+(rows[b]-rows[a])*f,z:rows[a+1]+(rows[b+1]-rows[a+1])*f,a:rows[a+2]+angle(rows[b+2]-rows[a+2])*f,over:t>saved.time+1.5}
   },
   // Seconds behind the ghost (negative when ahead) after dist metres.
   gap(dist,t){
    if(dist>far[n-1])return null
    let lo=0,hi=n-1
    while(lo<hi){const m=lo+hi>>1;if(far[m]<dist)lo=m+1;else hi=m}
    const span=lo?far[lo]-far[lo-1]:0
    return t-(lo-(span>1e-3?(far[lo]-dist)/span:0))/RATE
   }}
 }catch{return null}
}

export function ghostCar({scene,car,parts}){
 let group
 const uniforms={color:{value:new T.Color('#8fe3ff')},fade:{value:0}}
 function build(){
  car.updateMatrixWorld(true)
  const home=car.matrixWorld.clone().invert(),list=[]
  for(const part of parts)part.traverse(m=>{
   if(!m.isMesh||m.isInstancedMesh||!m.geometry.attributes.normal)return
   const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
   for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k)
   g.morphAttributes={};list.push(g.applyMatrix4(home.clone().multiply(m.matrixWorld)))
  })
  const body=mergeGeometries(list);list.forEach(g=>g.dispose())
  group=new T.Group()
  // The first pass only fills the depth buffer, so the second shows the near side and nothing inside.
  const mask=new T.Mesh(body,new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide,transparent:true}))
  const shell=new T.Mesh(body,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
   fragmentShader:`varying vec3 n,v;uniform vec3 color;uniform float fade;
   void main(){
    float rim=1.-abs(dot(normalize(n),normalize(v)));
    gl_FragColor=vec4(color*(.75+.7*rim),fade*(.4+.6*rim));
    #include <colorspace_fragment>
   }`}))
  mask.renderOrder=8;shell.renderOrder=9;mask.frustumCulled=shell.frustumCulled=false
  group.add(mask,shell);group.rotation.order='YXZ';scene.add(group)
 }
 return {
  get visible(){return !!group?.visible},
  hide(){if(group)group.visible=false},
  // Fades out right next to the player's car, where it would only be in the way.
  show(p,near,height){
   const fade=Math.min(1,Math.max(0,(near-2.5)/6))
   if(p.over||fade<=0){this.hide();return}
   if(!group)build()
   const sx=Math.sin(p.a)*1.3,cz=Math.cos(p.a)*1.3,y=height(p.z,p.x)
   group.visible=true;uniforms.fade.value=fade
   group.position.set(p.x,y,p.z);group.rotation.set(Math.atan2(height(p.z-cz,p.x-sx)-height(p.z+cz,p.x+sx),2.6),p.a,0)
  }
 }
}
