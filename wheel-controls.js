import {tr} from './i18n.js'
// User-facing IDs are the printed 1-based PC numbers. 'H' is the SDL hat.
const commands=[
 ['1','L1','降挡'],['2','R1','升挡'],['10','L2','左转向灯'],['9','R2','右转向灯'],
 ['3','△','切换视角'],['4','□','手刹'],['5','○','倒挡 / C1 点火'],['6','×','前进挡 / C1 离合'],
 ['22','L3','向左看（按住）'],['23','R3','向右看（按住）'],
 ['7','创建','长按重练'],['8','选项','暂停 / 继续 / 下一项'],['13','PS','精简界面'],
 ['HL','←','放大左镜'],['HR','→','放大右镜'],['HU','↑','放大中央镜'],['HD','↓','视线回正'],
 ['11','E1 按压','座高 / 前后'],['15','E1 −','座椅减'],['14','E1 +','座椅加'],
 ['12','E2 按压','视角 / 中镜俯仰'],['16','E2 −','视角减'],['17','E2 +','视角加'],
 ['24','E3 按压','左镜俯仰 / 外偏'],['18','E3 −','左镜减'],['19','E3 +','左镜加'],
 ['25','E4 按压','右镜俯仰 / 外偏'],['20','E4 −','右镜减'],['21','E4 +','右镜加']
]
const $=id=>document.getElementById(id)
export function wheelControls({read,save}){
 let layout={},arm=null,prior=null,seq=0,previousId='',start=0,repeat=0,active='',pressed=new Set()
 const mode=[0,0,0,0],pairs=[[0,1],[2,8],[4,3],[6,5]]
 const labels=['座高','座椅前后','视野','左镜外偏','左镜下倾','右镜外偏','右镜下倾','中央镜左右','中央镜下倾']
 function title(k){return k?.startsWith('H')?({HL:'←',HR:'→',HU:'↑',HD:'↓'})[k]:k?'PC '+k:tr('未绑定')}
 const controls={}
 function draw(){
  for(let [key,name,desc] of commands){
   let b=controls[key];b.replaceChildren(document.createTextNode(tr(name)+' · '+tr(desc)+'  '))
   const t=document.createElement('span');t.textContent=arm===key?tr('按下按键'):title(layout[key]);b.append(t)
   b.classList.toggle('active',arm===key)
  }
 }
 function assign(key,button){
  for(const [other] of commands)if(layout[other]===button)layout[other]=layout[key]
  layout[key]=button;arm=null;save('buttons'+previousId,layout);draw()
  $('bindingStatus').textContent=tr('已保存 · 若按钮已占用，将自动对调。')
 }
 for(let [key] of commands){
  const b=document.createElement('button');controls[key]=b
  b.onclick=()=>{arm=arm===key?null:key;draw();$('bindingStatus').textContent=arm?tr('请按下要分配的按键，再次点击取消。'):''}
  $('binds').append(b)
 }
 const defaults=()=>Object.fromEntries(commands.map(([k])=>[k,k]))
 $('factory').onclick=()=>{layout=defaults();save('buttons'+previousId,layout);arm=null;draw()}
 function reset(id='',conf={}){
  previousId=id;seq=0;prior=null;start=repeat=0;active='';arm=null;pressed.clear()
  layout=defaults()
  for(let [k,n] of [['1',conf.down],['2',conf.up]])if(Number.isInteger(n)&&n>=0&&n<25){
   let other=Object.keys(layout).find(o=>layout[o]===String(n+1));[layout[k],layout[other]]=[layout[other],layout[k]]
  }
  layout=read('buttons'+id,layout);draw()
 }
 reset()
 function poll(pad,n,conf,dialog,block){
  if(!pad||n<2){if(previousId)reset();return []}
  const id=n+':'+pad.id
  if(id!==previousId)reset(id,conf)
  const now=new Set()
  Array.from(pad.buttons).forEach((v,i)=>{if((v?.value??v)>.5)now.add(String(i+1))})
  const [x,y]=pad.hat||[0,0]
  if(x)now.add(x<0?'HL':'HR');if(y)now.add(y>0?'HU':'HD')
  // Windows can pulse a button and release it between two display frames.
  const queue=pad.events||[], fresh=queue.filter(([i])=>i>seq)
  if(queue.length)seq=queue.at(-1)[0]
  let edges=fresh.map(([i,b])=>String(b))
  if(prior)for(let k of now)if(!prior.has(k)&&!edges.includes(k))edges.push(k)
  if(!prior)edges=[]
  prior=now
  pressed=new Set(commands.filter(([key])=>now.has(layout[key])).map(([k])=>k))
  if(dialog.open){
   if(edges.length){
    const key=edges.at(-1)
    if(arm)assign(arm,key)
    else $('bindingStatus').textContent=tr('最近输入  {key}  ·  {desc}',{key:title(key),desc:tr(commands.find(([k])=>layout[k]===key)?.[2]||'未分配')})
   }
   for(let [key] of commands)controls[key].classList.toggle('active',arm===key||pressed.has(key))
   start=0;return []
  }
  arm=null
  if(block)return []
  const actions=edges.map(code=>commands.find(([k])=>layout[k]===code)?.[0]).filter(Boolean)
  const t=performance.now()
  if(pressed.has('7')){
   if(!start)start=t
   if(t-start>1050){actions.push('restart');start=Infinity}
  }else start=0
  let hold=Array.from(pressed).find(k=>+k>=14&&+k<=21)
  if(active!==hold){active=hold;repeat=t+450}
  else if(active&&t>=repeat){actions.push(active);repeat=t+115}
  return actions
 }
 function adjust(code,view){
  const i=['11','12','24','25'].indexOf(code)
  const j=i>=0?i:Math.floor((Number(code)-14)/2)
  if(i>=0)mode[i]^=1
  const p=pairs[j][mode[j]]
  if(i<0){
   const delta=['14','17','19','21'].includes(code)?1:-1
   view[p]=Math.max([105,-15,48,0,0,0,0,-24,-8][p],Math.min([136,18,85,40,44,40,44,24,24][p],view[p]+delta))
   save('view',view)
  }
  return 'E'+(j+1)+' · '+tr(labels[p])+'  '+view[p]+(p<2?' cm':'°')
 }
 return {poll,held:key=>pressed.has(key),adjust,draw}
}
