// Steering slider for the training yard: a round handle on an arc, with the steering wheel turning
// under it. 540 degrees each way, right is plus. It goes back to straight when it is let go.
const {PI,abs,sign,min,max,round,sin,cos,atan2,hypot}=Math,clamp=(v,l=-1,h=1)=>max(l,min(h,v))
const FULL=540,HALF=62*PI/180,CX=176,CY=196,R=170
const FOLLOW=1300,RETURN=837,MATCH=25 // degrees per second, degrees per second, degrees
const at=(deg,r=R)=>{const t=deg/FULL*HALF;return [CX+sin(t)*r,CY-cos(t)*r]}
const f=v=>v.toFixed(2),degrees=a=>{a=round(a);return (a>0?'+':a<0?'−':'')+abs(a)+'°'}
const arc=(a,b)=>{const [x,y]=at(a),[u,v]=at(b);return `M${f(x)} ${f(y)}A${R} ${R} 0 0 ${b>a?1:0} ${f(u)} ${f(v)}`}
function scale(){
 let s=''
 for(let v=-FULL;v<=FULL;v+=30){
  const big=v%90===0,[a,b]=at(v,163),[c,d]=at(v,big?155:159)
  s+=`<path class="${big?'big':''}" d="M${f(a)} ${f(b)}L${f(c)} ${f(d)}"/>`
  if(v&&v%180===0){const [x,y]=at(v,146);s+=`<text x="${f(x)}" y="${f(y+3)}">${abs(v)}</text>`}
 }
 return s
}
// o: text(zh,en), touch, fine() - whether Shift may slow the drag down (in a manual car it is the clutch)
export function steerArc(o){
 const el=document.createElementNS('http://www.w3.org/2000/svg','svg')
 el.id='steerArc';el.setAttribute('viewBox','0 0 352 140');el.setAttribute('role','slider')
 el.setAttribute('aria-valuemin',-FULL);el.setAttribute('aria-valuemax',FULL)
 el.innerHTML=`<rect class="a-panel" x=".5" y=".5" width="351" height="139" rx="4"/><path class="a-groove" d="${arc(-FULL,FULL)}"/><path class="a-fill"/>
 <g class="a-scale">${scale()}</g>
 <g transform="translate(176 91)"><circle r="43" class="a-back"/><g class="a-wheel"><circle r="38.7"/><path d="M-11.5 1.4L-34 4.2M11.5 1.4L34 4.2M0 11.6V34.4"/><circle class="a-hub" r="11.6"/><path class="a-mark" d="M-8.7 -37.7A38.7 38.7 0 0 1 8.7 -37.7"/></g></g>
 <text class="a-angle" x="93" y="114">0°</text><text class="a-note" x="259" y="113"></text>
 <path class="a-flag" d="M0 0L-6.5 -8.1H6.5Z"/><circle class="a-knob" r="${o.touch?15:11}"/>`
 const q=s=>el.querySelector(s),fill=q('.a-fill'),wheel=q('.a-wheel'),angle=q('.a-angle'),note=q('.a-note'),flag=q('.a-flag'),knob=q('.a-knob')
 let a=0,goal=0,raw=0,last=0,hand=null,active=false,shown='',box=null
 const where=e=>{box??=el.getBoundingClientRect();return [(e.clientX-box.left)/box.width*352,(e.clientY-box.top)/box.height*140]}
 const along=(x,y)=>atan2(x-CX,max(30,CY-y))/HALF*FULL
 el.onpointerdown=e=>{
  if(hand!=null||e.button)return
  e.preventDefault();hand=e.pointerId;box=null;el.setPointerCapture(hand);active=true
  const [x,y]=where(e),[u,v]=at(a);last=along(x,y);goal=a
  // On the handle or the wheel the drag starts from here; on the arc the handle goes to the pointer.
  if(hypot(x-u,y-v)>(o.touch?26:18)&&hypot(x-CX,CY-y)>140)goal=clamp(last,-FULL,FULL)
  raw=goal
 }
 el.onpointermove=e=>{
  if(e.pointerId!==hand)return
  const p=along(...where(e)),fine=e.shiftKey&&o.fine()
  // raw may run past the end of the arc, so the handle stays under the hand on the way back.
  raw+=(p-last)*(fine?.25:1);goal=clamp(raw,-FULL,FULL);last=p
 }
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(e.pointerId===hand)hand=null}
 el.addEventListener('wheel',e=>{
  if(hand==null)return
  e.preventDefault();raw=goal=clamp(goal-sign(e.deltaY||e.deltaX)*(e.shiftKey&&o.fine()?1:5),-FULL,FULL)
 },{passive:false})
 return {
  el,
  get active(){return active},get held(){return hand!=null},
  // The wheel of the car, -1 to 1, left is plus.
  get wheel(){return -a/FULL},
  release(){hand=null;active=false},
  // other: another steering input is in use, so an arc that nobody holds gives way to it.
  step(dt,car,other){
   if(!active||hand==null&&other){active=false;a=-car*FULL;return}
   const to=hand!=null?goal:0,gap=to-a,v=hand!=null?FOLLOW:min(RETURN,abs(gap)*11+45)
   a=abs(gap)<=v*dt?to:a+sign(gap)*v*dt
   if(hand==null&&!a)active=false
  },
  // want: the wheel position a lesson asks for, or null.
  draw(want){
   // Nothing to aim at while the wheel is straight and should be.
   const t=want==null||abs(want)<.02&&abs(a)<1?null:round(-want*FULL),ok=t!=null&&abs(a-t)<=MATCH,stamp=[a.toFixed(1),t,hand!=null,o.text(0,1)].join()
   if(stamp===shown)return
   shown=stamp
   el.classList.toggle('on',hand!=null);el.classList.toggle('ok',ok)
   const [x,y]=at(a);knob.setAttribute('cx',f(x));knob.setAttribute('cy',f(y))
   fill.setAttribute('d',abs(a)>1?arc(0,a):'');wheel.setAttribute('transform',`rotate(${f(a)})`)
   angle.textContent=degrees(a);el.setAttribute('aria-valuenow',round(a));el.setAttribute('aria-label',o.text('方向盘角度','Steering angle'))
   note.textContent=t==null?o.text('左右拖动','Drag sideways'):ok?o.text('✓ 到位','✓ On target'):o.text('目标 ','Target ')+degrees(t)
   note.classList.toggle('a-goal',t!=null)
   flag.style.display=t==null?'none':''
   if(t!=null){const [u,v]=at(t,o.touch?186:182);flag.setAttribute('transform',`translate(${f(u)} ${f(v)}) rotate(${f(t/FULL*62)})`)}
  }
 }
}
