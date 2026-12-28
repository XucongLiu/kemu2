import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const main=readFileSync(new URL('../main.js',import.meta.url),'utf8')
const layout=readFileSync(new URL('../layout.js',import.meta.url),'utf8')
const {abs,atan,cos,hypot,max,min,PI,sin}=Math
function take(source,pattern,name){
 const value=source.match(pattern)?.[1]
 assert(value,'Could not find '+name+' in the game source')
 return value
}
export const block=name=>take(main,new RegExp('(^function '+name+'\\([^\\n]*\\)\\{\\r?\\n[\\s\\S]*?^\\})','m'),name+'()')
const constants=take(main,/^(const L=[^\r\n]*\bmaxSteer=[^\r\n]*)/m,'car dimensions')
const starts=take(main,/^const start=(\[\[.*\]\])/m,'entry poses')
const slopes=take(main,/^(const slope=.*\r?\nconst hill=.*\r?\nconst height=.*\r?\nconst surface=.*)/m,'hill height')
const rows=take(layout,/^export const layouts=(\[[\s\S]*?\])\.map/m,'layout table')
export const route=Function('return '+take(layout,/^export const route=(\[.*\])/m,'route'))()
export const layouts=Function('const H=Math.PI/2\nreturn '+rows)().map(([X,Z,a,b,c,d,yaw])=>{
 const det=a*d-b*c
 return {det,local:s=>({x:(s.x-X)*a+(s.z-Z)*c,z:(s.x-X)*b+(s.z-Z)*d,a:(s.a-yaw)*det,v:s.v}),
  world:(x,z,h)=>({x:X+a*x+b*z,z:Z+c*x+d*z,a:yaw+det*h})}
})
export const entry=Function('PI','return '+starts)(PI)
export const {wb,maxSteer,front,rear,half}=Function('atan',constants+'\nreturn {wb,maxSteer,front,rear,half}')(atan)
const createJudge=Function('config','layouts','route',`
 const {round,sin,cos,hypot,abs,min,max,atan,atan2,PI}=Math
 const clamp=(x,l=-1,h=1)=>max(l,min(h,x)),white='white',gold='gold',names=['Bay','Parallel','S-curve','Corner','Hill']
 const box=(_,c,x,y,z,width,h,length)=>{paint.push({c,x,y,z,width,length});return {rotation:{}}}
 const field={children:[]},signboard=()=>{},tr=x=>x,notice=()=>{},soundCue=()=>{},alerts=true,setTimeout=()=>{}
 const node=()=>({children:[],dataset:{},classList:{toggle(){},add(){},remove(){}},append(){},prepend(p){this.children.unshift(p)}})
 const nodes={},$=id=>nodes[id]??=node(),document={createElement:node},paint=[]
 const onRoad=false,rally=false,keys=new Set(),block=false,exam=config.exam??true
 const {full,manual}=config
 let {item,state}=config
 let lines=[],stages=[],course=[],gear=state.v>0?(manual?'1':'D'):(manual?'N':'P')
 let signal=0,park=false,engine=true,clutch=0,brake=0
 let {entering=false,phase=0,elapsed=0,started=false}=config
 let done=false,score=config.score??100,resultFn,guide,trial={}
 const initial=item,errors=new Set()
 function warn(){}
 ${block('penalty')}
 ${block('repeatFault')}
 ${block('bodyHits')}
 ${constants}
 ${slopes}
 ${block('line')}
 ${take(main,/^(function path\([^\r\n]*)/m,'path()')}
 ${block('dashed')}
 ${block('buildItem')}
 ${block('judge')}
 ${block('finish')}
 ${block('select')}
 const approach=config.approach??(()=> '')
 for(const i of full?route:[initial]){
  item=i;lines=course[i]=[];buildItem()
 }
 item=initial;lines=course[item]
 const deductions=()=>$('log').children.slice().reverse().map(p=>[p.dataset.msg,p.dataset.n])
 return {st:()=>({item,gear,signal,park,engine,phase,score,faults:deductions().map(p=>p[0]),done:done||item!==initial}),
  deductions,paint,
  pose(dt,p,control={}){
   Object.assign(state,full?layouts[item].world(p.x,p.z,p.a):p,{v:p.v})
   signal=control.signal??signal
   park=control.park??park
   gear=control.gear??gear
   judge(dt)
  },
  step(dt,control){
   clutch=control.clutch
   brake=control.brake
   signal=control.signal
   park=control.park
   engine=control.engine
   if(control.shift)select(control.shift)
   if(dynamicsStep(dt,control)){
    engine=false
    penalty('熄火',10)
   }
   judge(dt)
  }}
 function dynamicsStep(dt,control){
  return config.dynamics(state,dt,{wb,maxSteer,rear,manual,gear,gas:control.gas,brake,clutch,
   steer:control.steer,pad:config.analog,park,engine,height,creep:config.creep})
 }
`)
export const makeJudge=config=>createJudge(config,layouts,route)
