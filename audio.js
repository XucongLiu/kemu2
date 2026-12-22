import {clips} from './sounds.js'
import {touch} from './device.js'
import {loops as LOOPS} from './engine-loops.js'
// Layered engine and road audio. Sources and licences: assets/audio/CREDITS.md.
//
// The engine is a bank of loops cut from recordings of real cars, each at a known rpm from idle to
// 7150 (tools/pack-engine.py). Neighbours are crossfaded, so a loop is never pitched far from the speed
// it was recorded at. All loops run in step: they start on the same firing stroke and share one rpm.
//   load  exhaust under full load      bite  engine block, for the harder edge of the rally car
//   lift  throttle closed              idle  rally idle (the road car has its own, softer one)
const bank=Object.entries(LOOPS).map(([k,v])=>({kind:k.split('_')[0],rpm:v[0],start:v[1],end:v[2],mp3:v[3]}))
const ROAD=['asphalt','wet','gravel','snow']
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
// Crossfade weight of loop i in a list sorted by rpm. The loops are in step, so they add up between
// amplitude and power.
function weight(list,i,rpm){
 const at=list[i].rpm,lo=list[i-1]?.rpm,hi=list[i+1]?.rpm
 const w=rpm<at?(lo?clamp((rpm-lo)/(at-lo)):1):hi?clamp((hi-rpm)/(hi-at)):1
 return w**.7
}
// iPhones mute web audio while the silent switch is on, unless the page says that it plays media.
// Safari before 16.4 lacks that setting; there a silent looping <audio> element has the same effect.
let hush=null
function playback(){
 if(!touch)return
 if(navigator.audioSession){try{navigator.audioSession.type='playback'}catch{};return}
 if(!/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent))return
 if(!hush){
  const n=8000,v=new DataView(new ArrayBuffer(44+n)),put=(at,s)=>[...s].forEach((c,i)=>v.setUint8(at+i,c.charCodeAt(0)))
  put(0,'RIFF');v.setUint32(4,36+n,true);put(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true)
  v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);put(36,'data');v.setUint32(40,n,true)
  for(let i=0;i<n;i++)v.setUint8(44+i,128)
  hush=new Audio(URL.createObjectURL(new Blob([v.buffer],{type:'audio/wav'})));hush.loop=true
 }
 if(hush.paused)hush.play().catch(()=>{})
}
playback()
export function acoustics(){
 let ctx,engineBus,tone,drive,shape,master,noise,whistle,whine,road={},wind,skid,stones,startClip,softIdle,starting=-9,running=false,ready=false
 let boost=0,gasWas=0,lifted=-9,shiftWas=0,last=0
 const layers={}
 const decode=async b64=>ctx.decodeAudioData(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)).buffer)
 function prepare(buf,loop){
  // Trim MP3 padding, measure loudness, and fold the tail into the head for a seamless loop.
  const trim=Math.min(1600,buf.length>>5),len=buf.length-2*trim,F=loop?Math.floor(buf.sampleRate*.18):0
  const out=ctx.createBuffer(1,len-F,buf.sampleRate),d=out.getChannelData(0),s=buf.getChannelData(0).subarray(trim,trim+len)
  d.set(s.subarray(0,len-F))
  for(let i=0;i<F;i++){const a=i/F*Math.PI/2;d[i]=s[i]*Math.sin(a)+s[len-F+i]*Math.cos(a)}
  let sum=0;for(let i=0;i<d.length;i+=5)sum+=d[i]*d[i]
  return {buffer:out,norm:.12/(Math.sqrt(sum/(d.length/5))||.01)}
 }
 function loop(entry,dest){
  const src=ctx.createBufferSource(),n=ctx.createGain(),g=ctx.createGain()
  src.buffer=entry.buffer;src.loop=true;n.gain.value=entry.norm;g.gain.value=0
  src.connect(n).connect(g).connect(dest);src.start(0,Math.random()*entry.buffer.duration*.8)
  return {src,g}
 }
 // Air and exhaust bangs made from noise: a band of it with a sharp start and a set decay.
 function puff(at,freq,to,q,gain,time){
  const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
  src.buffer=noise;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(freq,at);f.frequency.exponentialRampToValueAtTime(to,at+time)
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(gain,at+.004);g.gain.exponentialRampToValueAtTime(gain*.001,at+time)
  src.connect(f).connect(g).connect(master);src.start(at,Math.random()*1.5,time+.02)
 }
 const bang=(at,gain)=>{puff(at,300+Math.random()*180,90,.8,gain*8,.13);puff(at,1500+Math.random()*900,500,.7,gain*2.2,.05)}
 function hum(type){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;g.gain.value=0;o.connect(g).connect(master);o.start();return {o,g}}
 function shot(entry,gain,rate=1,offset=0,dur){
  const src=ctx.createBufferSource(),g=ctx.createGain()
  src.buffer=entry.buffer;src.playbackRate.value=rate;g.gain.value=entry.norm*gain
  src.connect(g).connect(master);src.start(0,offset,dur)
 }
 async function unlock(){
  if(!window.AudioContext)return
  playback()
  if(ctx){if(ctx.state!=='running')await ctx.resume();return}
  ctx=new AudioContext()
  master=ctx.createGain()
  if(touch){
   // Phone speakers play almost nothing below 300 Hz, where most of the engine is. Cut the deep bass,
   // lift the rest, and let a compressor hold the peaks.
   const cut=ctx.createBiquadFilter(),lift=ctx.createBiquadFilter(),gain=ctx.createGain(),press=ctx.createDynamicsCompressor(),level=ctx.createGain(),cap=ctx.createWaveShaper()
   cut.type='highpass';cut.frequency.value=110;lift.type='highshelf';lift.frequency.value=420;lift.gain.value=7;gain.gain.value=3.2
   press.threshold.value=-20;press.ratio.value=5;press.attack.value=.004;press.release.value=.16;level.gain.value=.72
   // Rounds off exhaust bangs and stones, leaving room for the music.
   cap.curve=Float32Array.from({length:1025},(_,i)=>{const x=i/512-1,a=Math.abs(x);return Math.sign(x)*(a<.45?a:.45+.27*Math.tanh((a-.45)/.27))})
   master.connect(cut).connect(lift).connect(gain).connect(press).connect(level).connect(cap).connect(ctx.destination)
  }else{
   // Only catches peaks that would clip. The gain takes back what the compressor adds by itself.
   const guard=ctx.createDynamicsCompressor(),level=ctx.createGain();level.gain.value=.65
   guard.threshold.value=-9;guard.knee.value=6;guard.ratio.value=14;guard.attack.value=.002;guard.release.value=.12
   master.connect(guard).connect(level).connect(ctx.destination)
  }
  tone=ctx.createBiquadFilter();tone.type='lowpass';tone.frequency.value=4000
  // The rally car is driven into a soft clipper, which thickens the engine as the throttle opens.
  engineBus=ctx.createGain();drive=ctx.createGain();shape=ctx.createWaveShaper()
  shape.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh((i/512-1)*2.2)/2.2);shape.oversample='2x'
  drive.connect(shape).connect(tone).connect(engineBus).connect(master)
  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
  {const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const cut=await Promise.all(bank.map(async b=>({...b,buffer:await decode(b.mp3)})))
  const all=await Promise.all(Object.entries(clips).map(async([k,v])=>[k,await decode(v)]))
  const buf=Object.fromEntries(all)
  const go=ctx.currentTime+.05
  for(const b of cut.sort((a,b)=>a.rpm-b.rpm)){
   const src=ctx.createBufferSource(),g=ctx.createGain()
   src.buffer=b.buffer;src.loop=true;src.loopStart=b.start;src.loopEnd=b.end;src.playbackRate.value=850/b.rpm;g.gain.value=0
   src.connect(g).connect(drive);src.start(go,b.start);(layers[b.kind]??=[]).push({src,g,rpm:b.rpm,on:0})
  }
  softIdle={...loop(prepare(buf.idle,true),drive),rpm:840}
  whistle=hum('sine');whine=hum('triangle')
  for(const k of ROAD)road[k]=loop(prepare(buf[k],true),master)
  wind=loop(prepare(buf.wind,true),master)
  stones=prepare(buf.stones,false)
  startClip=prepare(buf.start,false)
  // Tyre squeal: the steady scrub of the CC0 recording (assets/audio/skid.mp3 starts at 3.5 s of it).
  const sq=buf.skid,rate=sq.sampleRate,a=Math.round(rate*.535),n=Math.round(rate*.568),f=Math.floor(.048*rate)
  const sb=ctx.createBuffer(1,n,rate),d=sb.getChannelData(0),s=sq.getChannelData(0)
  d.set(s.subarray(a,a+n));for(let i=0;i<f;i++)d[i]=d[i]*i/f+s[a+n+i]*(1-i/f)
  skid=loop({buffer:sb,norm:1},master)
  ready=true
 }
 for(const evt of ['pointerdown','pointerup','touchend','click','keydown'])addEventListener(evt,unlock)
 function mute(){if(ctx)master.gain.cancelScheduledValues(ctx.currentTime),master.gain.value=0}
 addEventListener('blur',mute);addEventListener('pagehide',mute)
 // Calls and app switches interrupt iOS audio; pick it up again on return.
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ctx&&ctx.state!=='running')ctx.resume().catch(()=>{})})
 // s: car state (v m/s, chassis.rpm, chassis.gas). vol 0..1. slip 0..1 tyre scrub.
 // surface: 'asphalt' | 'wet' | 'gravel' | 'snow'. race: the rally car rather than the school car.
 function update(s,vol,slip,engine,cabin,surface='asphalt',race=false){
  if(!ready)return
  const t=ctx.currentTime,m=s.chassis,gas=clamp(m.gas),rpm=Math.max(0,m.rpm)*(1+.0025*Math.sin(t*2.1)+.0018*Math.sin(t*5.3+1)),kmh=Math.abs(s.v)*3.6,dt=clamp(t-last,0,.1)
  last=t
  master.gain.setTargetAtTime(vol,t,.05)
  if(engine&&!running){running=true;starting=t;shot(startClip,.6)}
  if(!engine)running=false
  // The start clip already contains the catch and first idle, so the loops fade in under it.
  const warm=running?clamp((t-starting-.8)/1.3):0
  const shifting=race&&m.shiftTimer>0,push=shifting?.12:gas
  const set=(l,w,time=.04)=>{if(w||l.on)l.g.gain.setTargetAtTime(w*warm,t,time);l.on=w}
  const still=clamp((rpm-900)/900),under=1-still
  for(const kind in layers)layers[kind].forEach((l,i,list)=>{
   l.src.playbackRate.setTargetAtTime(rpm/l.rpm,t,.025) // no limits: they would let the loops drift out of step
   const w=weight(list,i,rpm)
   if(kind==='load')set(l,w*still*(.3+.7*push)*(race?.85:.8))
   else if(kind==='lift')set(l,w*still*(1-push)*clamp((5200-rpm)/1500)*.75)
   else if(kind==='bite')set(l,race?w*push*clamp((rpm-2600)/1400)*.75:0)
   else set(l,race?under*.95:0)
  })
  softIdle.src.playbackRate.setTargetAtTime(clamp(rpm/softIdle.rpm,.4,2),t,.03);softIdle.g.gain.setTargetAtTime(race?0:under*warm,t,.05)
  const loud=.55+.5*Math.min(1,rpm/6500)
  drive.gain.setTargetAtTime(race?1.2+2.2*push*loud:1,t,.04)
  engineBus.gain.setTargetAtTime((race?(touch?.2:.56):touch?.66:.42)*loud*(cabin?.8:1),t,.06)
  tone.frequency.setTargetAtTime(cabin?(race?1500:900)+push*(race?2200:900):(race?2600:1500)+push*5200+rpm*.35,t,.05)
  // Rally extras: turbo whistle, blow-off valve, bangs on the overrun and the whine of straight-cut gears.
  const spool=race&&running?gas*clamp((rpm-2200)/2800):0
  boost+=(spool-boost)*(1-Math.exp(-dt*(spool>boost?2.6:7)))
  whistle.o.frequency.setTargetAtTime(3200+boost*4300,t,.05);whistle.g.gain.setTargetAtTime(race?.011*boost*boost*(cabin?1.3:.8):0,t,.05)
  whine.o.frequency.setTargetAtTime(Math.max(40,Math.abs(s.v)*27),t,.03);whine.g.gain.setTargetAtTime(race?(cabin?.013:.004)*clamp(kmh/70)*(.45+.55*push):0,t,.06)
  if(race&&running){
   if(gasWas>.55&&gas<=.55){lifted=t;if(boost>.35)for(let i=0;i<3;i++)puff(t+.02+i*.045,3600-i*500,1500,1.1,.3*boost*(1-i*.25),.09+i*.04)}
   if(shifting&&!shiftWas&&gasWas>.5&&rpm>4500)bang(t+.03,.3)
   if(gas<.2&&rpm>3200&&t-lifted<1.4&&Math.random()<dt*9*(1-(t-lifted)/1.5))bang(t+.01,.1+Math.random()*.22)
  }
  gasWas=gas;shiftWas=shifting
  const roll=Math.min(1,(kmh/30)**1.2)*(.6+.4*Math.min(1,kmh/90))
  // On a loose road a slide is heard as the wheels ploughing: louder, deeper, more stones.
  const plough=surface==='gravel'||surface==='snow'?slip*Math.min(1,kmh/25):0
  for(const k of ROAD){
   road[k].g.gain.setTargetAtTime(k===surface?roll*(cabin?.32:.5)*(1+.9*plough):0,t,.12)
   road[k].src.playbackRate.setTargetAtTime(.75+Math.min(.6,kmh/200)-.12*plough,t,.1)
  }
  wind.g.gain.setTargetAtTime(Math.min(.6,(kmh/130)**2)*(cabin?.3:.8),t,.15)
  skid.src.playbackRate.setTargetAtTime(.83+Math.abs(s.v)*.04,t,.055)
  skid.g.gain.setTargetAtTime(.79*slip*(surface==='asphalt'?1:surface==='wet'?.45:.2),t,.049)
  // Loose stones flick into the arches more often the faster the car goes.
  if(surface==='gravel'&&kmh>8&&Math.random()<kmh/2400*(1+2.5*plough)){
   const d=stones.buffer.duration
   shot(stones,(.12+Math.random()*.24)*(cabin?1.2:.8),.9+Math.random()*.3,Math.random()*(d-.45),.18+Math.random()*.25)
  }
 }
 return {update,get context(){return ctx}}
}
