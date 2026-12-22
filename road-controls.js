import {touch} from './device.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const {sin,cos,atan2,hypot,abs,min,max,PI}=Math
const clamp=(v,lo,hi)=>max(lo,min(hi,v))

const STYLE_ID='rc-style'
const HUD_ID='rc-hud'
const DEFAULT_EYE=new T.Vector3(-.365,1.19,.144)

const ORDER=[
 'belt','seat','door','finger','confirm','lights','beam',
 'left','horn','right','ignition','mirror','hazard','park'
]

const COL={
 orange:0xff5517,
 cream:0xfff4de,
 emerald:0x3be38e,
 highBlue:0x3aa8ff,
 amber:0xffaa2b,
 crimson:0xff2d1f,
 charcoal:0x1b2029,
 slate:0x272d38,
 satin:0xc2b3a0,
 chrome:0xd8dfe6,
 piano:0x0f131b
}

const CSS=`
#${HUD_ID}{
 position:fixed;inset:0;z-index:12;pointer-events:none;
 font-family:"Microsoft YaHei UI","Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif;
 color:#fff4de;display:none;overflow:hidden;
 user-select:none;-webkit-user-select:none;
}
#${HUD_ID} *{box-sizing:border-box}

.rc-reticle{
 position:fixed;left:50%;top:50%;
 width:18px;height:18px;margin:-9px 0 0 -9px;
 pointer-events:none;
 transition:transform 130ms cubic-bezier(.22,1,.36,1),opacity 140ms ease;
 opacity:.88;
}
.rc-reticle-dot{
 position:absolute;left:50%;top:50%;
 width:5px;height:5px;margin:-2.5px 0 0 -2.5px;border-radius:50%;
 background:rgba(255,244,222,.52);
 box-shadow:0 0 0 1px rgba(10,14,22,.68),0 0 6px rgba(0,0,0,.35);
 transition:background 120ms ease,transform 120ms ease,box-shadow 120ms ease;
}
.rc-reticle-ring{
 position:absolute;inset:0;border-radius:50%;
 border:1.5px solid rgba(255,85,23,0);
 transform:scale(.58);opacity:0;
 transition:transform 150ms cubic-bezier(.22,1,.36,1),opacity 140ms ease,border-color 140ms ease;
}
.rc-reticle.is-aimed .rc-reticle-dot{
 background:#fff4de;
 box-shadow:0 0 0 1px rgba(18,22,30,.85),0 0 8px rgba(255,85,23,.85);
 transform:scale(1.1);
}
.rc-reticle.is-aimed .rc-reticle-ring{
 border-color:#ff5517;opacity:.96;transform:scale(1.18);
 box-shadow:0 0 10px rgba(255,85,23,.45),inset 0 0 6px rgba(255,244,222,.22);
}
.rc-reticle.is-req .rc-reticle-ring{
 border-color:#ff5517;
}
.rc-reticle.is-snap{
 transform:scale(.76);
}

.rc-tip{
 position:fixed;left:0;top:0;
 min-width:152px;max-width:min(264px,calc(100vw - 24px));
 padding:8px 11px 8px 12px;
 border-radius:10px;
 background:rgba(16,20,28,.90);
 border:1px solid rgba(255,244,222,.16);
 border-left:3px solid #ff5517;
 box-shadow:0 8px 24px rgba(6,10,18,.48),0 0 0 1px rgba(255,85,23,.12);
 backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
 opacity:0;transform:translate3d(0,4px,0) scale(.97);
 transition:opacity 110ms ease,transform 130ms cubic-bezier(.22,1,.36,1);
 will-change:transform,opacity,left,top;
}
.rc-tip.is-open{
 opacity:1;transform:translate3d(0,0,0) scale(1);
}
.rc-tip.is-requested{
 border-color:rgba(255,85,23,.52);
 border-left-color:#ff5517;
 box-shadow:0 8px 26px rgba(255,85,23,.22),0 4px 16px rgba(6,10,18,.52);
}
.rc-tip-top{
 display:flex;align-items:center;justify-content:space-between;gap:8px;
}
.rc-tip-name{
 font-size:13px;font-weight:700;letter-spacing:.3px;
 color:#fff4de;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}
.rc-tip-badge{
 flex:0 0 auto;font-size:10.5px;font-weight:700;line-height:1.2;
 padding:2px 6px;border-radius:999px;letter-spacing:.25px;
 background:rgba(255,244,222,.10);color:#d7d2c6;
 border:1px solid rgba(255,244,222,.14);
}
.rc-tip-badge[data-tone="on"]{
 background:rgba(59,227,142,.18);color:#6df2ae;border-color:rgba(59,227,142,.38);
}
.rc-tip-badge[data-tone="blue"]{
 background:rgba(58,168,255,.20);color:#85ccff;border-color:rgba(58,168,255,.45);
}
.rc-tip-badge[data-tone="warn"]{
 background:rgba(255,85,23,.22);color:#ff9469;border-color:rgba(255,85,23,.48);
}
.rc-tip-badge[data-tone="alert"]{
 background:rgba(255,45,31,.24);color:#ff867c;border-color:rgba(255,45,31,.52);
}

.rc-tip-bot{
 display:flex;align-items:center;justify-content:space-between;gap:8px;
 margin-top:5px;padding-top:5px;
 border-top:1px solid rgba(255,244,222,.10);
}
.rc-tip-act{
 font-size:11.5px;font-weight:600;color:#ffe6cf;line-height:1.25;
 white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}
.rc-tip-keys{
 flex:0 0 auto;display:inline-flex;align-items:center;gap:3px;
}
.rc-kbd{
 display:inline-flex;align-items:center;justify-content:center;
 min-width:18px;height:17px;padding:0 4.5px;border-radius:4px;
 background:rgba(255,85,23,.22);border:1px solid rgba(255,85,23,.52);
 color:#fff4de;font:700 10px/1 "Segoe UI",Arial,sans-serif;letter-spacing:.2px;
}
.rc-tip-reqtag{
 display:none;margin-top:4px;
 font-size:10.5px;font-weight:700;color:#ff8b5c;letter-spacing:.3px;
}
.rc-tip.is-requested .rc-tip-reqtag{display:block}

.rc-req{
 position:fixed;left:0;top:0;
 display:inline-flex;align-items:center;gap:6px;
 padding:5px 10px;border-radius:999px;
 background:rgba(18,22,30,.90);
 border:1px solid rgba(255,85,23,.62);
 box-shadow:0 4px 16px rgba(255,85,23,.24),0 2px 10px rgba(0,0,0,.45);
 backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);
 color:#fff4de;font-size:11.5px;font-weight:700;letter-spacing:.25px;
 white-space:nowrap;opacity:0;
 transition:opacity 140ms ease;
 will-change:left,top,opacity;
}
.rc-req.is-open{opacity:1}
.rc-req-arrow{
 color:#ff5517;font-size:11px;line-height:1;
}
.rc-req-dot{
 width:6px;height:6px;border-radius:50%;background:#ff5517;
 box-shadow:0 0 8px #ff5517;
 animation:rc-pulse 1.15s ease-in-out infinite;
}
.rc-req-tab{
 font:700 10px/1 "Segoe UI",Arial,sans-serif;
 padding:2px 5px;border-radius:4px;
 background:rgba(255,244,222,.12);color:#ffe4c4;
}
@keyframes rc-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.42;transform:scale(.78)}}

@media(max-width:680px),(max-height:500px){
 .rc-tip{min-width:132px;padding:6px 9px 6px 10px;border-radius:8px}
 .rc-tip-name{font-size:12px}
 .rc-tip-act{font-size:10.5px}
 .rc-tip-badge{font-size:9.5px;padding:1.5px 5px}
 .rc-kbd{height:15px;min-width:16px;font-size:9px;padding:0 3.5px}
 .rc-req{font-size:10.5px;padding:4px 8px}
}
@media(prefers-reduced-motion:reduce){
 .rc-reticle,.rc-reticle-dot,.rc-reticle-ring,.rc-tip,.rc-req{transition:none}
 .rc-req-dot{animation:none}
}
`

function parseLights(v){
 if(typeof v==='number')return clamp(Math.round(v),0,2)
 return v?2:0
}

function parseBeam(v){
 if(v===2||v==='flash')return 2
 if(v===true||v===1||v==='high')return 1
 return 0
}

const META={
 belt:{
  zh:'安全带',en:'Seatbelt',
  status:(st,en)=>st.belt
   ?{label:en?'Buckled':'已系好',tone:'on'}
   :{label:en?'Unbuckled':'未系好',tone:'warn'},
  action:(st,en)=>st.belt
   ?(en?'Unbuckle belt':'解开安全带')
   :(en?'Fasten seatbelt':'系好安全带')
 },
 seat:{
  zh:'座椅调节',en:'Seat Adjust',
  status:(st,en)=>st.seat
   ?{label:en?'Set':'已调好',tone:'on'}
   :{label:en?'Check':'待调整',tone:'warn'},
  action:(st,en)=>st.seat
   ?(en?'Fine-tune seat':'微调座椅位置')
   :(en?'Adjust seat posture':'调整座椅位置')
 },
 door:{
  zh:'车门拉手',en:'Door Latch',
  status:(st,en,recent)=>{
   if(st.door===false)return {label:en?'Ajar':'未关严',tone:'alert'}
   if(st.door===true||recent)return {label:en?'Closed':'已关好',tone:'on'}
   return {label:en?'Check':'待确认',tone:'off'}
  },
  action:(st,en)=>st.door===false
   ?(en?'Close door firmly':'关闭并锁紧车门')
   :(en?'Check door closed':'检查车门关闭')
 },
 finger:{
  zh:'指纹验证',en:'Fingerprint Pad',
  status:(st,en,recent)=>(st.finger||recent)
   ?{label:en?'Verified':'已验证',tone:'on'}
   :{label:en?'Ready':'待验证',tone:'warn'},
  action:(st,en)=>en?'Scan fingerprint':'按压指纹验证'
 },
 confirm:{
  zh:'语音确认',en:'Voice Confirm',
  status:(st,en,recent)=>(st.confirm||recent)
   ?{label:en?'Confirmed':'已响应',tone:'on'}
   :{label:en?'Standby':'待确认',tone:'off'},
  action:(st,en)=>en?'Confirm voice prompt':'确认语音指令'
 },
 lights:{
  zh:'灯光开关',en:'Headlight Dial',
  status:(st,en)=>{
   const lv=parseLights(st.lights)
   if(typeof st.lights==='number'){
    if(lv===2)return {label:en?'Headlights':'近光大灯',tone:'on'}
    if(lv===1)return {label:en?'Side Lights':'示廓灯',tone:'warn'}
    return {label:en?'Off':'已关闭',tone:'off'}
   }
   return lv?{label:en?'On':'已开启',tone:'on'}:{label:en?'Off':'已关闭',tone:'off'}
  },
  action:(st,en)=>{
   const lv=parseLights(st.lights)
   if(typeof st.lights==='number'){
    if(lv===0)return en?'Turn to side lights':'旋至示廓灯'
    if(lv===1)return en?'Turn to headlights':'旋至近光灯'
    return en?'Switch lights off':'关闭前照灯'
   }
   return lv?(en?'Turn lights off':'关闭灯光'):(en?'Turn headlights on':'开启前照灯')
  }
 },
 beam:{
  zh:'远近光灯',en:'Hi / Lo Beam',
  status:(st,en)=>{
   const bm=parseBeam(st.beam)
   if(bm===2)return {label:en?'Flash':'远近交替',tone:'blue'}
   if(bm===1)return {label:en?'High Beam':'远光灯',tone:'blue'}
   return {label:en?'Low Beam':'近光灯',tone:'on'}
  },
  action:(st,en)=>parseBeam(st.beam)===1
   ?(en?'Switch to low beam':'切换近光灯')
   :(en?'Switch to high beam':'切换远光灯')
 },
 left:{
  zh:'左转向灯',en:'Left Indicator',
  status:(st,en)=>st.signal===1
   ?{label:en?'Blinking':'开启中',tone:'on'}
   :{label:en?'Off':'关闭',tone:'off'},
  action:(st,en)=>st.signal===1
   ?(en?'Cancel left signal':'关闭左转向灯')
   :(en?'Signal left':'开启左转向灯')
 },
 horn:{
  zh:'喇叭鸣笛',en:'Horn',
  status:(st,en,recent)=>recent
   ?{label:en?'Honk!':'鸣笛示意',tone:'warn'}
   :{label:en?'Ready':'就绪',tone:'off'},
  action:(st,en)=>en?'Sound horn':'轻按喇叭'
 },
 right:{
  zh:'右转向灯',en:'Right Indicator',
  status:(st,en)=>st.signal===-1
   ?{label:en?'Blinking':'开启中',tone:'on'}
   :{label:en?'Off':'关闭',tone:'off'},
  action:(st,en)=>st.signal===-1
   ?(en?'Cancel right signal':'关闭右转向灯')
   :(en?'Signal right':'开启右转向灯')
 },
 ignition:{
  zh:'一键启动',en:'Engine Start',
  status:(st,en)=>st.engine
   ?{label:en?'Running':'运行中',tone:'on'}
   :{label:en?'Off':'未启动',tone:'warn'},
  action:(st,en)=>st.engine
   ?(en?'Stop engine':'熄火关闭')
   :(en?'Start engine':'启动发动机')
 },
 mirror:{
  zh:'后视镜',en:'Rearview Mirror',
  status:(st,en)=>st.mirror
   ?{label:en?'Aligned':'已调好',tone:'on'}
   :{label:en?'Adjust':'待调整',tone:'warn'},
  action:(st,en)=>st.mirror
   ?(en?'Check mirror angle':'复核镜面角度')
   :(en?'Align rearview mirror':'调整中央后视镜')
 },
 hazard:{
  zh:'双闪警示灯',en:'Hazard Lights',
  status:(st,en)=>st.hazard
   ?{label:en?'Active':'闪烁中',tone:'alert'}
   :{label:en?'Off':'关闭',tone:'off'},
  action:(st,en)=>st.hazard
   ?(en?'Turn hazards off':'关闭双闪警示')
   :(en?'Activate hazards':'开启双闪警示')
 },
 park:{
  zh:'驻车手刹',en:'Handbrake',
  status:(st,en)=>st.park
   ?{label:en?'Engaged':'已拉起',tone:'alert'}
   :{label:en?'Released':'已松开',tone:'on'},
  action:(st,en)=>st.park
   ?(en?'Release handbrake':'放下手刹')
   :(en?'Pull handbrake':'拉起手刹')
 }
}

