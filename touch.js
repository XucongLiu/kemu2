// On-screen controls for phones: gears along the top, analog pedals under the left thumb and an
// analog steering slider under the right. When the phone is tilted to steer (tilt.js), the brake sits in
// the left corner and the gas in the right one instead. Everything listens to pointerdown, because browsers send
// no click for a second finger while the first is still on a pedal.
const {abs,min,max,sign,round}=Math,clamp=(x,l=-1,h=1)=>max(l,min(h,x))
const ICON={
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 reset:'<path d="M5 12a7 7 0 1 0 2.3-5.2M5 4v4h4"/>',
 camera:'<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.4"/>',
 center:'<circle cx="12" cy="12" r="6"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
 horn:'<path d="M4 10v4h3l7 4V6l-7 4zM17 9c1.4 1.8 1.4 4.2 0 6M19.5 6.5c3 3.3 3 7.7 0 11"/>',
 left:'<path d="M11 5l-8 7 8 7v-4h10V9H11z"/>',right:'<path d="M13 5l8 7-8 7v-4H3V9h10z"/>',
 wheel:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.4"/><path d="M3.2 10.5l6.6.8M20.8 10.5l-6.6.8M12 14.4V21"/>'
}
const button=(id,icon='')=>`<button data-id="${id}">${icon&&`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[icon]}</svg>`}</button>`

