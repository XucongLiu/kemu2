import * as T from 'three'
import {tr} from './i18n.js'
const H=Math.PI/2
// Each exercise keeps its own surveyed lines. Columns map right and rear
// into the yard's east/south axes, including the two mirrored turns.
export const route=[0,1,3,2,4]
export const layouts=[
 [-42.35,-3, 0,-1,-1,0,-H],
 [-8,16.5, 1,0,0,1,0],
 [28.65,-8, -1,0,0,1,0],
 [28.65,14.55, 0,-1,-1,0,-H],
 [0,-35, 0,1,-1,0,H]
].map(([x,z,a,b,c,d,yaw])=>({
 matrix:new T.Matrix4().set(a,0,b,x, 0,1,0,0, c,0,d,z, 0,0,0,1),
 local:s=>({x:(s.x-x)*a+(s.z-z)*c,z:(s.x-x)*b+(s.z-z)*d,a:(s.a-yaw)*(a*d-b*c),v:s.v}),
 world:(u,v)=>[x+a*u+b*v,z+c*u+d*v],
 // side: 1, or -1 for the mirrored exercises, where left and right change places.
 side:a*d-b*c,yaw
}))
export function approach(i,{x,z,a},manual){
 switch(i){
 case 1:return x>=-21&&x<6&&Math.abs(z-15)<2.5&&Math.sin(a)<-.65?'':tr('向南行驶，左转进入侧方停车道')
 case 3:return x>15&&Math.abs(z-14.55)<2.2&&Math.sin(a)<-.65?'':tr('继续直行，准备左转')
 case 2:return z<-.3&&Math.abs(x-28.65)<2&&Math.cos(a)>.65?'':tr(manual?'挂 2 挡或更高挡位，直行进入曲线':'直行进入曲线，先左后右')
 case 4:return x<5&&Math.sin(a)>.6&&(Math.abs(z+35)<=1.85||(!manual&&Math.abs(z+26)<=1.85))?'':tr(manual?'直行至 C1 路口，左转上坡':'左转走 C2 平道，或至下一路口上坡')
 }
}
export function nav(el,stages,manual){
 let curve=stages.map(([x,z])=>layouts[2].world(x,z).join(',')).join(' ')
 let lanes=['M-37.95 -10.9 V8 M-37.95 -3 H-47','M-37.95 8 Q-37.95 15 -31 15 H17 M-12 15 V17.6 H-4 V15',
 'M28.65 -.45 V-8 L'+curve+' V-19','M17 15 H23 Q28.65 15 28.65 9 V-.45','M9 -19 V-29 Q9 -35 3 -35 H-45']
 el.innerHTML='<g stroke="#8293a5" stroke-width="3.1" stroke-linecap="round" fill="none">'+
 lanes.map((d,i)=>'<path id="leg'+i+'" d="'+d+'"/>').join('')+
 (manual?'':'<path id="flat" d="M9 -19 Q9 -26 2 -26 H-45"/>')+
 '</g><g fill="#e2ecf6" font-size="5" font-weight="bold"><text x="-33" y="-2">'+tr('倒')+'</text><text x="-11" y="11">'+tr('侧')+'</text><text x="31" y="11">'+tr('直')+'</text><text x="20" y="-17">'+tr('曲')+'</text><text x="-27" y="-37">'+tr('C1 坡道')+'</text>'+
 (manual?'':'<text x="-27" y="-19">'+tr('C2 平道')+'</text>')+
 '</g><path id="location" d="M0 -4.1 L3 3 L0 2 L-3 3Z" fill="#6ffff0" stroke="#092535" stroke-width=".8"/>'
 return (s,item)=>{
  for(let i of route)el.querySelector('#leg'+i).setAttribute('stroke',i===item?'#ffb75c':route.indexOf(i)<route.indexOf(item)?'#569e97':'#8293a5')
  el.querySelector('#flat')?.setAttribute('stroke',item===4?'#ffb75c':'#8293a5')
  el.querySelector('#location').setAttribute('transform','translate('+s.x+' '+s.z+') rotate('+(-s.a*180/Math.PI)+')')
 }
}
