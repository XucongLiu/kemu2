// The co-driver: reads the bends off the road itself, calls them in time to brake, and shows them.
// Also draws the start countdown, the gap to the ghost and the finish card.
import {voice} from './voice.js'
const {abs,max,min,round,sqrt,sin,cos,PI}=Math
const VOICE={zh:'dongbei'} // recorded voice of each language
const RADIUS=[25,40,60,85,125] // tightest radius of grades 1..5; anything wider is a 6

// Bends of a stage, in driving order. s and end are metres from the start, side is 1 for left.
export function paceNotes(w){
 const {K,count}=w.samples,step=w.length/count,bends=[]
 let b=null
 for(let i=0;i<=count;i++){
  const k=i<count?K[i]:0,side=abs(k)>1/260?Math.sign(k):0
  if(b&&side!==b.side){b.end=i*step;bends.push(b);b=null}
  if(side){b??={s:i*step,side,k:[]};b.k.push(abs(k))}
 }
 // Two bends the same way with hardly any road between them are driven as one.
 for(let i=bends.length-1;i>0;i--){
  const a=bends[i-1],c=bends[i]
  if(a.side===c.side&&c.s-a.end<24){a.k.push(...c.k);a.end=c.end;bends.splice(i,1)}
 }
 const notes=bends.map(({s,end,side,k})=>{
  const turn=k.reduce((a,v)=>a+v*step,0),half=k.length>>1,r=1/max(...k),first=1/max(...k.slice(0,half||1)),last=1/max(...k.slice(half))
  return {s,end,side,r,turn,grade:1+RADIUS.filter(x=>r>=x).length,hairpin:turn>2.35&&r<60,long:end-s>190,
   shape:last<first*.72?'tightens':first<last*.72?'opens':''}
 }).filter(n=>n.turn>.14)
 notes.forEach((n,i)=>{n.gap=(notes[i+1]?.s??w.length)-n.end;n.into=!!notes[i+1]&&n.gap<55})
 return notes
}

const ZH=['','一','二','三','四','五','六'],EN=['','one','two','three','four','five','six']
const WORD={hairpin:['发卡','hairpin'],long:['长','long'],tightens:['收紧','tightens'],opens:['渐开','opens']}
function phrase(n,en){
 const words=[n.long&&'long',n.shape].filter(Boolean).map(k=>WORD[k][+en])
 return en?[n.hairpin?'hairpin '+(n.side>0?'left':'right'):(n.side>0?'left ':'right ')+EN[n.grade],...words].join(' ')
  :(n.side>0?'左':'右')+(n.hairpin?'发卡':ZH[n.grade])+words.map(x=>' '+x).join('')
}
// Names of the recorded words: L4, Rh (hairpin), iL4 ("into left four"), long, tightens, opens, d150, straight, go.
const words=(n,into='')=>[into+(n.side>0?'L':'R')+(n.hairpin?'h':n.grade),n.long&&'long',n.shape].filter(Boolean)
function distance(m,en){
 if(m<90)return ''
 if(m>520)return en?'long straight':'长直道'
 const d=round(m/50)*50,h=Math.floor(d/100),rest=d%100
 return en?(h?EN[h]+(rest?' fifty':' hundred'):'fifty'):(h===2?'两':ZH[h])+'百'+(rest?'五':'')
}
// What is said for note i: the bend, any that follow straight on, then the road after them.
export function call(notes,i,en){
 let text=phrase(notes[i],en),n=i
 const keys=words(notes[i])
 while(notes[n].into&&n<i+2){n++;text+=(en?' into ':' 接')+phrase(notes[n],en);keys.push(...words(notes[n],'i'))}
 const m=notes[n].gap,d=distance(m,en)
 if(d)keys.push(m>520?'straight':'d'+round(m/50)*50)
 return {text:d?text+' '+d:text,keys,last:n}
}

// Speed to take the bend at, and how far ahead of it the call has to come to slow down in time.
export const cornerSpeed=(n,grip)=>sqrt(grip*7*n.r)
export function lead(n,v,grip){
 const c=cornerSpeed(n,grip)
 return max(60,v*3.4,v*1.9+max(0,v*v-c*c)/(2*grip*8))
}

