import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {touch} from './device.js'
const {cos,sin,PI,round}=Math
export function valley({scene,renderer,mesh,group,box,tex,random,signboard}){
 const dir=new T.Vector3(1,.28,-.123).normalize()
 scene.background=new T.Color(0xffe6be)
 scene.fog=new T.FogExp2(0xffce98,.0125)
 scene.environment=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(renderer),.035).texture
 const sun=new T.DirectionalLight(0xffcd88,2.65)
 sun.position.copy(dir).multiplyScalar(88);sun.position.z-=9;sun.target.position.z=-9
 const ambient=new T.HemisphereLight(0xa7befc,0xab8890,.78),mountains=[]
 scene.add(sun,sun.target,ambient)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=touch?T.PCFShadowMap:T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 sun.castShadow=true;sun.shadow.mapSize.setScalar(touch?1024:2048)
 Object.assign(sun.shadow.camera,{left:-49,right:49,top:40,bottom:-40,near:1,far:170})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.026;sun.shadow.bias=-.00022
 const sky=new T.Mesh(new T.SphereGeometry(195,48,32),new T.ShaderMaterial({
  uniforms:{sun:{value:dir},night:{value:0},cloud:{value:0},ridge:{value:0},haze:{value:new T.Color(0xf3dcb8)}},side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 v; uniform vec3 sun,haze;uniform float night,cloud,ridge;
  void main(){
   vec3 d=normalize(v);float h=max(0.,d.y),a=length(d-sun);
   vec3 c=mix(vec3(1.,.56,.26),vec3(.21,.49,.69),smoothstep(.02,.42,h));
   c=mix(c,vec3(.062,.24,.52),smoothstep(.31,.94,h));
   c+=vec3(.39,.149,.038)*exp(-a*3.1)+vec3(.63,.39,.135)*exp(-a*9.);
   c=mix(c,vec3(1.,.99,.81),1.-smoothstep(.039,.042,a));
   c=mix(c,mix(vec3(.64,.74,.81),vec3(.132,.20,.31),smoothstep(.0,.68,h)),cloud);
   vec3 dusk=mix(vec3(.062,.092,.183),vec3(.004,.012,.038),smoothstep(.0,.59,h));
   float star=fract(sin(dot(floor(d*370.),vec3(57.2,17.4,231.7)))*17372.);
   dusk+=step(.9985,star)*smoothstep(.12,.52,h)*.43*(1.-cloud);
   dusk+=vec3(.79,.88,1.)*((1.-smoothstep(.026,.029,a))+.23*exp(-a*14.))*(1.-.85*cloud);
   c=mix(c,dusk,night);
   // Rally stage: the horizon fades into the fog and two hazy ridgelines ring the valley.
   if(ridge>0.){
    float az=atan(d.z,d.x);
    float far=.05+.028*sin(az*3.+1.3)+.018*sin(az*7.+.4)+.009*sin(az*17.+2.)+.004*sin(az*41.);
    float near=.022+.02*sin(az*5.+2.4)+.012*sin(az*11.+.9)+.006*sin(az*23.+1.7);
    c=mix(haze,c,smoothstep(-.02,.2,d.y));
    vec3 hill=mix(haze,vec3(.30,.36,.46)*(1.-.7*night),.32);
    c=mix(c,hill,(1.-smoothstep(far-.002,far+.002,d.y))*ridge);
    c=mix(c,mix(haze,vec3(.20,.25,.30)*(1.-.7*night),.45),(1.-smoothstep(near-.002,near+.002,d.y))*ridge);
   }
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 }))
 scene.add(sky)
 // Different ridgelines at each distance avoid a repeating wall of cones.
 for(let layer=0;layer<3;layer++){
  let points=[],colors=[],n=165,base=119-layer*21
  let col=new T.Color([0xc37d86,0x946583,0x484976][layer])
  function point(a,h,r){return [cos(a)*r,h,sin(a)*r-8]}
  const ridge=[]
  for(let i=0;i<n;i++){
   let a=i*PI*2/n,r=base+random()*8
   let h=(31-10*layer)*(1+.29*sin(9*a+layer)+.21*cos(14*a)+.14*sin(23*a)+.2*random())
   h*=1-.65*Math.exp(-((a-6.02)**2)/.12)
   ridge.push([point(a,h,r),point(a+.033,h*.53,r-8),point(a,-7,r-16)])
  }
  for(let i=0;i<n;i++)for(let j=0;j<2;j++){
   let p=ridge[i],q=ridge[(i+1)%n]
   for(let tri of [[p[j],q[j],p[j+1]],[p[j+1],q[j],q[j+1]]]){
    let c=col.clone().multiplyScalar(.69+random()*.42+j*.12)
    points.push(...tri.flat());for(let k=0;k<3;k++)colors.push(c.r,c.g,c.b)
   }
  }
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  mountains.push(mesh(scene,geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
 }
 let set=group()
 const pine=[0x17484a,0x245652,0x224148,0x316059],autumn=[0xb83c26,0xd55724,0xfa9b25,0xe27523,0xcb4935,0xe99624,0xb5a039]
 const pick=a=>a[Math.floor(random()*a.length)]
 const log=(x,y,z,X,Y,Z,r,c,p=set)=>{
  const d=new T.Vector3(X-x,Y-y,Z-z)
  let m=mesh(p,new T.CylinderGeometry(r*.8,r,d.length(),6),c,(x+X)/2,(y+Y)/2,(z+Z)/2)
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())
 }
 function rock(x,y,z,w,h,d,c){
  let m=mesh(set,new T.IcosahedronGeometry(1,0),c,x,y,z)
  m.scale.set(w,h,d);m.rotation.set(random()*.4,random()*6,random()*.3);return m
 }
 function tree(x,z,h,conifer){
  const wood=0x50342e
  log(x,0,z,x,h*.75,z,h*.026,wood)
  if(conifer){
   let c=pick(pine)
   for(let i=0;i<3;i++){
    let m=mesh(set,new T.ConeGeometry(h*(.24-i*.045),h*.51,8),c,x,h*(.42+.18*i),z)
    m.rotation.y=random()
   }
  }else{
   const c=pick(autumn)
   for(let i=0;i<5;i++){
    let a=i*2.39,b=i===4?0:h*(.12+random()*.12),X=x+b*cos(a),Z=z+b*sin(a),Y=h*(i===4?.87:.5+random()*.25)
    log(x,h*.27,z,X,Y,Z,h*.014,wood)
    rock(X,Y,Z,h*.32,h*(.24+random()*.11),h*.29,new T.Color(c).multiplyScalar(.72+random()*.55)).userData.foliage=i+1
   }
  }
 }
 for(let i=0;i<176;i++){
  const a=i/176*PI*2,d=48+random()*13
  tree(d*sin(a),-14+d*cos(a),3+random()*6,true)
 }
 const charcoal=0x293848,wall=0xf5dfb6,red=0xa23824,oak=0x86412a
 // Perimeter planting, painted kerbs and training-yard fencing.
 for(let side of [-1,1])for(let across of [0,1]){
  const pos=(u,v)=>across?[u,v*side-12]:[v*side,u-12]
  function bar(u,v,y,l,w,h,c){let [x,z]=pos(u,v);return box(set,c,x,y,z,across?l:w,h,across?w:l)}
  bar(0,36,.025,67,10,.12,0x9e9d55)
  for(let i=-16;i<=16;i++){
   bar(2*i,30.85,.103,2,.34,.21,i%2?0xfff0cc:0x404552)
   bar(2*i,31.5,.57,.065,.065,1.15,charcoal)
   const [x,z]=pos(i*2,32+random())
   if(random()<.66)rock(x,.35,z,1.46,.57+random()*.5,1.28,pick([0x758134,0x797731,0xb65f21,0x46654a]))
   if(!(side===1&&!across&&i>-3&&i<12)&&i%2===0)tree(...pos(i*2,34+random()*2),4+random()*4,random()<.18)
  }
  for(let h of [.46,1.04])bar(0,31.5,h,66,.055,.062,charcoal)
 }
 // Entry pavilion, overhanging slate roofs, glazing and red columns.
 function pavilion(x,z,yaw,w,title){
  let p=group(set);p.position.set(x,0,z);p.rotation.y=yaw
  const b=(c,x,y,z,l,h,d)=>box(p,c,x,y,z,l,h,d)
  b(wall,0,2.03,-2,w,4,4);b(0x513a39,0,.33,.06,w,.6,.23)
  for(let s of [-1,1]){
   b(charcoal,0,4.52,-2+s*1.52,w+2,.2,3.54).rotation.x=.31*s
   b(oak,0,4.06,-2+s*2.98,w+2,.18,.27)
   b(charcoal,0,5.08,-2,w+2.6,.19,.3)
  }
  for(let k=-w/2;k<w/2;k+=2){
   b(0x294352,k+1,1.82,.03,1.73,2.27,.1)
   b(oak,k+1,2.36,.1,1.76,.068,.13)
   b(red,k,2,.74,.18,4,.2);b(charcoal,k,.31,.74,.33,.61,.33)
   b(wall,k+1,1.87,.11,.05,2.15,.04)
   if(k%4===0){
    b(charcoal,k+1,3.61,.91,.035,.92,.035)
    let lantern=mesh(p,new T.SphereGeometry(.27,12,8),0xeb4127,k+1,3.15,.91);lantern.scale.y=1.27
    b(0xfda345,k+1,2.71,.91,.053,.27,.055)
   }
  }

  b(oak,0,3.82,.7,w+.8,.21,.21)
  signboard(p,0,3.79,1.09,6.6,1.14,title,'#163c43')
 }
 pavilion(34,5,-PI/2,16,'i K u n  驾 校')
 pavilion(-34,-8,PI/2,20,'科目二 · 候考区')
 pavilion(0,-47,0,20,'山 麓 训 练 场')
 // A distant pagoda anchors the valley skyline.
 for(let i=0;i<6;i++){
  const w=5.1-i*.55
  box(set,red,53,2.7+i*1.83,6,w,2.9,w)
  mesh(set,new T.ConeGeometry(w*1.19,2.65,4),charcoal,53,4.05+i*1.83,6).rotation.y=PI/4
 }
 log(53,13,6,53,15.2,6,.131,oak)
 for(let s of [-1,1])for(let j=-2;j<=2;j++){
  const x=s*28,z=14*j-7
  log(x,0,z,x,6.6,z,.087,charcoal)
  log(x,6.56,z,x-s*1.28,7,z,.066,charcoal)
  box(set,charcoal,x-s*1.55,7,z,.95,.095,.34)
  box(set,0xffedb5,x-s*1.55,6.94,z,.74,.04,.32)
  if(j<2)for(let k=0;k<10;k++){
   let t=k/10
   log(x,5.69-.6*sin(PI*t),z+14*t,x,5.69-.6*sin(PI*(t+.1)),z+14*(t+.1),.012,charcoal)
  }
  box(set,red,x,4.28,z+.4,.04,2.32,.82)
  for(let k=0;k<5;k++)box(set,wall,x,3.42+k*.15,z+.35,.05,.058,.61)
 }
 // A scattering of grasses and windblown leaves along the verge.
 for(let i=0;i<960;i++){
  const side=i%2?1:-1,z=random()*61-42,x=(31+random()*1.25)*side
  const blade=mesh(set,new T.ConeGeometry(.066,.2+random()*.43,3),pick([0xcf982f,0xc68435,0x7d792d,0x996c24]),x,.206,z)
  blade.rotation.z=random()-.5
  const leaf=box(set,pick(autumn),x-side*(random()**3*6+.68),.009,z,.053+random()*.09,.003,.067)
  leaf.rotation.y=random()*6;leaf.userData.foliage=6
 }
 // Visual cues deliberately beyond the scored driving envelope.
 for(let x of [-27,27])for(let z of [-8,-3.35,1.5]){
  box(set,0x353544,x,.049,z,.47,.09,.47)
  mesh(set,new T.CylinderGeometry(.055,.185,.58,10),0xfb5820,x,.36,z)
  mesh(set,new T.CylinderGeometry(.097,.12,.099,10),0xfff7da,x,.427,z)
 }
 for(let x of [-16,22])for(let z of [-19,7]){
  for(let s of [-1,1])box(set,charcoal,x+s*1.32,1.19,z,.069,2.38,.069)
  signboard(set,x,2.18,z,3.55,.7,'慢行  ·  注意观察')
 }
 // The garden is inside the loop, clear of the bays and approach lanes.
 const rim=set
 set=group()
 function garden(x,z,w,d,count){
  const island=(y,c,margin)=>{
   const shape=new T.Shape(),u=w/2-margin,v=d/2-margin,r=1.7-margin
   shape.moveTo(-u+r,-v);shape.lineTo(u-r,-v);shape.quadraticCurveTo(u,-v,u,-v+r)
   shape.lineTo(u,v-r);shape.quadraticCurveTo(u,v,u-r,v)
   shape.lineTo(-u+r,v);shape.quadraticCurveTo(-u,v,-u,v-r)
   shape.lineTo(-u,-v+r);shape.quadraticCurveTo(-u,-v,-u+r,-v)
   mesh(set,new T.ExtrudeGeometry(shape,{depth:y,bevelEnabled:false,curveSegments:5}),c,x,0,z).rotation.x=-PI/2
  }
  island(.135,0xd4cab9,0);island(.16,0x9e9d55,.24)
  for(let i=0;i<count;i++){
   const X=x+(i+.5)*(w-2)/count-w/2+1,Z=z+(random()-.5)*(d-3)
   tree(X,Z,3.8+random()*2.2,i%5===1)
  }
  for(const s of [-1,1])for(let i=0;i<w-3;i+=1.34)
   rock(x-w/2+1.6+i,.34,z+s*(d/2-1),.98,.42+random()*.46,.75,pick([0x758134,0x797731,0x46654a]))
 }
 garden(-16,-5.7,23,19.5,8)
 garden(10,5.1,26,6.1,6)
 const gardens=set
 set=rim
 // Batch scenery into one vertex-colored mesh. All mirrors reuse the static shadow map.
 set.updateMatrixWorld(true);gardens.updateMatrixWorld(true)
 const parts=[],decals=[],plants=[];let offset=0
 const batch=m=>{
  if(!m.isMesh)return
  if(m.material.map){decals.push(m);return}
  const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry
  g.applyMatrix4(m.matrixWorld);g.deleteAttribute('uv')
  const count=g.attributes.position.count,colors=new Float32Array(count*3)
  for(let i=0;i<count;i++)m.material.color.toArray(colors,3*i)
  const id=m.material.color.getHex()
  const plant=m.userData.foliage||([0x9e9d55,0x758134,0x797731,0xb65f21,0x46654a,...pine,0xcf982f,0xc68435,0x7d792d,0x996c24].includes(id)?7:0)
  if(plant)plants.push([offset,offset+count,plant])
  offset+=count
  g.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(g)
 }
 rim.traverse(batch)
 const boundary=parts.length,limit=offset
 gardens.traverse(batch)
 for(const m of decals)scene.attach(m)
 let landscape=mesh(scene,mergeGeometries(parts.slice(0,boundary)),new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.92,envMapIntensity:.35}))
 landscape.castShadow=landscape.receiveShadow=true;scene.remove(set,gardens)
 const island=mesh(scene,mergeGeometries(parts.slice(boundary)),landscape.material)
 island.visible=false;island.castShadow=island.receiveShadow=true
 const asphalt=tex(1024,1024,c=>{
  const data=c.createImageData(1024,1024)
  for(let i=0;i<1024**2;i++){
   let b=70+random()*27
   data.data.set([b,b+1,b+8,255],i*4)
  }
  c.putImageData(data,0,0)
  for(let i=0;i<7000;i++){
   c.fillStyle=i%2?'#00000009':'#ffdfce0c';c.fillRect(random()*1024,random()*1024,random()*11,random()*3)
  }
  for(let i=0;i<13;i++){
   c.strokeStyle='#2022380c';c.lineWidth=7+random()*7;c.beginPath();c.arc(random()*1024,random()*1024,280+random()*200,0,6.28);c.stroke()
  }
  c.fillStyle='#25222940';c.fillRect(0,0,2,1024);c.fillRect(0,0,1024,2)
  c.fillStyle='#eedac71e';c.fillRect(2,0,1,1024);c.fillRect(0,2,1024,1)
 })
 asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;asphalt.repeat.set(10,12)
 const road=new T.MeshStandardMaterial({map:asphalt,roughness:.96})
 const lot=box(scene,road,0,-.061,-12,64,.12,76),grass=box(scene,0x959457,0,-.26,-12,300,.25,300)
 lot.receiveShadow=grass.receiveShadow=true
 // Capture the yard once for local glass and enamel reflections, without the car.
 const probe=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType})
 const capture=new T.CubeCamera(.4,230,probe)
 capture.position.set(6,1.3,-4);capture.update(renderer,scene)
 const {color}=landscape.geometry.attributes,base=color.array.slice()
 const interior=island.geometry.attributes.color,gardenBase=interior.array.slice()
 // Lit windows and lamp faces stay batched with the surrounding scenery.
 const facade=landscape.material
 facade.onBeforeCompile=shader=>{
  shader.uniforms.afterDark={value:facade.userData.dark||0}
  facade.userData.uniform=shader.uniforms.afterDark
  shader.fragmentShader='uniform float afterDark;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   if(afterDark>.0){
    if(distance(vColor.rgb,vec3(.022, .056, .084))<.006){
      totalEmissiveRadiance+=vec3(.96,.43,.115)*.58;
    }
    if(distance(vColor.rgb,vec3(1.,.847,.462))<.02)totalEmissiveRadiance+=vec3(1.,.86,.51);
    if(distance(vColor.rgb,vec3(.831,.053,.020))<.012)totalEmissiveRadiance+=vec3(.84,.087,.013);
   }
  `)
 }
 facade.needsUpdate=true
 const perimeter=group()
 for(const m of [landscape,...decals])perimeter.add(m)
 function yard(full){
  island.visible=full
  const k=full?1.14:1
  perimeter.scale.set(full?1.86:1,1,k);perimeter.position.z=(k-1)*12
  lot.scale.set(perimeter.scale.x,1,k);asphalt.repeat.set(10*perimeter.scale.x,12*k)
 }
 function weather(season,night){
  const rain=season===1,snow=season===3
  facade.userData.dark=+night
  if(facade.userData.uniform)facade.userData.uniform.value=+night
  sky.material.uniforms.cloud.value=rain?1:snow?.76:0
  sky.material.uniforms.night.value=+night
  sun.color.set(night?0x92adff:rain||snow?0xd9eaff:0xffd69a)
  sun.intensity=night?.165:rain?.56:snow?1.2:2.55
  ambient.intensity=night?.25:rain||snow?1.24:.83

  road.roughness=rain?.215:.96;road.color.set(rain?0xb5c3d2:0xffffff)
  grass.material.color.set(snow?0xf0f6ff:season===2?0xa78a47:0x709458)
  for(const m of mountains)m.material.color.set(night?0x34446a:snow?0xd9efff:0xffffff)
  scene.fog.color.set(night?0x243450:rain?0xabbccc:snow?0xd8e6f4:0xffd7a9)
  scene.fog.density=night?.021:rain?.022:snow?.018:.0125
  const green=[0x65893b,0x8eab46,0x558444,0x779c42,0xa4ba51,0x6a8639]
  color.array.set(base);interior.array.set(gardenBase)
  for(const [a,b,id] of plants){
   if(season===2||id===7&&!snow)continue
   const c=new T.Color(snow?(id%2?0xdfeaff:0xc2d6e8):green[id-1])
   const off=a>=limit?limit:0,attr=off?interior:color
   for(let j=a;j<b;j++)attr.setXYZ(j-off,c.r,c.g,c.b)
  }
  color.needsUpdate=interior.needsUpdate=true
  renderer.shadowMap.needsUpdate=true
 }
 // Rally mode hides the training yard and lets light, fog and shadows follow the car.
 const moon=new T.Color(0x92adff)
 function stage(on){
  perimeter.visible=lot.visible=grass.visible=!on
  if(on)island.visible=false
  for(const m of mountains)m.visible=!on
  sky.material.uniforms.ridge.value=+on
  if(!on){sun.position.copy(dir).multiplyScalar(88);sun.position.z-=9;sun.target.position.set(0,0,-9);sun.target.updateMatrixWorld()}
  renderer.shadowMap.needsUpdate=true
 }
 function rallyWeather(atm,night,x,y,z){
  const u=sky.material.uniforms
  u.cloud.value=atm.cloud;u.night.value=+night
  scene.fog.color.copy(night?moon.clone().multiplyScalar(.27):atm.fog);scene.fog.density=night?Math.max(.009,atm.density):atm.density
  u.haze.value.copy(scene.fog.color)
  sun.color.copy(night?moon:atm.sun);sun.intensity=night?.165:atm.sunI;ambient.intensity=night?.25:atm.amb
  facade.userData.dark=+night
  sun.position.copy(dir).multiplyScalar(88).add(new T.Vector3(x,y,z));sun.target.position.set(x,y,z);sun.target.updateMatrixWorld()
  renderer.shadowMap.needsUpdate=true
 }
 return {road,reflection:probe.texture,dir,yard,weather,stage,rallyWeather,sky}
}



