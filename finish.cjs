const fs=require('fs')
let s=fs.readFileSync('main.js','utf8').replace('[9,-1.7','[9,-3.35')
s=s.replace('let pad=null,raw=[]',`let pad=null,raw=[],wizard=null
const wiz=$('wizard')
function beginWizard(){
 if(!pad||src.selectedIndex<2)return alert('请先连接并选择方向盘。')
 wizard={axis:[],end:[],base:Array.from(pad.axes),waiting:false}
 conf.valid=false;capture=false
}
wiz.onclick=beginWizard
function detect(){
 if(!pad||!wizard)return
 const w=wizard,i=w.axis.length
 if(w.waiting){
  wiz.textContent='请回正方向盘并松开踏板'
  if(pad.axes.some((x,j)=>abs(x-w.base[j])>.12))return
  if(i===3){
   conf={...conf,axis:w.axis,base:w.axis.map(j=>w.base[j]),end:w.end,inv:w.end[0]<w.base[w.axis[0]],valid:true,zero:true}
   save(cfgKey(),conf);wizard=null;idle();wiz.textContent='自动识别完成 · 重新标定';return
  }
  w.waiting=false
 }
 wiz.textContent=['向右打满方向盘，再回正','踩到底并松开油门','踩到底并松开制动'][i]
 let j=pad.axes.findIndex((x,n)=>!w.axis.includes(n)&&abs(x-w.base[n])>(i?1.5:.85))
 if(j>=0){w.axis.push(j);w.end.push(w.base[j]<pad.axes[j]?1:-1);w.waiting=true}
}
dialog.onclose=()=>{wizard=null;wiz.textContent='自动识别 · 回正并松开踏板后点击'}
`)
s=s.replace('previous=[];capture=false;keys.clear();idle()','previous=[];capture=false;wizard=null;keys.clear();idle()')
s=s.replace('if(dialog.open){','if(dialog.open){detect();')
s=s.replace('if(n===1){steer','if(n===1){steer')
s=s.replace("if(!dialog.open)b.forEach","if(!dialog.open)b.forEach")
s=s.replace("if(!gear","if(!gear")
s=s.replace("let m=box(field,c,", "let m=box(field,c,")
s=s.replace("const start=", "const start=")
s=s.replace("if(exam&&score<80)", "if(exam&&score<80)")
s=s.replace("if(done)return\n let end=", "if(done)return\n let end=")
s=s.replace('if(!item&&elapsed','if(!item&&elapsed')
s=s.replace('if(!dialog.open&&!block)while','if(!dialog.open&&!block)while')
s=s.replace('const steering=group(cockpit)',`const needles=[-.513,-.217].map(x=>{
 const hub=group(cockpit);hub.position.set(x,.866,-.578);hub.rotation.x=-.22
 const pointer=group(hub);box(pointer,0xff4630,0,.03,0,.004,.06,.004);return pointer
})
const steering=group(cockpit)`)
s=s.replace('car.updateMatrixWorld();steering','needles[0].rotation.z=2.3-(engine?.56+gas*1.46:0);needles[1].rotation.z=2.3-abs(state.v)*3.6/160*4.6;car.updateMatrixWorld();steering')
fs.writeFileSync('main.js',s)
fs.writeFileSync('index.html',fs.readFileSync('index.html','utf8').replace('<div id="axes">','<button id="wizard">自动识别 · 回正并松开踏板后点击</button><div id="axes">'))