function injectStyle(){
 if(typeof document==='undefined'||document.getElementById(STYLE_ID))return
 const s=document.createElement('style')
 s.id=STYLE_ID
 s.textContent=CSS
 ;(document.head||document.documentElement).appendChild(s)
}

function makeTexFallback(w,h,draw){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 draw(c.getContext('2d'))
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace
 t.anisotropy=4
 return t
}

function createHud(){
 injectStyle()
 const old=document.getElementById(HUD_ID)
 if(old)old.remove()

 const root=document.createElement('div')
 root.id=HUD_ID
 root.setAttribute('aria-hidden','true')

 const reticle=document.createElement('div')
 reticle.className='rc-reticle'
 const rRing=document.createElement('span')
 rRing.className='rc-reticle-ring'
 const rDot=document.createElement('span')
 rDot.className='rc-reticle-dot'
 reticle.append(rRing,rDot)

 const tip=document.createElement('div')
 tip.className='rc-tip'
 const tipTop=document.createElement('div')
 tipTop.className='rc-tip-top'
 const tipName=document.createElement('span')
 tipName.className='rc-tip-name'
 const tipBadge=document.createElement('span')
 tipBadge.className='rc-tip-badge'
 tipTop.append(tipName,tipBadge)

 const tipBot=document.createElement('div')
 tipBot.className='rc-tip-bot'
 const tipAct=document.createElement('span')
 tipAct.className='rc-tip-act'
 const tipKeys=document.createElement('span')
 tipKeys.className='rc-tip-keys'
 const kbdA=document.createElement('kbd')
 kbdA.className='rc-kbd'
 const kbdB=document.createElement('kbd')
 kbdB.className='rc-kbd'
 kbdB.textContent='F'
 const kbdC=document.createElement('kbd')
 kbdC.className='rc-kbd'
 kbdC.textContent='X'
 tipKeys.append(kbdA,kbdB,kbdC)
 tipBot.append(tipAct,tipKeys)

 const tipReqTag=document.createElement('div')
 tipReqTag.className='rc-tip-reqtag'
 tip.append(tipTop,tipBot,tipReqTag)

 const req=document.createElement('div')
 req.className='rc-req'
 const reqArrowL=document.createElement('span')
 reqArrowL.className='rc-req-arrow'
 const reqDot=document.createElement('span')
 reqDot.className='rc-req-dot'
 const reqLabel=document.createElement('span')
 const reqTab=document.createElement('span')
 reqTab.className='rc-req-tab'
 reqTab.textContent='Tab'
 const reqArrowR=document.createElement('span')
 reqArrowR.className='rc-req-arrow'
 req.append(reqArrowL,reqDot,reqLabel,reqTab,reqArrowR)

 root.append(reticle,tip,req)
 document.body.appendChild(root)

 return {
  root,reticle,tip,tipName,tipBadge,tipAct,kbdA,tipReqTag,
  req,reqArrowL,reqLabel,reqArrowR
 }
}

function makeRoundedBox(w,h,d,r=.008,n=2){
 return new RoundedBoxGeometry(w,h,d,n,min(r,w*.48,h*.48,d*.48))
}

function createTextures(texFn){
 const mk=(w,h,draw)=>texFn(w,h,draw)

 const leather=mk(128,128,c=>{
  c.fillStyle='#242833'
  c.fillRect(0,0,128,128)
  for(let i=0;i<3600;i++){
   c.fillStyle=i%2?'rgba(10,13,18,.34)':'rgba(220,210,196,.08)'
   c.fillRect((i*67)%128,(i*43+Math.floor(i/128)*7)%128,2,1)
  }
 })
 leather.wrapS=leather.wrapT=T.RepeatWrapping
 leather.repeat.set(3,3)

 const belt=mk(128,256,c=>{
  c.fillStyle='#1d212a'
  c.fillRect(0,0,128,256)
  c.strokeStyle='rgba(255,244,222,.08)'
  c.lineWidth=2
  for(let y=-128;y<384;y+=8){
   c.beginPath();c.moveTo(14,y);c.lineTo(64,y+24);c.lineTo(114,y);c.stroke()
  }
  c.fillStyle='#ff5517'
  c.fillRect(6,0,5,256)
  c.fillRect(117,0,5,256)
  c.fillStyle='rgba(255,244,222,.28)'
  c.fillRect(13,0,2,256)
  c.fillRect(113,0,2,256)
 })
 belt.wrapS=belt.wrapT=T.RepeatWrapping
 belt.repeat.set(1,5)

 const fingerScreen=mk(256,220,c=>{
  const g=c.createLinearGradient(0,0,0,220)
  g.addColorStop(0,'#0e1724')
  g.addColorStop(1,'#09101a')
  c.fillStyle=g;c.fillRect(0,0,256,220)

  // Top iKun Kemu3 header strip
  c.fillStyle='#ff5517';c.fillRect(0,0,256,36)
  c.fillStyle='#fff4de';c.font='900 18px "Microsoft YaHei",sans-serif'
  c.textAlign='left';c.fillText('iKun 科三终端',14,25)
  c.textAlign='right';c.font='700 13px Arial,sans-serif'
  c.fillText('ID SCAN',242,24)

  // Optical sensor frame
  c.strokeStyle='rgba(255,244,222,.32)';c.lineWidth=3
  c.strokeRect(30,52,196,136)
  // Corner accents
  c.strokeStyle='#ff5517';c.lineWidth=5
  for(const [x,y,dx,dy] of [[28,50,22,22],[228,50,-22,22],[28,190,22,-22],[228,190,-22,-22]]){
   c.beginPath();c.moveTo(x+dx,y);c.lineTo(x,y);c.lineTo(x,y+dy);c.stroke()
  }

  // Stylized optical fingerprint arcs
  c.save();c.translate(128,122)
  c.strokeStyle='#7ee8ff';c.lineWidth=3.4;c.lineCap='round'
  for(let r=12;r<=52;r+=9.5){
   c.beginPath()
   c.ellipse(0,0,r*.78,r*1.04,0,-PI*.82,PI*.76)
   c.stroke()
  }
  c.restore()

  c.fillStyle='rgba(255,244,222,.82)';c.textAlign='center'
  c.font='700 16px "Microsoft YaHei",sans-serif'
  c.fillText('指纹验证 · FINGER',128,210)
 })

 const confirmCap=mk(256,112,c=>{
  const g=c.createLinearGradient(0,0,0,112)
  g.addColorStop(0,'#ff6b2c');g.addColorStop(1,'#e2460d')
  c.fillStyle=g;c.fillRect(0,0,256,112)
  c.strokeStyle='#fff4de';c.lineWidth=5
  c.strokeRect(8,8,240,96)
  // Mic / voice wave icon on left
  c.fillStyle='#fff4de'
  c.beginPath()
  c.arc(39,37,9,PI,0)
  c.arc(39,53,9,0,PI)
  c.closePath()
  c.fill()
  c.strokeStyle='#fff4de';c.lineWidth=4.5
  c.beginPath();c.arc(39,54,16,.15*PI,.85*PI);c.stroke()
  c.beginPath();c.moveTo(39,70);c.lineTo(39,82);c.moveTo(28,82);c.lineTo(50,82);c.stroke()
  // Label
  c.textAlign='left';c.fillStyle='#fff4de'
  c.font='900 34px "Microsoft YaHei",sans-serif'
  c.fillText('语音确认',76,56)
  c.font='800 18px Arial,sans-serif'
  c.fillStyle='rgba(255,244,222,.9)'
  c.fillText('CONFIRM · OK',78,86)
 })

 const lightsDial=mk(256,256,c=>{
  c.fillStyle='#141820';c.fillRect(0,0,256,256)
  c.strokeStyle='rgba(255,244,222,.22)';c.lineWidth=4
  c.beginPath();c.arc(128,128,116,0,PI*2);c.stroke()
  // '0' at top (angle -PI/2)
  c.fillStyle='#fff4de';c.font='800 34px Arial,sans-serif';c.textAlign='center'
  c.fillText('0',128,46)
  // Position light symbol (~42 deg right)
  c.save();c.translate(186,70);c.strokeStyle='#7ee8b2';c.lineWidth=4
  c.beginPath();c.arc(-8,0,9,PI*.5,PI*1.5);c.stroke()
  c.beginPath();c.arc(8,0,9,-PI*.5,PI*.5);c.stroke()
  for(const dy of [-7,0,7]){
   c.beginPath();c.moveTo(-22,dy);c.lineTo(-16,dy);c.moveTo(16,dy);c.lineTo(22,dy);c.stroke()
  }
  c.restore()
  // Low beam headlamp symbol (~84 deg right)
  c.save();c.translate(212,130);c.strokeStyle='#ffb976';c.lineWidth=4.5
  c.beginPath();c.arc(-4,0,12,-PI*.5,PI*.5);c.closePath();c.stroke()
  for(const dy of [-8,0,8]){
   c.beginPath();c.moveTo(-14,dy);c.lineTo(-27,dy+5);c.stroke()
  }
  c.restore()
 })

 const arrowLeft=mk(128,128,c=>{
  c.fillStyle='#161a22';c.fillRect(0,0,128,128)
  c.fillStyle='#fff4de'
  c.beginPath();c.moveTo(22,64);c.lineTo(74,26);c.lineTo(74,48);c.lineTo(106,48);c.lineTo(106,80);c.lineTo(74,80);c.lineTo(74,102);c.closePath();c.fill()
 })

 const arrowRight=mk(128,128,c=>{
  c.fillStyle='#161a22';c.fillRect(0,0,128,128)
  c.fillStyle='#fff4de'
  c.beginPath();c.moveTo(106,64);c.lineTo(54,26);c.lineTo(54,48);c.lineTo(22,48);c.lineTo(22,80);c.lineTo(54,80);c.lineTo(54,102);c.closePath();c.fill()
 })

 const beamIcon=mk(128,128,c=>{
  c.fillStyle='#161a22';c.fillRect(0,0,128,128)
  c.strokeStyle='#fff4de';c.lineWidth=7;c.lineCap='round'
  c.beginPath();c.arc(74,64,26,-PI*.5,PI*.5);c.closePath();c.stroke()
  for(const y of [44,64,84]){
   c.beginPath();c.moveTo(46,y);c.lineTo(18,y);c.stroke()
  }
 })

 const ignitionFace=mk(256,256,c=>{
  const g=c.createRadialGradient(128,128,14,128,128,124)
  g.addColorStop(0,'#2c333f');g.addColorStop(.82,'#191e27');g.addColorStop(1,'#0d1016')
  c.fillStyle=g;c.beginPath();c.arc(128,128,126,0,PI*2);c.fill()
  c.strokeStyle='rgba(255,244,222,.35)';c.lineWidth=5
  c.beginPath();c.arc(128,128,108,0,PI*2);c.stroke()
  // Power symbol
  c.strokeStyle='#fff4de';c.lineWidth=8;c.lineCap='round'
  c.beginPath();c.arc(128,74,20,-PI*.24,PI*1.24);c.stroke()
  c.beginPath();c.moveTo(128,46);c.lineTo(128,72);c.stroke()
  // Text
  c.fillStyle='#fff4de';c.textAlign='center'
  c.font='800 28px Arial,sans-serif';c.fillText('START',128,144)
  c.font='700 22px Arial,sans-serif';c.fillStyle='rgba(255,244,222,.78)';c.fillText('STOP',128,176)
  c.font='700 20px "Microsoft YaHei",sans-serif';c.fillStyle='#ff8a56';c.fillText('一键启动',128,210)
 })

 const hazardFace=mk(192,128,c=>{
  const g=c.createLinearGradient(0,0,0,128)
  g.addColorStop(0,'#cc1f17');g.addColorStop(1,'#8a120d')
  c.fillStyle=g;c.fillRect(0,0,192,128)
  c.strokeStyle='#fff4de';c.lineWidth=8;c.lineJoin='round'
  c.beginPath();c.moveTo(96,20);c.lineTo(154,108);c.lineTo(38,108);c.closePath();c.stroke()
  c.lineWidth=5
  c.beginPath();c.moveTo(96,44);c.lineTo(132,96);c.lineTo(60,96);c.closePath();c.stroke()
 })

 const mirrorGlass=mk(256,96,c=>{
  const g=c.createLinearGradient(0,0,0,96)
  g.addColorStop(0,'#46586e')
  g.addColorStop(.45,'#263242')
  g.addColorStop(.52,'#19202b')
  g.addColorStop(1,'#10151e')
  c.fillStyle=g;c.fillRect(0,0,256,96)
  // Soft diagonal anti-glare reflection sheen
  const s=c.createLinearGradient(30,0,210,96)
  s.addColorStop(0,'rgba(255,244,222,0)')
  s.addColorStop(.48,'rgba(255,244,222,.16)')
  s.addColorStop(.56,'rgba(255,244,222,.03)')
  s.addColorStop(1,'rgba(255,244,222,0)')
  c.fillStyle=s;c.fillRect(0,0,256,96)
 })

 const hornTab=mk(128,64,c=>{
  c.fillStyle='#181c24';c.fillRect(0,0,128,64)
  c.fillStyle='#fff4de'
  c.beginPath();c.moveTo(26,30);c.lineTo(56,28);c.lineTo(94,14);c.lineTo(94,50);c.lineTo(56,36);c.lineTo(26,34);c.closePath();c.fill()
  c.strokeStyle='#ff5517';c.lineWidth=4.5;c.lineCap='round'
  c.beginPath();c.arc(98,32,12,-PI*.32,PI*.32);c.stroke()
 })

 const parkJewel=mk(128,128,c=>{
  c.fillStyle='#171b22';c.fillRect(0,0,128,128)
  c.strokeStyle='#fff4de';c.lineWidth=7
  c.beginPath();c.arc(64,64,42,0,PI*2);c.stroke()
  c.fillStyle='#fff4de';c.textAlign='center';c.font='900 56px Arial,sans-serif'
  c.fillText('P',64,84)
 })

 return {
  leather,belt,fingerScreen,confirmCap,lightsDial,
  arrowLeft,arrowRight,beamIcon,ignitionFace,hazardFace,
  mirrorGlass,hornTab,parkJewel
 }
}

