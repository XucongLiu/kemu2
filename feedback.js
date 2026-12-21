import {tr} from './i18n.js'
// Only the Windows connector talks to SDL. The browser sends driving data,
// never a raw torque request. Permission is local to this tab and session.
export function steeringFeel({$,local,read,save,notice}){
 const check=$('ff'),stop=$('ffStop'),info=$('ffState')
 let armed=null,last=-Infinity,sending=false,started=0
 const post=(cmd,keepalive=false)=>fetch('/feedback',{method:'POST',
  headers:{'X-Kemu2':'drive','Content-Type':'application/json'},
  body:JSON.stringify(cmd),keepalive,signal:AbortSignal.timeout(250)})
 for(const name of ['effort','center']){
  const slider=$(name)
  slider.value=read(name,40)
  slider.oninput=()=>{slider.nextElementSibling.textContent=slider.value+'%';save(name,+slider.value)}
  slider.oninput()
 }
 function off(msg){
  if(armed!==null){
   armed=null;post({enable:false},true).catch(()=>{})
   if(typeof msg==='string')notice(msg)
  }
  check.checked=false;stop.hidden=true
 }
 stop.onclick=()=>off(tr('力反馈已关闭'))
 addEventListener('keydown',e=>{if(e.key==='F8')off(tr('力反馈已关闭'))})
 for(const event of ['blur','pagehide'])addEventListener(event,off)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)off()})
 function tick(t,pad,conf,source,speed,brake,gear,blocked,paused,dialog){
  const fault=(!local||source!==2)?tr('请使用 Windows 连接器'):
    !pad?.haptic||!/thrustmaster|t598/i.test(pad.id)?tr('未检测到支持力反馈的方向盘'):
    blocked||!conf.valid||conf.axis[0]!==0||Math.abs(conf.base[0])>.12?tr('请回正方向盘并完成轴 0 标定'):
    paused?tr('请先结束暂停'):''
  const wait=fault||((Math.abs(speed)>.01||!['P','N'].includes(gear))?tr('请停稳并挂 P 或 N 挡'):
    Math.abs(pad.axes[0]-conf.base[0])>.07?tr('请回正后再开启'):'')
  if(dialog.open){
   check.disabled=!!wait&&armed===null
   info.textContent=armed!==null?tr('已准备 · 关闭设置后启用'):wait||tr('已连接 · {state}',{state:tr(pad.feedback)})
   check.onchange=()=>{
    if(!check.checked||wait){off();return}
    armed=pad.instance;last=-Infinity;started=0
   }
  }
  if(armed===null)return
  if(fault||armed!==pad.instance||document.hidden||!document.hasFocus()||dialog.open&&wait){
   off(tr('力反馈已解除'));return
  }
  if(dialog.open)return
  if(!started)started=t
  if(t-started>600&&!pad.feedback.startsWith('运行中')){
   off(tr('力反馈已停止 · {state}',{state:tr(pad.feedback)}));return
  }
  stop.hidden=false
  if(t-last<68||sending)return
  sending=true;last=t
  post({enable:true,instance:armed,speed,brake,effort:+$('effort').value/100,centering:+$('center').value/100,zero:conf.base[0]})
    .then(r=>{if(!r.ok)off(tr('连接器拒绝力反馈'))}).catch(()=>off(tr('力反馈连接中断'))).finally(()=>sending=false)
 }
 return {off,tick}
}
