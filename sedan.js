import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const {cos,sin,PI,abs,round,min,max}=Math
export const DOOR={x:.99,y:.9424,w:.25,h:.155,r:.012,z:-.46}
export function sedan({scene,mesh,group,box,tex,reflection,glass,dir}){
 const car=group(),body=group(car),outside=group(body),cockpit=group(body),running=group(car),doors=group(body),heads=[],tires=[]
 const black=0x141820,ink=0x101419,chrome=new T.MeshStandardMaterial({color:0xc2c9d0,metalness:.8,roughness:.27}),trim=0x21242e
 glass.envMap=reflection;glass.envMapIntensity=1.28;glass.metalness=.65;glass.roughness=.14
 const enamel=new T.MeshPhysicalMaterial({color:0xd8d6d4,metalness:.24,roughness:.33,clearcoat:.56,envMap:reflection,envMapIntensity:.87})
 const red=new T.MeshStandardMaterial({color:0x9b1920,roughness:.18})
 const amber=[0,1].map(()=>new T.MeshStandardMaterial({color:0xd3681a})),reverse=new T.MeshStandardMaterial({color:0xe1e5d9})
 const roundBox=(p,c,x,y,z,w,h,d,r=.025,n=2)=>mesh(p,new RoundedBoxGeometry(w,h,d,n,min(r,w/2,h/2,d/2)),c,x,y,z)
 function display(p,x,y,z,w,h,map){
  return mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}),x,y,z)
 }
 function strip(p,c,verts){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3));const ids=[]
  for(let i=2;i<verts.length;i+=2)ids.push(i-2,i-1,i,i,i-1,i+1)
  g.setIndex(ids);g.computeVertexNormals()
  const m=mesh(p,g,c)
  m.material.side=T.DoubleSide
  return m
 }
 function tube(p,c,points,width){
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),points.length*3,width,6),c)
 }
 // Variable cross sections carry the fenders, belt line, bonnet, roof and rear deck.
 function loft(p,c,sections){
  const verts=[],indices=[]
  for(let i=0;i<sections.length;i++){
   let [z,w,b,t,u]=sections[i]
   const ring=[[-w*.92,b],[-w,b+.059],[-w,t-.082],[-u-.016,t-.019],[-u,t],[0,t+.017],[u,t],[u+.016,t-.019],[w,t-.082],[w,b+.059],[w*.92,b]]
   for(let [x,y] of ring)verts.push(x,y,z)
   if(i)for(let k=0;k<ring.length;k++){
    const a=ring.length*(i-1)+k,b=ring.length*(i-1)+(k+1)%ring.length
    indices.push(a,a+11,b,b,a+11,b+11)
   }
  }
  for(let i=1;i<10;i++){let e=(sections.length-1)*11;indices.push(0,i,i+1,e,e+i+1,e+i)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals()
  const m=mesh(p,g,c);m.material.side=T.DoubleSide
  return m
 }
 const shell=[[-2.23,.719,.208,.717,.623],[-2.113,.803,.184,.782,.715],[-1.79,.837,.175,.84,.766],[-1.25,.85,.16,.889,.76],[-.83,.852,.16,.905,.773],[.65,.85,.16,.936,.76],[1.38,.85,.17,.97,.72],[1.95,.824,.205,.937,.738],[2.224,.716,.254,.882,.671]]
 // Wheel openings cut down to the actual tire rather than drawing tires through a box.
 loft(outside,enamel,shell.map(([z,w,b,t,u])=>[z,w,.665,t,u]))
 for(let side of [-1,1]){

  const spans=[[-2.19,-1.354-.356],[-1.354+.356,1.25-.356],[1.25+.356,2.194]]
  for(let [z0,z1] of spans){
   const f=z1<0||z0>0
   roundBox(outside,enamel,0,.427,(z0+z1)/2,f?1.648:1.689,.54,z1-z0,.057)
  }
  for(let z of [-1.354,1.25]){
   const liner=[],lip=[],skin=[]
   for(let i=0;i<=24;i++){
    const a=PI*i/24,y=.31+.356*sin(a),d=z+.356*cos(a)
    liner.push([side*.66,y,d],[side*.845,y,d])
    lip.push([side*.848,y,d],[side*.85,y+.018,d])
    skin.push([side*.84,y+.01,d],[side*.846,.679,d])
   }
   strip(outside,ink,liner);strip(outside,enamel,lip);strip(outside,enamel,skin)
   const t=group(running),wheel=group(t)
   t.position.set(side*(z<0?.73:.75),.302,z);tires.push(t)
   const disc=(r,d,c,x)=>mesh(wheel,new T.CylinderGeometry(r,r,d,32),c,side*x,0,0).rotation.z=PI/2
   disc(.302,.19,ink,0);disc(.284,.2,black,0);disc(.204,.206,chrome,0);disc(.184,.212,0x272731,0);disc(.074,.224,chrome,0)
   for(let k=0;k<10;k++){
    const a=k*PI/5
    box(wheel,chrome,side*.11,.125*cos(a),.125*sin(a),.016,.138,.035).rotation.x=a
   }
   disc(.035,.238,trim,0)
  }
  box(outside,0x343543,.842*side,.233,-.044,.021,.043,1.81)
  for(let z of [-.085,.794])roundBox(outside,chrome,.852*side,.804,z,.041,.045,.176,.015)
  for(let z of [-.879,.097,.87])box(outside,0x626066,.852*side,.539,z,.006,.617,.006)
  const livery=tex(1024,176,c=>{
   c.fillStyle='#ed8825';c.fillRect(0,0,1024,176);c.fillStyle='#123645';c.fillRect(0,130,1024,46)
   for(let i=0;i<5;i++){c.beginPath();c.moveTo(i*78+32,130);c.lineTo(i*78+140,0);c.lineTo(i*78+165,0);c.lineTo(i*78+57,130);c.fill()}
   c.font='900 96px Microsoft YaHei';c.fillText('iKun驾校',502,101)
  })
  display(outside,side*.858,.627,-.022,1.73,.218,livery).rotation.y=side*PI/2
  for(let z of [-1.35,1.26])box(outside,0xeb8727,.851*side,.749,z,.01,.054,.723)
 }
 box(outside,black,0,.393,0,1.33,.45,4.02)
 const cab=[[-1.204,.786,.81,.901,.743],[-.516,.721,.83,1.37,.674],[-.317,.697,.838,1.431,.643],[.59,.714,.858,1.438,.66],[.873,.738,.868,1.37,.696],[1.592,.768,.876,.984,.724]]
 loft(outside,glass,cab)
 loft(outside,enamel,[[-.492,.7,1.31,1.409,.635],[-.251,.706,1.349,1.447,.641],[.562,.717,1.346,1.452,.65],[.86,.715,1.316,1.396,.642]])
 for(let s of [-1,1]){
  const pts=cab.map(([z,w,b,t])=>[s*(w+.006),t-.035,z])
  tube(outside,enamel,pts,.035)
  strip(outside,enamel,[[s*.742,.942,1.05],[s*.762,.948,1.58],[s*.717,1.36,.719],[s*.72,1.36,.881]])
  tube(outside,chrome,[[s*.789,.903,-1.115],[s*.766,.924,.17],[s*.776,.986,1.42]],.013)
  strip(outside,black,[[s*.77,.921,-.022],[s*.77,.926,.096],[s*.714,1.409,.068],[s*.718,1.41,.173]])
  // Door mirrors, seen from the seat as well. The straight lower edge is the driver's sight line: at the
  // default seat it meets the ground 2.1 m ahead of the middle of the car, where the control line lies
  // when full lock has to go on for the bay (tests/mirror-check.cjs).
  roundBox(doors,black,s*.862,.9,-.535,.07,.036,.075,.012)
  // The far one is turned towards the seat; the near one stays square to the car, like the painted line.
  const head=heads[s<0?0:1]=group(doors);head.position.set(s*DOOR.x,DOOR.y,DOOR.z);head.rotation.y=s<0?0:-.35
  roundBox(head,enamel,0,0,-.076,DOOR.w,DOOR.h,.102,.04,4)
  roundBox(head,black,0,0,-.013,DOOR.w,DOOR.h,.026,DOOR.r,3)
  roundBox(outside,black,s*.61,.743,2.213,.423,.177,.083)
  roundBox(outside,red,s*.61,.745,2.221,.412,.153,.083)
  for(let j=0;j<3;j++)box(outside,red,s*.608,.779+.014*j,2.265,.37,.006,.003)
  box(outside,reverse,s*.524,.737,2.266,.13,.036,.01)
  box(outside,amber[s===1?1:0],s*.728,.736,2.266,.119,.039,.01)
  roundBox(outside,chrome,s*.583,.657,-2.208,.394,.156,.085)
  for(let j=0;j<2;j++)mesh(outside,new T.CircleGeometry(.054,18),new T.MeshBasicMaterial({color:0xfff3cf}),s*(.53+j*.14),.663,-2.252).rotation.y=PI
  roundBox(outside,red,s*.65,.328,2.211,.21,.036,.04)
 }
 for(let s of [-1,1]){
  roundBox(outside,enamel,0,.425,s*2.131,1.602,.363,.234,.081)
  roundBox(outside,black,0,.308,s*2.199,1.525,.122,.098,.035)
  const plate=tex(512,144,c=>{
   c.fillStyle='#f9b329';c.fillRect(0,0,512,144);c.strokeStyle='#171d28';c.lineWidth=7;c.strokeRect(7,7,498,130)
   c.fillStyle='#1c2534';c.font='bold 92px Microsoft YaHei';c.textAlign='center';c.fillText('甘A IKUN学',256,105,466)
  })
  display(outside,0,.504,s*2.251,.445,.141,plate).rotation.y=s<0?PI:0
 }
 box(outside,ink,0,.681,-2.233,.851,.159,.02)
 for(let j=0;j<4;j++)box(outside,chrome,0,.616+j*.04,-2.247,.857,.012,.008)
 const badge=tex(256,96,c=>{c.fillStyle='#202935';c.fillRect(0,0,256,96);c.fillStyle='#e2e4ea';c.textAlign='center';c.font='bold italic 66px Arial';c.fillText('VA3',128,73)})
 display(outside,0,.749,2.234,.169,.065,badge)
 for(let j=0;j<9;j++){
  const y=1.046+j*.032
  box(outside,0x2a343a,0,y,1.479-(y-1.046)*1.855,1.21,.002,.006)
 }
 roundBox(outside,enamel,0,.911,2.098,1.443,.055,.27)
 // Project the hull of the roof and wheel footprint onto the training surface.
 const geo=new T.BufferGeometry(),pts=new Float32Array(16*3)
 geo.setAttribute('position',new T.BufferAttribute(pts,3))
 const indices=[];for(let i=2;i<16;i++)indices.push(0,i-1,i)
 geo.setIndex(indices)
 const silhouette=mesh(scene,geo,new T.MeshBasicMaterial({color:0x20203a,opacity:.38,side:T.DoubleSide,transparent:true,depthWrite:false}))
 silhouette.frustumCulled=false
 car.userData.project=(a,height,x,z)=>{
  const candidates=[],c=cos(a),s=sin(a)
  for(let [w,d,y] of [[.848,2.18,0],[.817,2.17,.805],[.694,.801,1.438]]){
   for(let dx of [-w,w])for(let dz of [-d,d]){
    let u=x+dx*c+dz*s,v=z+dz*c-dx*s
    const f=y/(dir.y+dir.z*(height(v+.5,u)-height(v-.5,u)))
    candidates.push([u-f*dir.x,v-f*dir.z])
   }
  }
  candidates.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  function chain(ps){
   const h=[]
   for(const p of ps){
    while(h.length>1){
     let a=h[h.length-2],b=h[h.length-1]
     if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break
     h.pop()
    }
    h.push(p)
   }
   h.pop();return h
  }
  const hull=chain(candidates).concat(chain(candidates.reverse()))
  hull.forEach(([u,v],i)=>geo.attributes.position.setXYZ(i,u,height(v,u)+.012,v))
  geo.setDrawRange(0,3*(hull.length-2));geo.attributes.position.needsUpdate=true
 }
 const floorShade=tex(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#000616fe');g.addColorStop(.59,'#111122cc');g.addColorStop(1,'#0e111600');c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const shade=new T.MeshBasicMaterial({map:floorShade,transparent:true,depthWrite:false})
 function contact(x,z,w,d){mesh(car,new T.PlaneGeometry(w,d),shade,x,.022,z).rotation.x=-PI/2}
 contact(0,0,3.54,6.42)
 for(let t of tires)contact(t.position.x,t.position.z,.68,1.05)

 // Moulded dashboard, recessed vents, instrument binnacle and three-spoke steering wheel.
 const leatherMap=tex(256,256,c=>{
  c.fillStyle='#41424a';c.fillRect(0,0,256,256)
  for(let i=0;i<18000;i++){c.fillStyle=i%2?'#171a233f':'#ccc0b519';c.fillRect(i*153%256,Math.floor(i*1.3451)%256,1,1)}
 })
 leatherMap.wrapS=leatherMap.wrapT=T.RepeatWrapping;leatherMap.repeat.set(5,2)
 const leather=new T.MeshStandardMaterial({map:leatherMap,envMapIntensity:.38,roughness:.82,bumpMap:leatherMap,bumpScale:.001,color:0x858796})
 const satin=new T.MeshStandardMaterial({color:0xb8a590,metalness:.65,roughness:.36})
 const shadowBlack=new T.MeshStandardMaterial({color:0x0d111a,roughness:.8})
 roundBox(cockpit,enamel,0,.81,-1.691,1.58,.08,1.078,.034).rotation.x=.057
 for(let s of [-1,1]){
  tube(cockpit,enamel,[[s*.67,.869,-1.26],[s*.612,.86,-1.62],[s*.559,.824,-2.16]],.013)
  const pillar=roundBox(cockpit,leather,s*.762,1.247,-.868,.095,1.13,.13,.036)
  pillar.rotation.set(.791,0,s*.138)
  const lining=roundBox(cockpit,0x151822,s*.804,1.247,-.893,.024,1.16,.145,.011)
  lining.rotation.copy(pillar.rotation)
  roundBox(cockpit,leather,s*.8145,.612,.01,.075,.53,1.95,.035)
  roundBox(cockpit,satin,s*.777,.807,0,.009,.021,1.52)
  roundBox(cockpit,black,s*.782,.727,-.335,.046,.078,.426)
  roundBox(cockpit,satin,s*.767,.732,-.316,.052,.025,.184)
  roundBox(cockpit,ink,s*.782,.556,-.06,.127,.09,.715,.04)
  for(let i=0;i<2;i++){
   let x=s*.316
   tube(cockpit,shadowBlack,[[x-.264,.941,-1.19],[x,.958,-1.201],[x+.28,.936,-1.194]],.008)
   tube(cockpit,black,[[x-.263,.938,-1.2],[x-.17,.951,-1.184],[x-.076,.934,-1.09]],.005)
  }
 }
 roundBox(cockpit,leather,0,1.615,-.37,2.84,.12,1.08,.069)
 roundBox(cockpit,shadowBlack,0,.655,-.896,1.735,.56,.681,.094)
 roundBox(cockpit,leather,0,.865,-.922,1.678,.147,.687,.063)
 roundBox(cockpit,trim,0,.79,-.629,1.643,.136,.152,.04)
 roundBox(cockpit,satin,0,.824,-.547,1.552,.019,.016)
 roundBox(cockpit,0x101622,0,.811,-.544,1.548,.007,.015)
 roundBox(cockpit,leather,-.366,.909,-.816,.534,.205,.44,.079)
 roundBox(cockpit,shadowBlack,-.366,.883,-.601,.482,.207,.111,.048)
 for(let [x,w] of [[-.708,.116],[-.045,.119],[.089,.117],[.714,.123]]){
  roundBox(cockpit,chrome,x,.85,-.59,w+.009,.098,.103,.015)
  roundBox(cockpit,shadowBlack,x,.85,-.535,w,.089,.036,.012)
  for(let j=0;j<6;j++)box(cockpit,trim,x,.82+.012*j,-.514,w-.013,.004,.008)
  roundBox(cockpit,satin,x,.854,-.504,.035,.01,.012)
 }
 roundBox(cockpit,black,.022,.7,-.546,.31,.2,.107,.016)
 for(let i=0;i<3;i++){
  const x=.023+(i-1)*.083
  mesh(cockpit,new T.CylinderGeometry(.036,.036,.027,24),chrome,x,.543,-.493).rotation.x=PI/2
  mesh(cockpit,new T.CylinderGeometry(.032,.032,.031,24),black,x,.543,-.49).rotation.x=PI/2
  box(cockpit,satin,x,.565,-.47,.003,.014,.006)
 }
 const displayMap=tex(512,278,c=>{
  c.fillStyle='#101e2b';c.fillRect(0,0,512,278)
  c.fillStyle='#ffae52';c.font='bold 30px Microsoft YaHei';c.fillText('iKun  /  驾驶训练',24,51)
  c.fillStyle='#f8eddc';c.font='bold 62px Arial';c.fillText('VA3',24,142)
  c.font='25px Microsoft YaHei';c.fillText('安全带  ·  后视镜  ·  挡位',24,246)
  c.fillStyle='#62d1c9';for(let j=0;j<21;j++)c.fillRect(226+j*12,154,6,-21-37*(1+sin(j*1.94)))
 })
 display(cockpit,.02,.699,-.491,.252,.14,displayMap)
 for(let x of [-.118,.16])mesh(cockpit,new T.CylinderGeometry(.014,.014,.021,20),chrome,x,.654,-.487).rotation.x=PI/2
 const gauges=tex(1024,396,c=>{
  c.fillStyle='#091019';c.fillRect(0,0,1024,396)
  for(let x of [227,797]){
   const g=c.createRadialGradient(x,198,4,x,198,188)
   g.addColorStop(0,'#1b2430');g.addColorStop(.8,'#0c1421');g.addColorStop(1,'#243444')
   c.fillStyle=g;c.beginPath();c.arc(x,198,184,0,PI*2);c.fill()
   for(let [radius,color,width] of [[185,'#a8b7c5',5],[174,'#222e39',8],[117,'#405367',2]]){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,198,radius,0,PI*2);c.stroke()
   }
   c.textAlign='center'
   for(let i=0;i<=40;i++){
    let a=-2.3+.115*i;c.save();c.translate(x,198);c.rotate(a)
    c.fillStyle=i>=32&&x<500?'#fa6e46':'#e9f8ff';c.fillRect(-2,-168,i%5?2.8:5,i%5?9:22);c.restore()
    if(i%5===0){c.fillStyle='#ffffff';c.font='bold 27px Arial';c.fillText(i/5*(x<500?1:20),x+123*sin(a),207-123*cos(a))}
   }
   c.fillStyle='#99bfd2';c.font='19px Arial';c.fillText(x<500?'×1000 rpm':'km/h',x,278)
  }
  c.fillStyle='#1d3040';c.fillRect(430,75,164,252)

 })
 display(cockpit,-.365,.887,-.519,.418,.164,gauges).rotation.x=-.19
 const dashTex=tex(180,282,()=>{})
 display(cockpit,-.365,.891,-.511,.071,.11,dashTex).rotation.x=-.19
 let last=''
 function instrument(gear,speed,signal,blink,parked){
  const k=[gear,speed,signal*blink,parked].join()
  if(k===last)return
  last=k
  const c=dashTex.image.getContext('2d')
  c.fillStyle='#12202b';c.fillRect(0,0,180,282)
  c.textAlign='center';c.fillStyle='#ffb044';c.font='bold 73px Arial';c.fillText(gear,90,90)
  c.fillStyle='#edf7ff';c.font='bold 60px Arial';c.fillText(speed,90,171)
  c.font='27px Arial';c.fillStyle='#bed2da';c.fillText('km/h',90,205)
  if(parked){c.fillStyle='#ff624a';c.font='bold 37px Arial';c.fillText('(P)',90,258)}
  if(signal&&blink){c.fillStyle='#65ffad';c.font='38px Arial';c.fillText(signal===1?'◀':'▶',signal===1?23:157,68)}
  dashTex.needsUpdate=true
 }
 const needles=[-.481,-.249].map(x=>{
  const hub=group(cockpit);hub.position.set(x,.887,-.514);hub.rotation.x=-.19
  const pointer=group(hub);box(pointer,new T.MeshBasicMaterial({color:0xff6435}),0,.032,0,.0036,.083,.003)
  mesh(pointer,new T.CylinderGeometry(.008,.008,.006,16),chrome,0,0,.004).rotation.x=PI/2
  return pointer
 })
 const steering=group(cockpit);steering.position.set(-.365,.811,-.426);steering.rotation.x=-.386
 const ring=new T.TorusGeometry(.181,.018,16,80),pos=ring.attributes.position
 for(let i=0;i<pos.count;i++)pos.setY(i,max(-.184,pos.getY(i)))
 ring.computeVertexNormals();mesh(steering,ring,leather)
 mesh(steering,new T.TorusGeometry(.168,.002,6,84),0x6d5443,0,0,.012)
 for(let s of [-1,1]){
  roundBox(steering,shadowBlack,s*.108,.004,-.003,.146,.069,.038,.018).rotation.z=.081*s
  roundBox(steering,satin,s*.115,-.024,.012,.097,.012,.02,.006).rotation.z=.09*s
  for(let j=0;j<3;j++){
   roundBox(steering,trim,s*(.092+.021*j),.009,.019,.019,.034,.01,.003)
   box(steering,0xb7c9d4,s*(.092+.021*j),.009,.025,.007,.0015,.002)
  }
  tube(steering,satin,[[s*.089,-.025,.01],[s*.057,-.072,.009],[s*.026,-.157,0]],.008)
  roundBox(steering,ink,s*.054,.048,.005,.056,.042,.034,.015)
  roundBox(cockpit,shadowBlack,-.365+s*.143,.767,-.569,.197,.025,.028)
 }
 roundBox(steering,black,0,-.106,0,.064,.143,.029,.014)
 roundBox(steering,leather,0,-.006,.019,.169,.142,.065,.038,4)
 mesh(steering,new T.TorusGeometry(.034,.003,8,46),chrome,0,.002,.054)
 const insignia=tex(128,128,c=>{
  c.fillStyle='#171d25';c.fillRect(0,0,128,128)
  c.strokeStyle='#e3ded2';c.lineWidth=10;c.beginPath();c.moveTo(20,41);c.lineTo(63,103);c.lineTo(108,40);c.lineTo(53,40);c.lineTo(69,62);c.stroke()
 })
 mesh(steering,new T.CircleGeometry(.032,40),new T.MeshBasicMaterial({map:insignia}),0,.002,.055)
 roundBox(steering,0xbe874b,0,.181,0,.009,.04,.038,.004)
 // Join static pieces by material. Moving wheels, needles and steering stay independent.
 for(let root of [cockpit,outside,doors,steering,...tires.map(t=>t.children[0])]){
  for(let mat of new Set(root.children.filter(o=>o.isMesh).map(o=>o.material))){
   const list=root.children.filter(o=>o.material===mat)
   if(list.length<2||mat.map)continue
   const geos=list.map(m=>{m.updateMatrix();let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry;g.applyMatrix4(m.matrix);g.deleteAttribute('uv');return g})

   mesh(root,mergeGeometries(geos),mat)
   for(let m of list)root.remove(m)
  }
 }
 for(let m of [...outside.children,...heads.flatMap(h=>h.children)])m.receiveShadow=true
 const halo=tex(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [t,col] of [[0,'#ffffffff'],[.16,'#ffffffaa'],[.46,'#ffffff21'],[1,'#ffffff00']])g.addColorStop(t,col)
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const glints=[]
 for(const s of [-1,1])for(const end of [-1,1]){
  const front=end<0
  const glow=new T.Sprite(new T.SpriteMaterial({map:halo,color:front?0xffefc8:0xff240f,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  glow.position.set(s*.604,front?.665:.752,end*2.288)
  glow.scale.set(front?.9:.73,front?.59:.41,1)
  outside.add(glow);glints.push(glow)
 }
 const beams=[-1,1].map(s=>{
  const light=new T.SpotLight(0xffedc9,0,36,.48,.73,1.14)
  light.position.set(s*.594,.67,-2.31)
  light.target.position.set(s*1.74,-.23,-12)
  body.add(light,light.target)
  return light
 })
 const backup=new T.SpotLight(0xfffaf0,0,8,.78,.85,1.55)
 backup.position.set(0,.64,2.32);backup.target.position.set(0,-.2,5.5)
 body.add(backup,backup.target)
 function lights(gear,brake,signal,on,night,head=night,high=false,hazard=false){
  for(const light of beams){
   light.intensity=head?(high?390:131):0
   light.distance=high?74:36
   light.target.position.z=high?-32:-12
  }
  for(const glow of glints)glow.visible=head&&glow.position.z<0||glow.position.z>0&&(head||brake)
  for(const glow of glints)glow.material.opacity=glow.position.z>0?(brake?.93:.53):.89
  backup.intensity=night&&gear==='R'?12:0
  enamel.envMapIntensity=night?.11:.87;glass.envMapIntensity=night?.19:1.28
  silhouette.material.opacity=night?.12:.38
  red.emissive.set(brake?0xff2411:head?0xab0703:0x510908);reverse.emissive.set(gear==='R'?0xfff6d5:0)
  for(let i=0;i<2;i++)amber[i].emissive.set((hazard||signal===(i?-1:1))&&on?0xffa01f:0)
 }
 return {car,body,outside,doors,heads,cockpit,tires,steering,needles,running,lights,instrument}
}