export function roadControls({cockpit,tex,cam,canvas,body,act,getLang}){
 const texFn=typeof tex==='function'?tex:makeTexFallback
 const textures=createTextures(texFn)
 const hud=createHud()

 const controlsRoot=new T.Group()
 controlsRoot.name='kemu3_road_controls'
 controlsRoot.visible=false
 cockpit.add(controlsRoot)

 // Shared base PBR materials (non-emissive static structural elements)
 const matLeather=new T.MeshStandardMaterial({
  color:0x323744,map:textures.leather,bumpMap:textures.leather,bumpScale:.0014,
  roughness:.82,metalness:.06,envMapIntensity:.45
 })
 const matCharcoal=new T.MeshStandardMaterial({
  color:COL.charcoal,roughness:.72,metalness:.1,envMapIntensity:.5
 })
 const matSatin=new T.MeshStandardMaterial({
  color:COL.satin,roughness:.30,metalness:.74,envMapIntensity:.85
 })
 const matChrome=new T.MeshStandardMaterial({
  color:COL.chrome,roughness:.20,metalness:.88,envMapIntensity:.95
 })
 const matPiano=new T.MeshPhysicalMaterial({
  color:COL.piano,roughness:.18,metalness:.14,clearcoat:.88,clearcoatRoughness:.12,envMapIntensity:.8
 })
 const matOrangeTrim=new T.MeshStandardMaterial({
  color:COL.orange,roughness:.35,metalness:.16,emissive:COL.orange,emissiveIntensity:.14,envMapIntensity:.55
 })
 const hitMat=new T.MeshBasicMaterial({visible:false,side:T.DoubleSide})

 // Helper: cloneable interactive material with highlight metadata
 const makeGlowMat=(opts)=>{
  const m=new T.MeshStandardMaterial(opts)
  m.userData.baseCol=m.emissive.clone()
  m.userData.baseInt=m.emissiveIntensity||0
  return m
 }

 const makeHaloMat=()=>new T.MeshBasicMaterial({
  color:COL.orange,transparent:true,opacity:0,
  depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending
 })

 // Grounded non-interactive interior architecture so controls sit on real car structure
 {
  const mounts=new T.Group()
  controlsRoot.add(mounts)

  // Center console bridge rising cleanly beneath existing HVAC knobs (z=-0.49, y_min=0.507)
  const frontSlope=new T.Mesh(makeRoundedBox(.242,.18,.22,.024),matLeather)
  frontSlope.position.set(.055,.52,-.36)
  frontSlope.rotation.x=-.46
  mounts.add(frontSlope)

  const tunnelDeck=new T.Mesh(makeRoundedBox(.252,.22,.56,.032),matLeather)
  tunnelDeck.position.set(.055,.545,-.01)
  mounts.add(tunnelDeck)

  // Satin trim rails framing top edges of center console
  for(const s of [-1,1]){
   const rail=new T.Mesh(makeRoundedBox(.012,.014,.50,.004),matSatin)
   rail.position.set(.055+s*.118,.654,-.02)
   mounts.add(rail)
  }
  // Subtle iKun orange console accent stitch bar
  const accent=new T.Mesh(makeRoundedBox(.18,.006,.012,.002),matOrangeTrim)
  accent.position.set(.055,.658,-.29)
  mounts.add(accent)

  // Steering column shroud linking stalks cleanly into dash
  const shroud=new T.Mesh(new T.CylinderGeometry(.056,.064,.16,20),matCharcoal)
  shroud.rotation.x=PI/2-.22
  shroud.position.set(-.365,.788,-.52)
  mounts.add(shroud)

  // Left B-pillar interior trim backing for seatbelt anchor (matches sedan.js exterior B-pillar)
  const bPillar=new T.Mesh(makeRoundedBox(.036,.78,.115,.014),matCharcoal)
  bPillar.position.set(-.768,1.01,.088)
  bPillar.rotation.set(.10,0,-.09)
  mounts.add(bPillar)
 }

 const controlsById=new Map()
 const controlsList=[]
 const hitTargets=[]

 const addHit=(parent,id,geo,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
  const m=new T.Mesh(geo,hitMat)
  m.position.set(x,y,z)
  m.rotation.set(rx,ry,rz)
  m.userData.rcId=id
  parent.add(m)
  hitTargets.push(m)
  return m
 }

 const registerControl=(spec)=>{
  if(spec.halo)spec.haloBaseScale=spec.halo.scale.clone()
  controlsById.set(spec.id,spec)
  controlsList.push(spec)
 }

 const tmpColor=new T.Color()
 const tmpColorA=new T.Color()
 const tmpColorB=new T.Color()
 const applyHighlight=(ctrl,anim,extraColor=null,extraInt=0)=>{
  const {focused,requested,now,press}=anim
  const pulse=.5+.5*sin(now*.0072)
  const reqInt=requested?(focused?.34:.18+.22*pulse):0
  const focInt=focused?.42:0
  const prsInt=press*.55
  const total=max(focInt,reqInt)+prsInt

  for(const m of ctrl.glowMats){
   const bCol=m.userData.baseCol
   const bInt=m.userData.baseInt
   tmpColor.copy(bCol)
   if(extraColor!=null&&extraInt>0){
    tmpColorA.setHex(extraColor)
    tmpColor.lerp(tmpColorA,clamp(extraInt,0,1))
   }
   if(total>.001){
    tmpColorB.setHex(press>.25?COL.cream:COL.orange)
    tmpColor.lerp(tmpColorB,clamp(total*.85,0,.88))
    m.emissive.copy(tmpColor)
    m.emissiveIntensity=bInt+extraInt+total*.85
   }else{
    m.emissive.copy(tmpColor)
    m.emissiveIntensity=bInt+extraInt
   }
  }

  if(ctrl.halo){
   const hm=ctrl.halo.material
   const base=ctrl.haloBaseScale
   if(focused){
    hm.color.setHex(press>.2?COL.cream:COL.orange)
    hm.opacity=.72+.22*pulse
    ctrl.halo.visible=true
    const s=1+.04*pulse+press*.08
    ctrl.halo.scale.copy(base).multiplyScalar(s)
   }else if(requested){
    hm.color.setHex(COL.orange)
    hm.opacity=.28+.44*pulse
    ctrl.halo.visible=true
    ctrl.halo.scale.copy(base).multiplyScalar(1+.08*pulse)
   }else{
    hm.opacity=0
    ctrl.halo.visible=false
   }
  }
 }

 const lerp=(cur,tgt,speed,dt,snap)=>{
  if(snap)return tgt
  const a=1-Math.exp(-speed*dt)
  const v=cur+(tgt-cur)*a
  return abs(v-tgt)<.0015?tgt:v
 }

 // ---------------------------------------------------------------------------
 // 1. BELT — Left B-pillar D-ring, woven strap, metallic tongue & center buckle
 // ---------------------------------------------------------------------------
 {
  const root=new T.Group()
  controlsRoot.add(root)
  const focusAnchor=new T.Object3D()
  focusAnchor.position.set(-.732,1.015,.085)
  root.add(focusAnchor)

  const matWeb=makeGlowMat({
   color:0xd8dce4,map:textures.belt,roughness:.84,metalness:.04,envMapIntensity:.4
  })
  const matTongue=makeGlowMat({
   color:COL.chrome,roughness:.22,metalness:.88,envMapIntensity:.9
  })
  const matGrip=makeGlowMat({
   color:COL.charcoal,roughness:.58,metalness:.14,envMapIntensity:.5
  })
  const matBuckleBtn=makeGlowMat({
   color:0xd62418,roughness:.36,metalness:.1,emissive:0x550805,emissiveIntensity:.35,envMapIntensity:.5
  })
  const matLed=new T.MeshBasicMaterial({color:COL.amber})

  // Upper B-pillar chrome D-ring loop
  const dRingMount=new T.Mesh(makeRoundedBox(.026,.068,.044,.006),matCharcoal)
  dRingMount.position.set(-.752,1.225,.108)
  root.add(dRingMount)
  const dLoop=new T.Mesh(new T.TorusGeometry(.024,.005,10,20),matChrome)
  dLoop.position.set(-.738,1.205,.104)
  dLoop.rotation.y=PI/2
  root.add(dLoop)
  const bLed=new T.Mesh(makeRoundedBox(.008,.024,.014,.002),matLed)
  bLed.position.set(-.737,1.228,.108)
  root.add(bLed)

  // Unfastened vertical hanging strap + prominent waiting latch tongue
  const hangGroup=new T.Group()
  root.add(hangGroup)
  const hangStrap=new T.Mesh(new T.BoxGeometry(.006,.60,.048),matWeb)
  hangStrap.position.set(-.744,.905,.076)
  hangStrap.rotation.x=-.08
  hangGroup.add(hangStrap)

  const hangTongue=new T.Group()
  hangTongue.position.set(-.732,1.015,.085)
  hangGroup.add(hangTongue)
  const gripBody=new T.Mesh(makeRoundedBox(.018,.062,.056,.005),matGrip)
  hangTongue.add(gripBody)
  const orangeStripe=new T.Mesh(makeRoundedBox(.020,.010,.052,.002),matOrangeTrim)
  orangeStripe.position.y=.018
  hangTongue.add(orangeStripe)
  const steelBlade=new T.Mesh(makeRoundedBox(.005,.046,.028,.002),matTongue)
  steelBlade.position.set(.008,-.042,0)
  hangTongue.add(steelBlade)

  // Fastened diagonal woven ribbon curving through B-pillar anchor & safely below driver eye to right buckle
  const fastGroup=new T.Group()
  root.add(fastGroup)
  const curve=new T.CatmullRomCurve3([
   new T.Vector3(-.738,1.195,.102),
   new T.Vector3(-.708,1.015,.092),
   new T.Vector3(-.420,.775,.062),
   new T.Vector3(-.076,.688,.020)
  ])
  const beltPts=curve.getPoints(22)
  const rVerts=[],rUvs=[],rIdx=[]
  for(let i=0;i<beltPts.length;i++){
   const p=beltPts[i]
   rVerts.push(p.x-.010,p.y+.021,p.z+.006,p.x+.010,p.y-.021,p.z-.006)
   const v=i/(beltPts.length-1)*4.5
   rUvs.push(0,v,1,v)
   if(i>0){
    const a=(i-1)*2
    rIdx.push(a,a+1,a+2,a+2,a+1,a+3)
   }
  }
  const ribbonGeo=new T.BufferGeometry()
  ribbonGeo.setAttribute('position',new T.Float32BufferAttribute(rVerts,3))
  ribbonGeo.setAttribute('uv',new T.Float32BufferAttribute(rUvs,2))
  ribbonGeo.setIndex(rIdx)
  ribbonGeo.computeVertexNormals()
  const matRibbon=matWeb.clone()
  matRibbon.side=T.DoubleSide
  matRibbon.userData={baseCol:matRibbon.emissive.clone(),baseInt:0}
  const fastStrap=new T.Mesh(ribbonGeo,matRibbon)
  fastGroup.add(fastStrap)

  // Center-console red-button buckle receiver (driver flank of center console)
  const buckleGrp=new T.Group()
  buckleGrp.position.set(-.076,.675,.020)
  buckleGrp.rotation.set(.18,0,.16)
  root.add(buckleGrp)
  const buckleBody=new T.Mesh(makeRoundedBox(.036,.078,.052,.007),matGrip)
  buckleGrp.add(buckleBody)
  const buckleBtn=new T.Mesh(makeRoundedBox(.026,.022,.038,.004),matBuckleBtn)
  buckleBtn.position.set(0,.036,0)
  buckleGrp.add(buckleBtn)
  const buckledBlade=new T.Mesh(makeRoundedBox(.014,.034,.044,.003),matTongue)
  buckledBlade.position.set(-.002,.054,0)
  buckleGrp.add(buckledBlade)

  const halo=new T.Mesh(new T.RingGeometry(.044,.054,28),makeHaloMat())
  halo.position.set(-.718,1.015,.085)
  halo.rotation.y=PI/2
  root.add(halo)

  // Generous hit proxies on BOTH B-pillar tongue/strap AND right-side buckle
  addHit(root,'belt',new T.BoxGeometry(.09,.24,.14),-.732,1.015,.085)
  addHit(root,'belt',new T.BoxGeometry(.10,.14,.12),-.076,.695,.020)

  let animVal=0
  const ctrl={
   id:'belt',root,focusAnchor,halo,
   glowMats:[matWeb,matRibbon,matTongue,matGrip,matBuckleBtn],
   apply(st,anim){
    const on=Boolean(st.belt)
    animVal=lerp(animVal,on?1:0,14,anim.dt,anim.snap)
    hangGroup.visible=animVal<.5
    fastGroup.visible=animVal>=.5
    buckledBlade.visible=animVal>=.5
    hangTongue.position.x=-.732+animVal*.08+anim.press*.02
    buckleBtn.position.y=.036-anim.press*.006
    matLed.color.setHex(on?COL.emerald:COL.amber)
    applyHighlight(ctrl,anim,on?COL.emerald:null,on?.08:0)
   }
  }
  registerControl(ctrl)
 }

 // ---------------------------------------------------------------------------
 // 2. SEAT — Sculpted 3D seat-profile power adjuster on upper left door card
 // ---------------------------------------------------------------------------
 {
  const root=new T.Group()
  root.position.set(-.768,.862,-.105)
  root.rotation.y=PI/2
  controlsRoot.add(root)
  const focusAnchor=new T.Object3D()
  focusAnchor.position.set(0,0,.022)
  root.add(focusAnchor)

  const matPod=makeGlowMat({color:COL.piano,roughness:.28,metalness:.2,envMapIntensity:.7})
  const matSwitch=makeGlowMat({color:COL.chrome,roughness:.24,metalness:.86,envMapIntensity:.92})
  const matLed=new T.MeshBasicMaterial({color:COL.amber})

  const housing=new T.Mesh(makeRoundedBox(.116,.064,.018,.006),matPod)
  root.add(housing)
  const trimRim=new T.Mesh(makeRoundedBox(.122,.070,.010,.007),matSatin)
  trimRim.position.z=-.003
  root.add(trimRim)

  // Miniature 3D seat cushion bar (slides fore/aft)
  const seatUnit=new T.Group()
  seatUnit.position.set(.008,-.010,.014)
  root.add(seatUnit)
  const cushion=new T.Mesh(makeRoundedBox(.052,.014,.014,.004),matSwitch)
  seatUnit.add(cushion)
  // Miniature 3D reclining backrest paddle
  const backPivot=new T.Group()
  backPivot.position.set(-.022,.004,0)
  seatUnit.add(backPivot)
  const backrest=new T.Mesh(makeRoundedBox(.014,.040,.014,.004),matSwitch)
  backrest.position.set(-.004,.018,0)
  backPivot.add(backrest)
  // Headrest nub
  const headrest=new T.Mesh(makeRoundedBox(.012,.010,.013,.003),matOrangeTrim)
  headrest.position.set(-.005,.041,0)
  backPivot.add(headrest)

  // 3-dot memory LED bar on forward end
  const ledBar=new T.Mesh(makeRoundedBox(.006,.028,.006,.002),matLed)
  ledBar.position.set(.046,0,.010)
  root.add(ledBar)

  const halo=new T.Mesh(new T.RingGeometry(.052,.062,32),makeHaloMat())
  halo.position.z=.014
  halo.scale.set(1.2,.76,1)
  root.add(halo)

  addHit(root,'seat',new T.BoxGeometry(.14,.095,.055),0,0,.018)

  let animVal=0
  const ctrl={
   id:'seat',root,focusAnchor,halo,
   glowMats:[matPod,matSwitch],
   apply(st,anim){
    const on=Boolean(st.seat)
    animVal=lerp(animVal,on?1:0,14,anim.dt,anim.snap)
    seatUnit.position.x=.002+animVal*.012+anim.press*.004
    backPivot.rotation.z=.36-animVal*.30-anim.press*.08
    matLed.color.setHex(on?COL.emerald:COL.amber)
    applyHighlight(ctrl,anim,on?COL.emerald:null,on?.06:0)
   }
  }
  registerControl(ctrl)
 }

 // ---------------------------------------------------------------------------
 // 3. DOOR — Left door interior pull handle & lock latch
 // ---------------------------------------------------------------------------
 {
  const root=new T.Group()
  root.position.set(-.754,.732,-.316)
  root.rotation.y=PI/2
  controlsRoot.add(root)
  const focusAnchor=new T.Object3D()
  focusAnchor.position.set(0,0,.022)
  root.add(focusAnchor)

  const matSurround=makeGlowMat({color:COL.piano,roughness:.26,metalness:.18,envMapIntensity:.72})
  const matLever=makeGlowMat({color:COL.chrome,roughness:.20,metalness:.90,envMapIntensity:.95})
  const matLockLed=new T.MeshBasicMaterial({color:COL.emerald})

  // Flush surround frame over sedan.js door recess
  const surround=new T.Mesh(makeRoundedBox(.248,.066,.016,.008),matSurround)
  root.add(surround)

  // Hinged chrome pull lever (pivots inward from forward hinge at +x in rotated frame)
  const leverPivot=new T.Group()
  leverPivot.position.set(.075,0,.012)
  root.add(leverPivot)
  const leverArm=new T.Mesh(makeRoundedBox(.148,.024,.016,.006),matLever)
  leverArm.position.set(-.072,0,.008)
  leverPivot.add(leverArm)
  const leverTip=new T.Mesh(makeRoundedBox(.018,.026,.022,.005),matOrangeTrim)
  leverTip.position.set(-.138,0,.012)
  leverPivot.add(leverTip)

  // Lock rocker tab on forward side
  const lockTab=new T.Mesh(makeRoundedBox(.026,.030,.014,.004),matCharcoal)
  lockTab.position.set(.102,0,.010)
  root.add(lockTab)
  const lockLed=new T.Mesh(makeRoundedBox(.010,.016,.008,.002),matLockLed)
  lockLed.position.set(.102,0,.016)
  root.add(lockLed)

  const halo=new T.Mesh(new T.RingGeometry(.064,.074,32),makeHaloMat())
  halo.position.z=.018
  halo.scale.set(1.85,.62,1)
  root.add(halo)

  addHit(root,'door',new T.BoxGeometry(.27,.095,.068),0,0,.022)

  let pullVal=0
  const ctrl={
   id:'door',root,focusAnchor,halo,
   glowMats:[matSurround,matLever],
   apply(st,anim){
    const ajar=st.door===false
    const tgt=ajar?.45:0
    pullVal=lerp(pullVal,tgt,16,anim.dt,anim.snap)
    leverPivot.rotation.y=pullVal+anim.press*.42
    matLockLed.color.setHex(ajar?COL.crimson:(anim.recent||st.door===true?COL.emerald:COL.amber))
    applyHighlight(ctrl,anim,ajar?COL.crimson:null,ajar?.25:0)
   }
  }
  registerControl(ctrl)
 }

 // ---------------------------------------------------------------------------
 // 4 & 5. FINGER + CONFIRM — Kemu3 Verification Terminal above left air vent
 // ---------------------------------------------------------------------------
 {
  const termBase=new T.Group()
  termBase.position.set(-.698,.984,-.526)
  termBase.rotation.set(-.14,.36,0,'YXZ')
  controlsRoot.add(termBase)

  // Grounded curved neck mounting onto upper dash top (y=0.938, z=-0.60)
  const neck=new T.Mesh(makeRoundedBox(.044,.044,.082,.008),matCharcoal)
  neck.position.set(0,-.056,-.042)
  neck.rotation.x=.32
  termBase.add(neck)
  const foot=new T.Mesh(new T.CylinderGeometry(.026,.032,.014,18),matSatin)
  foot.position.set(0,-.074,-.074)
  termBase.add(foot)

  // Sleek slim iKun Kemu3 terminal casing
  const bodyMesh=new T.Mesh(makeRoundedBox(.118,.154,.022,.008),matPiano)
  termBase.add(bodyMesh)
  for(const s of [-1,1]){
   const sideBar=new T.Mesh(makeRoundedBox(.005,.136,.024,.002),matOrangeTrim)
   sideBar.position.set(s*.059,0,0)
   termBase.add(sideBar)
  }

  // --- 4. FINGER (upper optical fingerprint verification scanner) ---
  const fGroup=new T.Group()
  fGroup.position.set(0,.034,.011)
  termBase.add(fGroup)
  const fAnchor=new T.Object3D()
  fAnchor.position.set(0,0,.008)
  fGroup.add(fAnchor)

  const matFScreen=makeGlowMat({
   color:0xffffff,map:textures.fingerScreen,emissiveMap:textures.fingerScreen,
   emissive:0xdcf6ff,emissiveIntensity:.55,roughness:.18,metalness:.08,envMapIntensity:.6
  })
  const fScreen=new T.Mesh(new T.PlaneGeometry(.098,.076),matFScreen)
  fScreen.position.z=.002
  fGroup.add(fScreen)

  const matScanBar=new T.MeshBasicMaterial({
   color:0x5ce8ff,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false
  })
  const scanBar=new T.Mesh(new T.PlaneGeometry(.078,.005),matScanBar)
  scanBar.position.z=.004
  fGroup.add(scanBar)

  const matFLed=new T.MeshBasicMaterial({color:COL.amber})
  const fLed=new T.Mesh(makeRoundedBox(.036,.005,.004,.001),matFLed)
  fLed.position.set(0,.042,.002)
  fGroup.add(fLed)

  const fHalo=new T.Mesh(new T.RingGeometry(.044,.052,32),makeHaloMat())
  fHalo.position.z=.006
  fHalo.scale.set(1.22,.96,1)
  fGroup.add(fHalo)

  addHit(fGroup,'finger',new T.BoxGeometry(.124,.086,.042),0,.002,.008)

  const fCtrl={
   id:'finger',root:fGroup,focusAnchor:fAnchor,halo:fHalo,
   glowMats:[matFScreen],
   apply(st,anim){
    const ok=Boolean(st.finger||anim.recent)
    const activeScan=anim.focused||anim.requested||anim.press>.05
    if(activeScan){
     matScanBar.opacity=ok?.65:.75
     matScanBar.color.setHex(ok?COL.emerald:0x5ce8ff)
     scanBar.position.y=sin(anim.now*.0065)*.022
    }else{
     matScanBar.opacity=0
    }
    matFLed.color.setHex(ok?COL.emerald:(anim.requested?COL.orange:COL.amber))
    applyHighlight(fCtrl,anim,ok?COL.emerald:null,ok?.22:0)
   }
  }
  registerControl(fCtrl)

  // --- 5. CONFIRM (lower tactile physical voice-confirm button on terminal) ---
  const cGroup=new T.Group()
  cGroup.position.set(0,-.042,.011)
  termBase.add(cGroup)
  const cAnchor=new T.Object3D()
  cAnchor.position.set(0,0,.014)
  cGroup.add(cAnchor)

  const matCBezel=makeGlowMat({color:COL.satin,roughness:.32,metalness:.7,envMapIntensity:.8})
  const matCKey=makeGlowMat({
   color:0xffffff,map:textures.confirmCap,emissiveMap:textures.confirmCap,
   emissive:0xff9866,emissiveIntensity:.38,roughness:.34,metalness:.08,envMapIntensity:.5
  })
  const cBezel=new T.Mesh(makeRoundedBox(.100,.048,.010,.005),matCBezel)
  cGroup.add(cBezel)
  const cKey=new T.Mesh(makeRoundedBox(.090,.038,.015,.004),matCKey)
  cKey.position.z=.009
  cGroup.add(cKey)

  const cHalo=new T.Mesh(new T.RingGeometry(.034,.042,32),makeHaloMat())
  cHalo.position.z=.018
  cHalo.scale.set(1.52,.78,1)
  cGroup.add(cHalo)

  addHit(cGroup,'confirm',new T.BoxGeometry(.124,.062,.046),0,-.002,.012)

  const cCtrl={
   id:'confirm',root:cGroup,focusAnchor:cAnchor,halo:cHalo,
   glowMats:[matCBezel,matCKey],
   apply(st,anim){
    const ok=Boolean(st.confirm||anim.recent)
    cKey.position.z=.009-anim.press*.006
    applyHighlight(cCtrl,anim,ok?COL.emerald:null,ok?.32:0)
   }
  }
  registerControl(cCtrl)
 }

 // ---------------------------------------------------------------------------
 // 6. LIGHTS — Classic VW/VA3 lower-left dash rotary headlight switch
 // ---------------------------------------------------------------------------
 {
  const root=new T.Group()
  root.position.set(-.695,.725,-.538)
  root.rotation.y=.18
  controlsRoot.add(root)
  const focusAnchor=new T.Object3D()
  focusAnchor.position.set(0,0,.022)
  root.add(focusAnchor)

  const matHousing=makeGlowMat({color:COL.piano,roughness:.26,metalness:.18,envMapIntensity:.7})
  const matKnob=makeGlowMat({color:COL.charcoal,roughness:.52,metalness:.26,envMapIntensity:.65})
  const matFace=makeGlowMat({
   color:0xffffff,map:textures.lightsDial,emissiveMap:textures.lightsDial,
   emissive:0xffeed4,emissiveIntensity:.35,roughness:.45,metalness:.05
  })
  const matPointer=new T.MeshBasicMaterial({color:COL.cream})

  // Recessed circular bezel housing mounted cleanly to lower dash
  const basePlate=new T.Mesh(new T.CylinderGeometry(.044,.048,.024,28),matHousing)
  basePlate.rotation.x=PI/2
  root.add(basePlate)
  const chromeRing=new T.Mesh(new T.TorusGeometry(.042,.0032,10,32),matChrome)
  chromeRing.position.z=.012
  root.add(chromeRing)
  const dialFace=new T.Mesh(new T.CircleGeometry(.040,28),matFace)
  dialFace.position.z=.013
  root.add(dialFace)

  // Rotating tactile grip knob
  const knobPivot=new T.Group()
  knobPivot.position.z=.016
  root.add(knobPivot)
  const knobCyl=new T.Mesh(new T.CylinderGeometry(.021,.023,.018,24),matKnob)
  knobCyl.rotation.x=PI/2
  knobPivot.add(knobCyl)
  const gripFin=new T.Mesh(makeRoundedBox(.010,.038,.022,.003),matKnob)
  gripFin.position.z=.006
  knobPivot.add(gripFin)
  const gripTrim=new T.Mesh(makeRoundedBox(.0035,.018,.006,.001),matPointer)
  gripTrim.position.set(0,.010,.016)
  knobPivot.add(gripTrim)

  const halo=new T.Mesh(new T.RingGeometry(.047,.056,32),makeHaloMat())
  halo.position.z=.016
  root.add(halo)

  addHit(root,'lights',new T.CylinderGeometry(.056,.056,.055,18),0,0,.018,PI/2,0,0)

  let dialAngle=0
  const ctrl={
   id:'lights',root,focusAnchor,halo,
   glowMats:[matHousing,matKnob,matFace],
   apply(st,anim){
    const lv=parseLights(st.lights)
    const targetA=lv===0?0:(lv===1?-.74:-1.46)
    dialAngle=lerp(dialAngle,targetA,16,anim.dt,anim.snap)
    knobPivot.rotation.z=dialAngle
    knobPivot.position.z=.016-anim.press*.004
    matPointer.color.setHex(lv===2?COL.emerald:(lv===1?COL.amber:COL.cream))
    applyHighlight(ctrl,anim,lv===2?COL.emerald:(lv===1?COL.amber:null),lv?.22:0)
   }
  }
  registerControl(ctrl)
 }

 // ---------------------------------------------------------------------------
 // 7. BEAM — Upper-left steering column high/low beam toggle stalk
 // ---------------------------------------------------------------------------
 {
  const pivot=new T.Group()
  pivot.position.set(-.44,.815,-.514)
  controlsRoot.add(pivot)
  const focusAnchor=new T.Object3D()
  focusAnchor.position.set(-.170,.057,.032)
  pivot.add(focusAnchor)

  const matStalk=makeGlowMat({color:COL.charcoal,roughness:.58,metalness:.18,envMapIntensity:.55})
  const matCap=makeGlowMat({
   color:0xffffff,map:textures.beamIcon,emissiveMap:textures.beamIcon,
   emissive:0xcceeff,emissiveIntensity:.35,roughness:.36,metalness:.08
  })
  const matCollar=new T.MeshBasicMaterial({color:COL.emerald})

  // Tapered stalk shaft from column shroud to upper-left clear of steering rim
  const shaft=new T.Mesh(new T.CylinderGeometry(.008,.010,.172,14),matStalk)
  shaft.position.set(-.082,.028,.015)
  shaft.rotation.set(.18,0,PI/2-.32)
  pivot.add(shaft)

  // Sculpted cylindrical switch tip facing driver
  const tip=new T.Group()
  tip.position.set(-.170,.057,.032)
  tip.rotation.y=.24
  pivot.add(tip)
  const barrel=new T.Mesh(makeRoundedBox(.056,.028,.024,.008),matStalk)
  tip.add(barrel)
  const collar=new T.Mesh(makeRoundedBox(.007,.030,.026,.002),matCollar)
  collar.position.x=.018
  tip.add(collar)
  const face=new T.Mesh(new T.PlaneGeometry(.024,.024),matCap)
  face.position.set(-.006,0,.013)
  tip.add(face)

  const halo=new T.Mesh(new T.RingGeometry(.026,.033,28),makeHaloMat())
  halo.position.set(-.004,0,.015)
  halo.scale.set(1.4,.95,1)
  tip.add(halo)

  addHit(tip,'beam',new T.BoxGeometry(.088,.056,.056),0,0,.004)

  let throwVal=0
  const ctrl={
   id:'beam',root:pivot,focusAnchor,halo,
   glowMats:[matStalk,matCap],
   apply(st,anim){
    const bm=parseBeam(st.beam)
    const tgt=bm===1?.17:(bm===2?-.12:0)
    throwVal=lerp(throwVal,tgt,18,anim.dt,anim.snap)
    pivot.rotation.y=-throwVal+anim.press*.08
    const hi=bm===1||bm===2
    matCollar.color.setHex(hi?COL.highBlue:COL.emerald)
    applyHighlight(ctrl,anim,hi?COL.highBlue:null,hi?.45:0)
   }
  }
  registerControl(ctrl)
 }

 // ---------------------------------------------------------------------------
 // 8. LEFT — Lower-left steering column left-indicator lever (signal === 1)
 // ---------------------------------------------------------------------------
 {
  const pivot=new T.Group()
  pivot.position.set(-.44,.790,-.512)
  controlsRoot.add(pivot)
  const focusAnchor=new T.Object3D()
  focusAnchor.position.set(-.176,.006,.044)
  pivot.add(focusAnchor)

  const matStalk=makeGlowMat({color:COL.charcoal,roughness:.58,metalness:.18,envMapIntensity:.55})
  const matFace=makeGlowMat({
   color:0xffffff,map:textures.arrowLeft,emissiveMap:textures.arrowLeft,
   emissive:0xffe4c4,emissiveIntensity:.32,roughness:.36,metalness:.08
  })
  const matPip=new T.MeshBasicMaterial({color:COL.cream})

  const shaft=new T.Mesh(new T.CylinderGeometry(.008,.010,.176,14),matStalk)
  shaft.position.set(-.084,.003,.021)
  shaft.rotation.set(.24,0,PI/2-.03)
  pivot.add(shaft)

  const tip=new T.Group()
  tip.position.set(-.176,.006,.044)
  tip.rotation.y=.22
  pivot.add(tip)
  const paddle=new T.Mesh(makeRoundedBox(.060,.028,.024,.008),matStalk)
  tip.add(paddle)
  const face=new T.Mesh(new T.PlaneGeometry(.024,.024),matFace)
  face.position.set(-.006,0,.013)
  tip.add(face)
  const pip=new T.Mesh(makeRoundedBox(.007,.022,.026,.002),matPip)
  pip.position.x=-.024
  tip.add(pip)

  const halo=new T.Mesh(new T.RingGeometry(.026,.033,28),makeHaloMat())
  halo.position.set(-.004,0,.015)
  halo.scale.set(1.4,.95,1)
  tip.add(halo)

  addHit(tip,'left',new T.BoxGeometry(.092,.056,.056),0,0,.004)

  let ang=0
  const ctrl={
   id:'left',root:pivot,focusAnchor,halo,
   glowMats:[matStalk,matFace],
   apply(st,anim){
    const on=st.signal===1
    ang=lerp(ang,on?.22:0,18,anim.dt,anim.snap)
    pivot.rotation.z=ang+anim.press*.08
    const lit=on&&anim.blink
    matPip.color.setHex(lit?COL.emerald:(on?0x225a3c:COL.cream))
    applyHighlight(ctrl,anim,lit?COL.emerald:null,lit?.52:0)
   }
  }
  registerControl(ctrl)
 }

 // ---------------------------------------------------------------------------
 // 9. HORN — Coaxial steering wheel center pressure bezel & pad (non-clipping)
 // ---------------------------------------------------------------------------
 {
  // Exact steering axis in sedan.js: center (-.365,.811,-.426), rx=-.386, emblem at local z=+.055
  const root=new T.Group()
  root.position.set(-.365,.811,-.426)
  root.rotation.x=-.386
  controlsRoot.add(root)
  const focusAnchor=new T.Object3D()
  focusAnchor.position.set(0,.002,.058)
  root.add(focusAnchor)

  const padGrp=new T.Group()
  padGrp.position.set(0,.002,.056)
  root.add(padGrp)

  const matRing=makeGlowMat({color:COL.satin,roughness:.24,metalness:.84,envMapIntensity:.92})
  const matTab=makeGlowMat({
   color:0xffffff,map:textures.hornTab,emissiveMap:textures.hornTab,
   emissive:0xffd8b5,emissiveIntensity:.35,roughness:.36,metalness:.12
  })

  // Annular machined bezel framing the r=.034 steering emblem cleanly above the z<=.0515 spinning pad
  const outerRing=new T.Mesh(new T.TorusGeometry(.044,.0042,10,36),matRing)
  padGrp.add(outerRing)
  for(const s of [-1,1]){
   const gripArc=new T.Mesh(makeRoundedBox(.014,.032,.007,.003),matRing)
   gripArc.position.set(s*.048,0,0)
   padGrp.add(gripArc)
  }
  const tabPlate=new T.Mesh(makeRoundedBox(.036,.018,.006,.003),matCharcoal)
  tabPlate.position.set(0,-.045,.001)
  padGrp.add(tabPlate)
  const tabFace=new T.Mesh(new T.PlaneGeometry(.030,.015),matTab)
  tabFace.position.set(0,-.045,.0045)
  padGrp.add(tabFace)

  const halo=new T.Mesh(new T.RingGeometry(.050,.060,36),makeHaloMat())
  halo.position.z=.004
  padGrp.add(halo)

  // Generous circular hit-disc over the steering center airbag pad
  addHit(padGrp,'horn',new T.CylinderGeometry(.072,.072,.032,24),0,0,0,PI/2,0,0)

  const ctrl={
   id:'horn',root,focusAnchor,halo,
   glowMats:[matRing,matTab],
   apply(_st,anim){
    padGrp.position.z=.056-anim.press*.006
    applyHighlight(ctrl,anim,anim.press>.05?COL.orange:null,anim.press*.45)
   }
  }
  registerControl(ctrl)
 }

 // ---------------------------------------------------------------------------
 // 10. RIGHT — Right steering column right-indicator lever (signal === -1)
 // ---------------------------------------------------------------------------
 {
  const pivot=new T.Group()
  pivot.position.set(-.29,.805,-.512)
  controlsRoot.add(pivot)
  const focusAnchor=new T.Object3D()
  focusAnchor.position.set(.168,.033,.046)
  pivot.add(focusAnchor)

  const matStalk=makeGlowMat({color:COL.charcoal,roughness:.58,metalness:.18,envMapIntensity:.55})
  const matFace=makeGlowMat({
   color:0xffffff,map:textures.arrowRight,emissiveMap:textures.arrowRight,
   emissive:0xffe4c4,emissiveIntensity:.32,roughness:.36,metalness:.08
  })
  const matPip=new T.MeshBasicMaterial({color:COL.cream})

  const shaft=new T.Mesh(new T.CylinderGeometry(.008,.010,.170,14),matStalk)
  shaft.position.set(.082,.016,.022)
  shaft.rotation.set(.25,0,-PI/2+.19)
  pivot.add(shaft)

  const tip=new T.Group()
  tip.position.set(.168,.033,.046)
  tip.rotation.y=-.22
  pivot.add(tip)
  const paddle=new T.Mesh(makeRoundedBox(.060,.028,.024,.008),matStalk)
  tip.add(paddle)
  const face=new T.Mesh(new T.PlaneGeometry(.024,.024),matFace)
  face.position.set(.006,0,.013)
  tip.add(face)
  const pip=new T.Mesh(makeRoundedBox(.007,.022,.026,.002),matPip)
  pip.position.x=.024
  tip.add(pip)

  const halo=new T.Mesh(new T.RingGeometry(.026,.033,28),makeHaloMat())
  halo.position.set(.004,0,.015)
  halo.scale.set(1.4,.95,1)
  tip.add(halo)

  addHit(tip,'right',new T.BoxGeometry(.092,.056,.056),0,0,.004)

  let ang=0
  const ctrl={
   id:'right',root:pivot,focusAnchor,halo,
   glowMats:[matStalk,matFace],
   apply(st,anim){
    const on=st.signal===-1
    ang=lerp(ang,on?.22:0,18,anim.dt,anim.snap)
    pivot.rotation.z=ang+anim.press*.08
    const lit=on&&anim.blink
    matPip.color.setHex(lit?COL.emerald:(on?0x225a3c:COL.cream))
    applyHighlight(ctrl,anim,lit?COL.emerald:null,lit?.52:0)
   }
  }
  registerControl(ctrl)
 }

 // ---------------------------------------------------------------------------
 // 11. IGNITION — Sculpted Engine Start/Stop button right of steering column
 // ---------------------------------------------------------------------------
 {
  const root=new T.Group()
  root.position.set(-.142,.692,-.472)
  root.rotation.set(-.22,-.22,0,'YXZ')
  controlsRoot.add(root)
  const focusAnchor=new T.Object3D()
  focusAnchor.position.set(0,0,.012)
  root.add(focusAnchor)

  const matCollar=makeGlowMat({color:COL.chrome,roughness:.22,metalness:.88,envMapIntensity:.92})
  const matFace=makeGlowMat({
   color:0xffffff,map:textures.ignitionFace,emissiveMap:textures.ignitionFace,
   emissive:0xffeed4,emissiveIntensity:.32,roughness:.32,metalness:.26,envMapIntensity:.75
  })
  const matRingLed=new T.MeshBasicMaterial({color:COL.orange})

  // Mounting sleeve reaching cleanly back into dash fascia (z=-.553)
  const sleeve=new T.Mesh(new T.CylinderGeometry(.026,.030,.085,24),matCharcoal)
  sleeve.rotation.x=PI/2
  sleeve.position.z=-.042
  root.add(sleeve)

  const collar=new T.Mesh(new T.TorusGeometry(.025,.0042,10,32),matCollar)
  collar.position.z=.004
  root.add(collar)

  const ringLed=new T.Mesh(new T.TorusGeometry(.0215,.0018,8,32),matRingLed)
  ringLed.position.z=.007
  root.add(ringLed)

  const btnCap=new T.Group()
  btnCap.position.z=.006
  root.add(btnCap)
  const btnCyl=new T.Mesh(new T.CylinderGeometry(.020,.020,.009,28),matCharcoal)
  btnCyl.rotation.x=PI/2
  btnCap.add(btnCyl)
  const btnFace=new T.Mesh(new T.CircleGeometry(.0195,28),matFace)
  btnFace.position.z=.005
  btnCap.add(btnFace)

  const halo=new T.Mesh(new T.RingGeometry(.029,.036,32),makeHaloMat())
  halo.position.z=.009
  root.add(halo)

  addHit(root,'ignition',new T.CylinderGeometry(.044,.044,.048,18),0,0,.008,PI/2,0,0)

  let pressPos=0
  const ctrl={
   id:'ignition',root,focusAnchor,halo,
   glowMats:[matCollar,matFace],
   apply(st,anim){
    const running=Boolean(st.engine)
    pressPos=lerp(pressPos,running?.002:0,16,anim.dt,anim.snap)
    btnCap.position.z=.006-pressPos-anim.press*.004
    const breathe=.55+.45*sin(anim.now*.0048)
    matRingLed.color.setHex(running?COL.emerald:COL.orange)
    ringLed.scale.setScalar(running?1:(.98+.03*breathe))
    applyHighlight(ctrl,anim,running?COL.emerald:COL.orange,running?.26:.12*breathe)
   }
  }
  registerControl(ctrl)
 }

 // ---------------------------------------------------------------------------
 // 12. MIRROR — Articulated frameless interior rearview mirror on headliner
 // ---------------------------------------------------------------------------
 {
  const root=new T.Group()
  root.position.set(0,1.415,-.445)
  controlsRoot.add(root)
  const focusAnchor=new T.Object3D()
  root.add(focusAnchor)

  // Roof mount boss & curved stalk anchored cleanly to sedan.js ceiling (y=1.555)
  const roofBoss=new T.Mesh(makeRoundedBox(.044,.020,.056,.006),matCharcoal)
  roofBoss.position.set(0,.136,-.036)
  root.add(roofBoss)
  const stalk=new T.Mesh(new T.CylinderGeometry(.009,.011,.138,14),matCharcoal)
  stalk.position.set(0,.068,-.020)
  stalk.rotation.x=-.26
  root.add(stalk)
  const knuckle=new T.Mesh(new T.SphereGeometry(.014,14,12),matSatin)
  knuckle.position.set(0,.004,-.014)
  root.add(knuckle)

  // Articulated mirror head
  const head=new T.Group()
  root.add(head)

  const matShell=makeGlowMat({color:COL.piano,roughness:.24,metalness:.22,envMapIntensity:.75})
  const matGlass=makeGlowMat({
   color:0xdce8f4,map:textures.mirrorGlass,roughness:.08,metalness:.78,envMapIntensity:1.15
  })
  const matLed=new T.MeshBasicMaterial({color:COL.amber})

  const shell=new T.Mesh(makeRoundedBox(.220,.064,.020,.009),matShell)
  head.add(shell)
  const rim=new T.Mesh(makeRoundedBox(.224,.068,.010,.009),matSatin)
  rim.position.z=.002
  head.add(rim)
  const glass=new T.Mesh(new T.PlaneGeometry(.206,.052),matGlass)
  glass.position.z=.011
  head.add(glass)

  // Anti-glare flip tab under mirror
  const tab=new T.Mesh(makeRoundedBox(.032,.012,.014,.003),matCharcoal)
  tab.position.set(0,-.035,.002)
  head.add(tab)
  const led=new T.Mesh(makeRoundedBox(.012,.004,.004,.001),matLed)
  led.position.set(-.076,-.029,.010)
  head.add(led)

  const halo=new T.Mesh(new T.RingGeometry(.054,.062,36),makeHaloMat())
  halo.position.z=.014
  halo.scale.set(2.15,.68,1)
  head.add(halo)

  addHit(head,'mirror',new T.BoxGeometry(.248,.092,.058),0,0,.004)

  let yaw=-.34,pitch=.15
  const ctrl={
   id:'mirror',root,focusAnchor,halo,
   glowMats:[matShell,matGlass],
   apply(st,anim){
    const ok=Boolean(st.mirror)
    yaw=lerp(yaw,ok?-.16:-.35,14,anim.dt,anim.snap)
    pitch=lerp(pitch,ok?-.05:.15,14,anim.dt,anim.snap)
    head.rotation.set(pitch+anim.press*.06,yaw,0,'YXZ')
    tab.rotation.x=ok?.25:-.18
    matLed.color.setHex(ok?COL.emerald:COL.amber)
    applyHighlight(ctrl,anim,ok?COL.emerald:null,ok?.08:0)
   }
  }
  registerControl(ctrl)
 }

 // ---------------------------------------------------------------------------
 // 13. HAZARD — Center console red double-triangle warning flasher switch
 // ---------------------------------------------------------------------------
 {
  const root=new T.Group()
  root.position.set(.022,.788,-.482)
  controlsRoot.add(root)
  const focusAnchor=new T.Object3D()
  focusAnchor.position.set(0,0,.014)
  root.add(focusAnchor)

  const matFrame=makeGlowMat({color:COL.piano,roughness:.24,metalness:.22,envMapIntensity:.75})
  const matBtn=makeGlowMat({
   color:0xffffff,map:textures.hazardFace,emissiveMap:textures.hazardFace,
   emissive:0xff3b22,emissiveIntensity:.35,roughness:.28,metalness:.06,envMapIntensity:.6
  })

  const frame=new T.Mesh(makeRoundedBox(.062,.036,.024,.006),matFrame)
  root.add(frame)
  const chromeLip=new T.Mesh(makeRoundedBox(.066,.040,.008,.006),matSatin)
  chromeLip.position.z=.006
  root.add(chromeLip)
  const btnCap=new T.Mesh(makeRoundedBox(.050,.027,.014,.004),matBtn)
  btnCap.position.z=.012
  root.add(btnCap)

  const halo=new T.Mesh(new T.RingGeometry(.026,.033,32),makeHaloMat())
  halo.position.z=.020
  halo.scale.set(1.42,.86,1)
  root.add(halo)

  addHit(root,'hazard',new T.BoxGeometry(.088,.058,.052),0,0,.014)

  let dep=0
  const ctrl={
   id:'hazard',root,focusAnchor,halo,
   glowMats:[matFrame,matBtn],
   apply(st,anim){
    const on=Boolean(st.hazard)
    dep=lerp(dep,on?.0035:0,18,anim.dt,anim.snap)
    btnCap.position.z=.012-dep-anim.press*.003
    const flash=on&&anim.blink
    applyHighlight(ctrl,anim,flash?COL.crimson:(on?0xaa160e:null),flash?.85:(on?.25:0))
   }
  }
  registerControl(ctrl)
 }

 // ---------------------------------------------------------------------------
 // 14. PARK — Center console tunnel mechanical pull handbrake lever
 // ---------------------------------------------------------------------------
 {
  const root=new T.Group()
  root.position.set(.055,.658,-.150)
  controlsRoot.add(root)

  // Stitched pleated boot base on console deck
  const boot=new T.Mesh(makeRoundedBox(.066,.038,.126,.014),matLeather)
  boot.position.set(0,.006,-.026)
  root.add(boot)
  const bootTrim=new T.Mesh(makeRoundedBox(.074,.010,.134,.005),matSatin)
  bootTrim.position.set(0,-.006,-.026)
  root.add(bootTrim)

  // Console (P) illuminated status jewel beside handbrake
  const matJewel=makeGlowMat({
   color:0xffffff,map:textures.parkJewel,emissiveMap:textures.parkJewel,
   emissive:COL.crimson,emissiveIntensity:.18,roughness:.3,metalness:.1
  })
  const jewelBase=new T.Mesh(makeRoundedBox(.030,.008,.030,.003),matPiano)
  jewelBase.position.set(-.054,.002,-.072)
  root.add(jewelBase)
  const jewelFace=new T.Mesh(new T.PlaneGeometry(.024,.024),matJewel)
  jewelFace.rotation.x=-PI/2
  jewelFace.position.set(-.054,.007,-.072)
  root.add(jewelFace)

  // Hinged lever arm pivoting up/down
  const leverPivot=new T.Group()
  leverPivot.position.set(0,.016,0)
  root.add(leverPivot)

  const focusAnchor=new T.Object3D()
  focusAnchor.position.set(0,.028,-.122)
  leverPivot.add(focusAnchor)

  const matGrip=makeGlowMat({
   color:0x272c38,map:textures.leather,bumpMap:textures.leather,bumpScale:.0015,
   roughness:.66,metalness:.14,envMapIntensity:.55
  })
  const matBtn=makeGlowMat({color:COL.chrome,roughness:.18,metalness:.92,envMapIntensity:.95})

  const shank=new T.Mesh(makeRoundedBox(.026,.026,.085,.008),matCharcoal)
  shank.position.set(0,.012,-.038)
  leverPivot.add(shank)
  const grip=new T.Mesh(makeRoundedBox(.036,.036,.126,.013),matGrip)
  grip.position.set(0,.018,-.118)
  leverPivot.add(grip)
  const sideSeam=new T.Mesh(makeRoundedBox(.038,.006,.104,.002),matOrangeTrim)
  sideSeam.position.set(0,.018,-.118)
  leverPivot.add(sideSeam)
  const thumbBtn=new T.Mesh(new T.CylinderGeometry(.010,.010,.018,18),matBtn)
  thumbBtn.rotation.x=PI/2
  thumbBtn.position.set(0,.018,-.184)
  leverPivot.add(thumbBtn)

  const halo=new T.Mesh(new T.RingGeometry(.032,.040,32),makeHaloMat())
  halo.position.set(0,.040,-.118)
  halo.rotation.x=-PI/2
  halo.scale.set(1.0,1.75,1)
  leverPivot.add(halo)

  addHit(leverPivot,'park',new T.BoxGeometry(.095,.085,.215),0,.024,-.108)

  let liftAng=.44
  const ctrl={
   id:'park',root,focusAnchor,halo,
   glowMats:[matGrip,matBtn,matJewel],
   apply(st,anim){
    const on=Boolean(st.park)
    const tgt=on?.46:.05
    liftAng=lerp(liftAng,tgt,16,anim.dt,anim.snap)
    leverPivot.rotation.x=liftAng-anim.press*.06
    thumbBtn.position.z=-.184+anim.press*.007
    applyHighlight(ctrl,anim,on?COL.crimson:null,on?.36:0)
   }
  }
  registerControl(ctrl)
 }

 // ---------------------------------------------------------------------------
 // Raycasting, pointer tracking, cycling & HUD sync (zero per-frame allocs)
 // ---------------------------------------------------------------------------
 const raycaster=new T.Raycaster()
 raycaster.near=.02
 raycaster.far=4.0
 const ndcCenter=new T.Vector2(0,0)
 const pointerNdc=new T.Vector2()
 const tmpWorld=new T.Vector3()
 const tmpProj=new T.Vector3()
 const tmpEyeWorld=new T.Vector3()
 const tmpCamSpace=new T.Vector3()
 const tmpInvCam=new T.Matrix4()

 let active=false
 let lastTime=0
 let pointerActive=false
 let lastPointerMove=0
 let dragging=false
 let downX=0,downY=0,downId=-1
 let hoveredId=null
 let aimedId=null
 let focusedId=null
 let lockedCycleId=null
 let lockedCycleAt=0
 let lockedCycleTarget=null
 let prevCycleDist=Infinity
 let lastCycleIdx=-1
 let lastLook=0,lastTilt=0,hasPrevLook=false
 let curState={}
 let snapTimer=0

 const pressEnergy=Object.create(null)
 const lastActivated=Object.create(null)

 // Cached DOM state to avoid needless repaints
 const domCache={
  visible:false,
  cursorPtr:false,
  aimed:false,
  reqReticle:false,
  tipOpen:false,
  tipReq:false,
  tipKey:'',
  tipBadge:'',
  tipTone:'',
  tipAct:'',
  tipKbd:'',
  tipReqTxt:'',
  reqOpen:false,
  reqText:'',
  reqL:'',
  reqR:''
 }

 const isEn=()=>{
  try{
   const l=typeof getLang==='function'?getLang():'zh'
   return typeof l==='string'&&l.toLowerCase().startsWith('en')
  }catch{
   return false
  }
 }

 const updatePointerNdc=(clientX,clientY)=>{
  if(!canvas)return false
  const rect=canvas.getBoundingClientRect()
  if(rect.width<2||rect.height<2)return false
  pointerNdc.set(
   ((clientX-rect.left)/rect.width)*2-1,
   -((clientY-rect.top)/rect.height)*2+1
  )
  return true
 }

 const onPointerDown=(e)=>{
  if(!active)return
  downX=e.clientX;downY=e.clientY;downId=e.pointerId;dragging=false
  if(updatePointerNdc(e.clientX,e.clientY)){
   pointerActive=true
   lastPointerMove=performance.now()
  }
 }

 const onPointerMove=(e)=>{
  if(!active)return
  const now=performance.now()
  if(e.buttons!==0){
   if(e.pointerId===downId&&hypot(e.clientX-downX,e.clientY-downY)>5){
    dragging=true
    pointerActive=false
   }
   return
  }
  dragging=false
  if(updatePointerNdc(e.clientX,e.clientY)){
   pointerActive=true
   lastPointerMove=now
   if(lockedCycleId&&now-lockedCycleAt>160){
    lockedCycleId=null
   }
  }
 }

 const onPointerUp=(e)=>{
  if(e.pointerId===downId){
   if(dragging)pointerActive=false
   dragging=false
   downId=-1
  }
 }

 const onPointerLeave=()=>{
  pointerActive=false
  dragging=false
 }

 // On a phone the center dot alone picks the control; a tap on a part goes through pick().
 if(!touch&&canvas&&typeof canvas.addEventListener==='function'){
  canvas.addEventListener('pointerdown',onPointerDown,{passive:true})
  canvas.addEventListener('pointermove',onPointerMove,{passive:true})
  canvas.addEventListener('pointerup',onPointerUp,{passive:true})
  canvas.addEventListener('pointercancel',onPointerUp,{passive:true})
  canvas.addEventListener('pointerleave',onPointerLeave,{passive:true})
 }
 if(typeof window!=='undefined'&&typeof window.addEventListener==='function'){
  window.addEventListener('langchange',()=>{if(active)placeHud(performance.now())})
 }

 const raycastAt=(ndc)=>{
  raycaster.setFromCamera(ndc,cam)
  const hits=raycaster.intersectObjects(hitTargets,false)
  for(let i=0;i<hits.length;i++){
   const id=hits[i].object.userData.rcId
   if(id)return id
  }
  return null
 }

 const findCenterAim=()=>{
  // Phones have no Tab key to step between overlapping levers, so there the nearest one wins.
  const direct=raycastAt(ndcCenter)
  if(direct&&!touch)return direct
  // Gentle 4.2-deg center reticle aim-assist for gamepad & keyboard looking
  let bestId=null,bestDist=.078
  for(let i=0;i<controlsList.length;i++){
   const c=controlsList[i]
   c.focusAnchor.getWorldPosition(tmpWorld)
   tmpProj.copy(tmpWorld).project(cam)
   if(tmpProj.z>1||tmpProj.z<-1)continue
   const d=hypot(tmpProj.x,tmpProj.y)
   if(d<bestDist){
    bestDist=d
    bestId=c.id
   }
  }
  return bestId||direct
 }

 const syncMatrices=()=>{
  body?.updateMatrixWorld?.()
  controlsRoot.updateMatrixWorld(true)
  cam?.updateMatrixWorld?.()
 }

 const refreshFocus=()=>{
  hoveredId=pointerActive&&!dragging?raycastAt(pointerNdc):null
  aimedId=findCenterAim()
  if(hoveredId){
   focusedId=hoveredId
   lockedCycleId=null
  }else{
   // Adjacent levers can overlap in projection. Keep explicit selection until aim changes.
   focusedId=lockedCycleId||aimedId
  }
 }

 const setCanvasCursor=(ptr)=>{
  if(!canvas||domCache.cursorPtr===ptr)return
  domCache.cursorPtr=ptr
  canvas.style.cursor=ptr?'pointer':''
 }

 const placeHud=(now)=>{
  setCanvasCursor(Boolean(hoveredId&&!dragging))
  const rect=canvas?.getBoundingClientRect?.()||{left:0,top:0,right:innerWidth,bottom:innerHeight,width:innerWidth,height:innerHeight}
  const w=rect.width,h=rect.height
  if(w<2||h<2)return

  const cx=rect.left+w*.5
  const cy=rect.top+h*.5
  hud.reticle.style.left=cx.toFixed(1)+'px'
  hud.reticle.style.top=cy.toFixed(1)+'px'

  const reticleActive=Boolean(aimedId||(lockedCycleId&&!hoveredId))
  const reqId=typeof curState.requested==='string'&&controlsById.has(curState.requested)?curState.requested:''
  if(domCache.aimed!==reticleActive){
   domCache.aimed=reticleActive
   hud.reticle.classList.toggle('is-aimed',reticleActive)
  }
  const reticleReq=Boolean(reticleActive&&focusedId&&focusedId===reqId)
  if(domCache.reqReticle!==reticleReq){
   domCache.reqReticle=reticleReq
   hud.reticle.classList.toggle('is-req',reticleReq)
  }

  const en=isEn()

  // Context action tooltip
  if(focusedId&&controlsById.has(focusedId)){
   const ctrl=controlsById.get(focusedId)
   const meta=META[focusedId]
   const recent=(now-(lastActivated[focusedId]||0))<1600
   const stInfo=meta.status(curState,en,recent)
   const nameTxt=en?meta.en:meta.zh
   const actTxt=meta.action(curState,en)
   const kbdTxt=en?'Click':'左键'
   const isReq=focusedId===reqId
   const reqTxt=en?'★ Suggested next control':'★ 当前建议操作'

   if(domCache.tipKey!==nameTxt){domCache.tipKey=nameTxt;hud.tipName.textContent=nameTxt}
   if(domCache.tipBadge!==stInfo.label){domCache.tipBadge=stInfo.label;hud.tipBadge.textContent=stInfo.label}
   if(domCache.tipTone!==stInfo.tone){domCache.tipTone=stInfo.tone;hud.tipBadge.dataset.tone=stInfo.tone}
   if(domCache.tipAct!==actTxt){domCache.tipAct=actTxt;hud.tipAct.textContent=actTxt}
   if(domCache.tipKbd!==kbdTxt){domCache.tipKbd=kbdTxt;hud.kbdA.textContent=kbdTxt}
   if(domCache.tipReqTxt!==reqTxt){domCache.tipReqTxt=reqTxt;hud.tipReqTag.textContent=reqTxt}
   if(domCache.tipReq!==isReq){domCache.tipReq=isReq;hud.tip.classList.toggle('is-requested',isReq)}
   if(!domCache.tipOpen){domCache.tipOpen=true;hud.tip.classList.add('is-open')}

   // Project focused 3D anchor cleanly into canvas pixel space
   ctrl.focusAnchor.getWorldPosition(tmpWorld)
   tmpProj.copy(tmpWorld).project(cam)
   const inFront=tmpProj.z>=-1&&tmpProj.z<=1&&abs(tmpProj.x)<=1.08&&abs(tmpProj.y)<=1.08

   const tipW=hud.tip.offsetWidth||184
   const tipH=hud.tip.offsetHeight||62
   const padX=max(12,min(20,w*.022))
   const padTop=max(56,min(92,h*.135))
   const padBot=max(76,min(112,h*.165))

   let tx,ty
   if(inFront){
    const sx=rect.left+(tmpProj.x*.5+.5)*w
    const sy=rect.top+(-tmpProj.y*.5+.5)*h
    const nearCenter=hypot(sx-cx,sy-cy)<56
    tx=sx-tipW*.5
    if(nearCenter){
     // Keep center reticle & 3D control unobstructed
     ty=cy+28
     if(ty+tipH>rect.bottom-padBot)ty=cy-tipH-28
    }else{
     ty=sy-tipH-26
     if(ty<rect.top+padTop)ty=sy+26
    }
   }else{
    tx=cx-tipW*.5
    ty=cy+30
   }

   tx=clamp(tx,rect.left+padX,max(rect.left+padX,rect.right-tipW-padX))
   ty=clamp(ty,rect.top+padTop,max(rect.top+padTop,rect.bottom-tipH-padBot))
   hud.tip.style.left=tx.toFixed(1)+'px'
   hud.tip.style.top=ty.toFixed(1)+'px'
  }else if(domCache.tipOpen){
   domCache.tipOpen=false
   hud.tip.classList.remove('is-open')
  }

  // Off-screen directional edge cue for suggested control when not visible / not focused
  let showReq=false
  if(reqId&&focusedId!==reqId){
   const rCtrl=controlsById.get(reqId)
   rCtrl.focusAnchor.getWorldPosition(tmpWorld)
   tmpInvCam.copy(cam.matrixWorld).invert()
   tmpCamSpace.copy(tmpWorld).applyMatrix4(tmpInvCam)
   tmpProj.copy(tmpWorld).project(cam)

   const behind=tmpCamSpace.z>=0
   const offscreen=behind||abs(tmpProj.x)>.90||abs(tmpProj.y)>.86
   if(offscreen){
    showReq=true
    const meta=META[reqId]
    const label=en?meta.en:meta.zh
    // Direction vector in camera XY plane (works cleanly even when behind!)
    let dx=tmpCamSpace.x,dy=-tmpCamSpace.y
    const len=hypot(dx,dy)
    if(len<1e-4){dx=1;dy=0}else{dx/=len;dy/=len}

    const reqW=hud.req.offsetWidth||138
    const reqH=hud.req.offsetHeight||28
    const insetX=max(16,min(26,w*.028))
    const insetTop=max(66,min(96,h*.145))
    const insetBot=max(88,min(120,h*.175))
    const rx=max(20,w*.5-insetX-reqW*.5)
    const ry=max(20,h*.5-max(insetTop,insetBot)-reqH*.5)
    const scale=min(rx/max(abs(dx),.001),ry/max(abs(dy),.001))

    let px=cx+dx*scale-reqW*.5
    let py=cy+dy*scale-reqH*.5

    // Avoid left/right side mirror overlays (middle vertical band near screen edges)
    const nearEdge=px<rect.left+w*.24||px+reqW>rect.right-w*.24
    const mirrorTop=rect.top+h*.34,mirrorBot=rect.top+h*.68
    if(nearEdge&&py+reqH>mirrorTop&&py<mirrorBot){
     py=dy<0?mirrorTop-reqH-10:mirrorBot+10
    }

    px=clamp(px,rect.left+insetX,max(rect.left+insetX,rect.right-reqW-insetX))
    py=clamp(py,rect.top+insetTop,max(rect.top+insetTop,rect.bottom-reqH-insetBot))

    const arrL=dx<-.22?'◀':(abs(dx)<=.22&&dy<0?'▲':'')
    const arrR=dx>.22?'▶':(abs(dx)<=.22&&dy>=0?'▼':'')
    if(domCache.reqText!==label){domCache.reqText=label;hud.reqLabel.textContent=label}
    if(domCache.reqL!==arrL){domCache.reqL=arrL;hud.reqArrowL.textContent=arrL}
    if(domCache.reqR!==arrR){domCache.reqR=arrR;hud.reqArrowR.textContent=arrR}
    hud.req.style.left=px.toFixed(1)+'px'
    hud.req.style.top=py.toFixed(1)+'px'
   }
  }
  if(domCache.reqOpen!==showReq){
   domCache.reqOpen=showReq
   hud.req.classList.toggle('is-open',showReq)
  }
 }

 function hide(){
  active=false
  controlsRoot.visible=false
  hoveredId=aimedId=focusedId=lockedCycleId=null
  lockedCycleTarget=null
  prevCycleDist=Infinity
  pointerActive=false
  dragging=false
  hasPrevLook=false
  setCanvasCursor(false)
  if(domCache.visible){
   domCache.visible=false
   hud.root.style.display='none'
  }
  if(domCache.tipOpen){
   domCache.tipOpen=false
   hud.tip.classList.remove('is-open')
  }
  if(domCache.reqOpen){
   domCache.reqOpen=false
   hud.req.classList.remove('is-open')
  }
  if(domCache.aimed){
   domCache.aimed=false
   hud.reticle.classList.remove('is-aimed')
  }
 }

 function update(st){
  if(!st||st.mode!==0){
   hide()
   return
  }
  active=true
  controlsRoot.visible=true
  curState=st

  if(!domCache.visible){
   domCache.visible=true
   hud.root.style.display='block'
  }

  const now=performance.now()
  const rawDt=lastTime?(now-lastTime)*.001:.016
  lastTime=now
  const snap=rawDt>.25
  const dt=snap?1:clamp(rawDt,.001,.05)

  // Detect camera aim movement (right stick / drag / keyboard look)
  const look=Number.isFinite(st.look)?st.look:0
  const tilt=Number.isFinite(st.tilt)?st.tilt:0
  if(hasPrevLook){
   const dAim=abs(look-lastLook)+abs(tilt-lastTilt)
   if(dAim>.015&&now-lastPointerMove>140){
    pointerActive=false
   }
   if(lockedCycleId&&lockedCycleTarget){
    const dToTgt=hypot(look-lockedCycleTarget.look,tilt-lockedCycleTarget.tilt)
    const elapsed=now-lockedCycleAt
    if(dToTgt>.035&&dAim>.001){
     lockedCycleId=null
     lockedCycleTarget=null
    }
    prevCycleDist=dToTgt
   }
  }
  lastLook=look;lastTilt=tilt;hasPrevLook=true

  syncMatrices()
  refreshFocus()

  const blink=(now%820)<410
  const reqId=typeof st.requested==='string'?st.requested:''

  for(let i=0;i<controlsList.length;i++){
   const c=controlsList[i]
   const id=c.id
   let p=pressEnergy[id]||0
   if(p>0){
    p=snap?0:max(0,p-dt*5.5)
    pressEnergy[id]=p
   }
   const recent=(now-(lastActivated[id]||0))<1600
   c.apply(st,{
    dt,snap,now,blink,
    focused:focusedId===id,
    hovered:hoveredId===id,
    aimed:aimedId===id,
    requested:reqId===id,
    press:p,
    recent
   })
  }

  if(snapTimer>0&&now>=snapTimer){
   snapTimer=0
   hud.reticle.classList.remove('is-snap')
  }

  placeHud(now)
 }

 function select(at){
  if(!active)return false
  syncMatrices()
  refreshFocus()
  const id=at||focusedId
  if(!id||!controlsById.has(id))return false

  const now=performance.now()
  pressEnergy[id]=1
  lastActivated[id]=now
  hud.reticle.classList.add('is-snap')
  snapTimer=now+130

  const res=typeof act==='function'?act(id):undefined
  return res!==false
 }

 function cycle(dir=1){
  const step=dir<0?-1:1
  const n=ORDER.length
  let idx

  if(focusedId&&controlsById.has(focusedId)){
   idx=(ORDER.indexOf(focusedId)+step+n)%n
  }else if(lastCycleIdx<0&&typeof curState.requested==='string'&&controlsById.has(curState.requested)){
   idx=ORDER.indexOf(curState.requested)
  }else if(lastCycleIdx>=0){
   idx=(lastCycleIdx+step+n)%n
  }else{
   idx=step>0?0:n-1
  }

  lastCycleIdx=idx
  const id=ORDER[idx]
  const {look,tilt}=aimOf(id)

  lockedCycleId=id
  lockedCycleAt=performance.now()
  lockedCycleTarget={look,tilt}
  prevCycleDist=Infinity
  focusedId=id
  pointerActive=false

  return {look,tilt}
 }

 // Head direction that puts the center dot on a control.
 function aimOf(id){
  const ctrl=controlsById.get(id)
  syncMatrices()

  // Resolve target and driver eye in body-local space (exact even on slopes or behind eye)
  ctrl.focusAnchor.getWorldPosition(tmpWorld)
  const pLocal=body?body.worldToLocal(tmpWorld.clone()):tmpWorld.clone()

  let eLocal=DEFAULT_EYE.clone()
  if(cam&&body){
   cam.getWorldPosition(tmpEyeWorld)
   const candidate=body.worldToLocal(tmpEyeWorld.clone())
   if(candidate.x>-.72&&candidate.x<0&&candidate.y>.82&&candidate.y<1.58&&candidate.z>-.40&&candidate.z<.60){
    eLocal.copy(candidate)
   }
  }

  const dx=pLocal.x-eLocal.x
  const dy=pLocal.y-eLocal.y
  const dz=pLocal.z-eLocal.z
  const horiz=hypot(dx,dz)

  // Inverse of main.js Euler(-.137 + tilt, look, 0, 'YXZ'); full 360-deg via atan2
  const look=atan2(-dx,-dz)
  const tilt=clamp(atan2(dy,max(1e-5,horiz))+.137,-PI/2+.06,PI/2-.06)
  return {look,tilt}
 }

 // The control drawn at a point of the page, if any.
 const pick=(x,y)=>{
  if(!active||!updatePointerNdc(x,y))return null
  syncMatrices()
  return raycastAt(pointerNdc)
 }

 return {update,hide,select,cycle,pick,aimOf,get focused(){return focusedId}}
}