function arrow(n){
 const turn=n.hairpin?2.95:[0,2.2,1.8,1.45,1.1,.75,.42][n.grade],R=25/turn,pts=[[0,14],[0,0]]
 for(let i=1;i<=12;i++){const a=turn*i/12;pts.push([-n.side*R*(1-cos(a)),-R*sin(a)])}
 const [x,y]=pts.at(-1),dir=k=>[x+k[0]*cos(turn)+k[1]*-n.side*sin(turn),y-k[1]*cos(turn)+k[0]*-n.side*sin(turn)]
 const head=[dir([-9,-1]),dir([0,12]),dir([9,-1])],all=[...pts,...head],xs=all.map(p=>p[0]),ys=all.map(p=>p[1])
 const cx=(min(...xs)+max(...xs))/2,cy=(min(...ys)+max(...ys))/2,f=p=>p.map(v=>v.toFixed(1)).join(' ')
 return `<svg viewBox="${(cx-29).toFixed(1)} ${(cy-29).toFixed(1)} 58 58" aria-hidden="true"><path d="M${pts.map(f).join('L')}" fill="none" stroke="currentColor" stroke-width="7.5" stroke-linejoin="round"/><path d="M${head.map(f).join('L')}Z" fill="currentColor"/></svg>`
}

// o: text(zh,en), english(), context()
export function coDriver(o){
 const text=o.text,root=document.createElement('div');root.id='stage'
 root.innerHTML=`<div class="s-note" hidden><div class="s-icon"></div><div class="s-words"><b></b><span></span></div><div class="s-far"></div><div class="s-next"></div></div>
 <div class="s-gap" hidden><small></small><b></b></div>
 <div class="s-count" hidden><div class="s-lights"><i></i><i></i><i></i></div><b></b><span></span></div>
 <div class="s-end" hidden></div>`
 document.body.append(root)
 const q=s=>root.querySelector(s),was={}
 const set=(k,v,fn)=>{if(was[k]!==v){was[k]=v;fn(v)}}
 let notes=[],said=-1,at=-1,hot=false,volume=0
 let did={},rest={},since={},turn=0,hits=0,ahead
 const speech=voice(o.context),name=()=>VOICE[o.english()?'en':'zh']

 // keys: the recorded words. line: the same call as text.
 function say(keys,line,volume){api.last=line;api.calls++;speech.say(name(),keys,volume)}
 const hush=()=>speech.hush()

 // Remarks between the calls: the start, crashes, leaving the road, the ghost, the finish.
 const remark=(id,takes=1)=>speech.say(name(),[takes>1?id+(1+turn++%takes):id],volume,true)
 function chat(s){
  const t=s.time,left=s.length-s.dist
  // Seconds that something has been going on.
  const held=(k,on)=>{if(!on)since[k]=null;else since[k]??=t;return on?t-since[k]:-1}
  const once=(k,...a)=>{did[k]||=remark(...a)}
  const every=(k,gap,...a)=>{if(t>=(rest[k]??0)&&remark(...a)){rest[k]=t+gap;return true}}
  if(s.done){
   if(s.end?.key&&!s.auto&&!did.end){hush();did.end=speech.say(name(),[s.end.medal||'none',...s.end.record?['record']:[]],volume,true)}
   return
  }
  if(!s.running){
   if(s.jumped)once('jump','jump')
   else if(s.count>1.4)once('ready','ready')
   return
  }
  if(s.jumped&&t<8)once('jump','jump')
  if(s.hits>hits){hits=s.hits;if(t>=(rest.hit??0)){hush();every('hit',5,'hit',3)}}
  if(held('off',abs(s.lateral)>7&&s.v>3)>.5)every('off',14,'off',2)
  if(held('hot',hot)>.25)every('hot',14,'fast',2)
  if(held('slow',s.v<9&&t>8)>4&&t>=(rest.hit??0))every('slow',20,'slow',2)
  // These wait for a stretch with no call coming.
  const m=notes[max(at,said+1)]
  if(m&&m.s-s.dist-lead(m,s.v,s.grip)<s.v*1.6)return
  if(s.gap!=null&&t>20&&abs(s.gap)>.6&&ahead!==s.gap<0&&every('gap',20,s.gap<0?'ahead':'behind'))ahead=s.gap<0
  if(left<420&&left>120)once('near','near')
 }

 function card(n,far,next,v,grip){
  const en=o.english(),key=n?[n.s,en].join():''
  set('note',key,()=>{
   q('.s-note').hidden=!n;if(!n)return
   q('.s-icon').innerHTML=arrow(n)
   q('.s-words b').textContent=n.hairpin?(en?'Hairpin':'发卡'):n.grade
   q('.s-words span').textContent=[n.long&&'long',n.shape].filter(Boolean).map(k=>WORD[k][+en]).join(' · ')
   q('.s-note').classList.toggle('pin',n.hairpin)
   q('.s-note').dataset.grade=n.grade<3?'slow':n.grade<5?'mid':'fast'
  })
  hot=false;if(!n)return
  set('far',far>0?round(far/10)*10:0,d=>q('.s-far').textContent=d?d+' m':'')
  set('next',next?[next.s,en].join():'',()=>q('.s-next').innerHTML=next?arrow(next)+`<b>${next.hairpin?'':next.grade}</b>`:'')
  const c=cornerSpeed(n,grip)
  set('hot',hot=far>-10&&v>c*1.12&&v*v>c*c+2*grip*8*max(0,far-v*.5),h=>q('.s-note').classList.toggle('hot',h))
 }

 const api={
  last:'',calls:0,say,hush,
  get talking(){return speech.talking},get heard(){return speech.heard},
  get notes(){return notes},
  // New stage or restart.
  load(w){notes=paceNotes(w);said=at=-1;was.note=null;api.last='';api.calls=0;hush();did={};rest={};since={};hits=0;ahead=undefined},
  // Put back on the road at a checkpoint.
  back(){hush();remark('back',2)},
  // s: {on, dist, length, lateral, v, grip, time, count, jumped, hits, running, paused, done, auto, volume, gap, end, cabin}
  update(s){
   set('on',!!s.on,v=>root.hidden=!v)
   if(!s.on){hush();return}
   volume=s.volume;if(volume&&name())speech.load(name())
   set('cabin',!!s.cabin,v=>root.classList.toggle('cabin',v))
   // Countdown: three red lights, then green for a moment.
   const c=s.count,n=c>3?4:Math.ceil(c)
   set('count',s.done||c<-1?'':[n,o.english(),s.jumped].join(),v=>{
    q('.s-count').hidden=!v;if(!v)return
    q('.s-count').classList.toggle('go',n<=0)
    root.querySelectorAll('.s-lights i').forEach((e,i)=>e.classList.toggle('on',n<=0||i<4-n))
    q('.s-count b').textContent=n<=0?text('出发','GO'):n>3?'':n
    q('.s-count span').textContent=n<=0?'':s.jumped?text('抢跑','Jump start'):s.hint
   })
   // The bend ahead, until the car is halfway round it.
   let i=notes.findIndex(n=>s.dist<n.s+(n.end-n.s)*.5)
   if(i<0)i=notes.length
   if(i<at)said=i-1 // back at a checkpoint
   at=i
   const note=s.done?null:notes[i]
   card(note,note?note.s-s.dist:0,notes[i+1],s.v,s.grip)
   if(s.running&&note&&!s.done)for(let k=max(i,said+1);k<notes.length&&k<i+3;k++){
    const m=notes[k]
    if(m.s-s.dist>lead(m,s.v,s.grip))break
    if(s.dist>m.s+12){said=k;continue}
    const c=call(notes,k,o.english());said=c.last;say(c.keys,c.text,s.volume);break
   }
   if(!s.paused)chat(s)
   set('gap',s.gap==null||s.done?'':(s.gap<0?'−':'+')+abs(s.gap).toFixed(1),v=>{
    q('.s-gap').hidden=!v;q('.s-gap b').textContent=v;q('.s-gap').classList.toggle('ahead',v[0]==='−')
   })
   set('gapname',o.english(),()=>q('.s-gap small').textContent=text('幽灵车','Ghost'))
   set('end',s.end?s.end.key+o.english():'',v=>{
    q('.s-end').hidden=!v;if(!v)return
    const e=s.end
    q('.s-end').dataset.medal=e.medal
    q('.s-end').innerHTML=`<div class="s-disc"></div><div><small></small><strong></strong><p></p></div><ul>${e.goals.map(g=>`<li class="${g.id}${g.won?' won':''}"><i></i><span></span><b></b></li>`).join('')}</ul><footer></footer>`
    q('.s-end small').textContent=e.name;q('.s-end strong').textContent=e.time;q('.s-end p').textContent=e.detail;q('.s-end footer').textContent=e.keys
    root.querySelectorAll('.s-end li').forEach((li,i)=>{li.children[1].textContent=e.goals[i].name;li.children[2].textContent=e.goals[i].time})
   })
  }
 }
 root.hidden=true;was.on=false
 return api
}

// Start beeps, played through the game's own audio so that phones allow them.
export function beep(ctx,go,volume){
 if(!ctx||ctx.state!=='running'||!volume)return
 const t=ctx.currentTime,d=go?.55:.16
 for(const [hz,level] of [[go?1046:523,1],[go?2093:1046,.25]]){
  const tone=ctx.createOscillator(),g=ctx.createGain()
  tone.frequency.value=hz;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level*volume,t+.006)
  g.gain.setValueAtTime(level*volume,t+d*.6);g.gain.linearRampToValueAtTime(0,t+d)
  tone.connect(g).connect(ctx.destination);tone.start(t);tone.stop(t+d)
 }
}
