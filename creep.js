import {CREEP} from './dynamics.js'
const LOW=1,HIGH=6,USUAL=Math.round(CREEP*36)/10
// The creep speed of the yard: how fast the car rolls in gear with the clutch up and no foot on the gas.
export function creepSlider({text,read,save}){
 const el=document.createElement('label');el.id='creep'
 el.innerHTML='<span></span><input type="range" tabindex="-1" min="'+LOW+'" max="'+HIGH+'" step="0.1"><b></b>'
 const [name,input,value]=el.children
 const saved=+read('creep',USUAL)
 let kmh=saved>=LOW&&saved<=HIGH?saved:USUAL,shown=''
 input.value=kmh
 input.oninput=()=>{kmh=+input.value;save('creep',kmh)}
 // The keys keep driving the car, also right after the slider was used.
 input.onkeydown=e=>e.preventDefault()
 input.onpointerup=input.onchange=()=>input.blur()
 el.ondblclick=()=>{input.value=USUAL;input.oninput()}
 return {el,get kmh(){return kmh},get speed(){return kmh===USUAL?CREEP:kmh/3.6},
  set(v){input.value=v;input.oninput()},
  draw(){
   const label=text('怠速车速','Creep speed'),now=label+kmh
   if(now===shown)return
   shown=now;name.textContent=label;value.textContent=kmh.toFixed(1)+' km/h'
   el.title=text('不踩油门、离合抬起时的车速。双击恢复 '+USUAL+' km/h','Speed with no gas and the clutch up. Double-click for '+USUAL+' km/h')
   el.style.setProperty('--at',(kmh-LOW)/(HIGH-LOW)*100+'%')
  }}
}