// o: text(zh,en), press(id), hand(down), select(gear), resized(), hidden()
export function touchControls(o){
 const text=o.text,root=document.createElement('div');root.id='touch'
 root.innerHTML=`<div class="t-tools">${['menu','reset','camera','center'].map(k=>button(k,k)).join('')}</div>
 <div class="t-gears" role="group"></div>
 <div class="t-pedals">${['clutch','brake','gas'].map(k=>`<div class="t-pedal" data-pedal="${k}"><i></i><span></span></div>`).join('')}</div>
 <div class="t-left"></div>
 <div class="t-mid"><div class="t-speed"><b>0</b><small>km/h</small></div><div class="t-tilt" hidden><i></i></div><div class="t-row">${button('left','left')+button('park')+button('right','right')}</div></div>
 <div class="t-right"><div class="t-row t-acts">${button('down')+button('up')+button('horn','horn')+['ignition','confirm','use','hand'].map(k=>button(k)).join('')}</div>
 <div class="t-steer"><em></em><div class="t-knob"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON.wheel}</svg></div></div></div>
 <div class="t-done" hidden><p></p><ul></ul><div class="t-row">${button('quit')+button('again')+button('next')}</div></div>`
 document.body.append(root);document.body.classList.add('touch')
 const q=s=>root.querySelector(s),b=Object.fromEntries([...root.querySelectorAll('[data-id]')].map(e=>[e.dataset.id,e]))
 const input={gas:0,brake:0,clutch:0,steer:0},inset={l:0,r:0,t:0,b:0}
 const buzz=n=>{try{navigator.vibrate?.(n)}catch{}}

 let tilted=false
 // Pedals. Depth is how high the thumb sits, so a press can start anywhere and be eased in or out.
 // One thumb can slide between pedals; on the seam between clutch and brake it presses both.
 const pedalBox=q('.t-pedals'),pedals=[...root.querySelectorAll('.t-pedal')],feet=new Map()
 function press(){
  const depth={clutch:0,brake:0,gas:0},shown=pedals.filter(p=>!p.hidden)
  const rects=feet.size?shown.map(p=>p.getBoundingClientRect()):[]
  for(const {x,y,right} of feet.values()){
   let hit=rects.findIndex(r=>x<r.right+3);if(hit<0)hit=rects.length-1
   // With a pedal in each corner a thumb stays on the side where it went down.
   if(tilted)hit=right?rects.length-1:min(hit,rects.length-2)
   const r=rects[hit],v=clamp((r.bottom-y-r.height*.05)/(r.height*.75),.04,1),add=k=>depth[k]=max(depth[k],v)
   if(shown.length===3&&abs(x-(rects[0].right+rects[1].left)/2)<12){add('clutch');add('brake')}
   else add(shown[hit].dataset.pedal)
  }
  Object.assign(input,depth)
  for(const p of pedals){const v=depth[p.dataset.pedal];p.style.setProperty('--v',v.toFixed(3));p.classList.toggle('on',v>0)}
 }
 pedalBox.onpointerdown=e=>{e.preventDefault();pedalBox.setPointerCapture(e.pointerId);feet.set(e.pointerId,{x:e.clientX,y:e.clientY,right:e.clientX>innerWidth/2});press()}
 pedalBox.onpointermove=e=>{const f=feet.get(e.pointerId);if(f){f.x=e.clientX;f.y=e.clientY;press()}}
 pedalBox.onpointerup=pedalBox.onpointercancel=pedalBox.onlostpointercapture=e=>{if(feet.delete(e.pointerId))press()}

 // Steering: absolute slider, finer around the center, full lock just before the end of the track.
 const pad=q('.t-steer'),knob=q('.t-knob'),angle=q('.t-steer em');let hand=null
 function turn(x){
  const r=pad.getBoundingClientRect(),half=r.width/2-32,p=clamp((x-r.left-r.width/2)/half)
  const v=clamp((abs(p)-.03)/.9,0,1)
  input.steer=sign(p)*(.5*v+.5*v*v);pad.style.setProperty('--x',(p*half).toFixed(1)+'px')
 }
 const letGo=()=>{hand=null;input.steer=0;pad.classList.remove('on');pad.style.setProperty('--x','0px')}
 pad.onpointerdown=e=>{e.preventDefault();if(hand!=null)return;hand=e.pointerId;pad.setPointerCapture(hand);pad.classList.add('on');turn(e.clientX)}
 pad.onpointermove=e=>{if(e.pointerId===hand)turn(e.clientX)}
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===hand)letGo()}

 for(const [id,el] of Object.entries(b)){
  el.onpointerdown=e=>{e.preventDefault();buzz(8);if(id==='hand'){el.setPointerCapture(e.pointerId);o.hand(true)}else o.press(id)}
  if(id==='hand')el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>o.hand(false)
 }
 function release(){feet.clear();press();letGo();o.hand(false)}

 // Tilt layout: shifting down and the handbrake move next to the brake, shifting up stays by the gas.
 function corners(on){
  tilted=on;root.classList.toggle('tilt',on);release()
  const acts=q('.t-acts');if(on)q('.t-left').append(b.down,b.hand);else{acts.prepend(b.down);acts.append(b.hand)}
  q('.t-steer').hidden=on;q('.t-tilt').hidden=!on
 }

 const bank=q('.t-gears'),was={}
 const set=(k,v,fn)=>{if(was[k]!==v){was[k]=v;fn(v)}}
 const show=(id,on)=>set('show'+id,!!on,v=>b[id].hidden=!v)
 const label=(id,s)=>set('text'+id,s,v=>b[id].textContent=v)
 const lit=(id,on)=>set('lit'+id,!!on,v=>b[id].classList.toggle('active',v))
 function words(){
  const w={clutch:text('离合','Clutch'),brake:text('刹车','Brake'),gas:text('油门','Gas')}
  for(const p of pedals)p.querySelector('span').textContent=w[p.dataset.pedal]
  for(const [id,zh,en] of [['menu','暂停','Pause'],['reset','重练','Restart'],['camera','切换视角','Camera'],['center','视线回正','Center view'],['horn','喇叭','Horn'],['left','左转向灯','Left indicator'],['right','右转向灯','Right indicator']])b[id].setAttribute('aria-label',text(zh,en))
  label('park',text('手刹','P-brake'));label('hand',text('手刹','Handbrake'));label('ignition',text('点火','Start'))
  label('down',text('降挡','Down'));label('up',text('升挡','Up'))
  label('next',text('下一项','Next'));label('again',text('再来一次','Again'));label('quit',text('返回菜单','Menu'))
 }
 words();addEventListener('langchange',words)

 // s is built once per drawn frame in main.js; the page is only touched where a value changed.
 function update(s){
  set('gears',s.gears.join(),()=>{was.gear=null;bank.replaceChildren(...s.gears.map(g=>{
   const e=document.createElement('button');e.textContent=g
   e.onpointerdown=v=>{v.preventDefault();buzz(12);o.select(g)};return e
  }))})
  set('gear',s.gear,g=>{for(const e of bank.children)e.classList.toggle('active',e.textContent===g)})
  set('tilt',!!s.tilt,corners)
  if(s.tilt)set('dot',round(s.lean*50),v=>q('.t-tilt').style.setProperty('--x',v+'%'))
  set('kmh',round(s.kmh),v=>q('.t-speed b').textContent=v)
  set('clutch',s.clutch,v=>{pedals[0].hidden=!v;pedalBox.classList.toggle('three',v);feet.clear();press()})
  set('wheel',round(-s.wheel*540),v=>{knob.style.setProperty('--a',v+'deg');angle.textContent=v?abs(v)+'°':''})
  lit('left',s.signal===1);lit('right',s.signal===-1);lit('park',s.park)
  const drive=!s.done,road=s.phase,moving=!road||['start','drive'].includes(road),shift=s.rally&&s.manual&&drive
  show('down',shift);show('up',shift);show('hand',s.rally&&drive)
  for(const id of ['park','left','right'])show(id,!s.rally&&drive)
  show('reset',!road&&drive);show('camera',moving);show('center',s.turned)
  show('horn',road&&moving&&drive)
  show('ignition',!s.engine&&drive&&(!road||['start','drive'].includes(road)))
  show('confirm',['walk','lights','close'].includes(road))
  label('confirm',road==='walk'?text('确认','Check'):road==='close'?text('关门','Close door'):text('提交','Submit'))
  show('use',road&&s.cabin&&drive&&!['walk','close'].includes(road))
  label('use',text('操作','Use'));lit('use',s.aim)
  set('done',s.done?s.result:'',v=>{
   q('.t-done').hidden=!v;q('.t-done').dataset.medal=s.medal||'';q('.t-done p').textContent=v
   q('.t-done ul').replaceChildren(...(v?s.faults():[]).slice(0,4).map(f=>{const li=document.createElement('li');li.textContent=f;return li}))
  })
  show('next',s.next)
 }

 // phone.js (the page around this frame) keeps the game sideways and reports the notch.
 addEventListener('message',e=>{
  if(e.source!==parent||e.data?.k2!=='insets')return
  for(const k in inset){inset[k]=+e.data[k]||0;document.documentElement.style.setProperty('--in-'+k,inset[k]+'px')}
  o.resized()
 })
 const tell=k2=>{if(parent!==window)parent.postMessage({k2},'*')}
 tell('ready')
 document.addEventListener('click',()=>tell('fullscreen'))
 addEventListener('contextmenu',e=>e.preventDefault())
 document.addEventListener('visibilitychange',()=>{if(document.hidden){release();o.hidden()}})
 return {input,inset,update,release}
}
