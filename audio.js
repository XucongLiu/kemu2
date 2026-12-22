import {clips} from './sounds.js'
import {touch} from './device.js'
// Layered engine and road audio. Every clip is an ElevenLabs sound effect made for
// this game, except the tyre squeal (Freesound 71737, CC0). See assets/audio/CREDITS.md.
//
// Engine layers are crossfaded by rpm and throttle. ElevenLabs does not honour rpm
// numbers in prompts, so each layer is pitched from its measured firing frequency
// (native rpm = fundamental Hz x 30 for a four-cylinder), not from its prompt.
const ENGINE={idle:840,low:1890,mid:1870,high:1980,coast:1690,over:1860}
const ROAD=['asphalt','wet','gravel','snow']
const tri=(x,a,b,c)=>x<=a||x>=c?0:x<b?(x-a)/(b-a):(c-x)/(c-b)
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
 let ctx,engineBus,tone,master,layers={},road={},wind,skid,stones,startClip,starting=-9,running=false,ready=false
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
   const cut=ctx.createBiquadFilter(),lift=ctx.createBiquadFilter(),gain=ctx.createGain(),press=ctx.createDynamicsCompressor()
   cut.type='highpass';cut.frequency.value=110;lift.type='highshelf';lift.frequency.value=420;lift.gain.value=7;gain.gain.value=3.2
   press.threshold.value=-20;press.ratio.value=5;press.attack.value=.004;press.release.value=.16
   master.connect(cut).connect(lift).connect(gain).connect(press).connect(ctx.destination)
  }else master.connect(ctx.destination)
  tone=ctx.createBiquadFilter();tone.type='lowpass';tone.frequency.value=4000
  engineBus=ctx.createGain();engineBus.connect(tone).connect(master)
  const all=await Promise.all(Object.entries(clips).map(async([k,v])=>[k,await decode(v)]))
  const buf=Object.fromEntries(all)
  for(const k in ENGINE)layers[k]=loop(prepare(buf[k],true),engineBus)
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
 // surface: 'asphalt' | 'wet' | 'gravel' | 'snow'.
 function update(s,vol,slip,engine,cabin,surface='asphalt'){
  if(!ready)return
  const t=ctx.currentTime,m=s.chassis,rpm=Math.max(0,m.rpm),gas=Math.min(1,Math.max(0,m.gas)),kmh=Math.abs(s.v)*3.6
  master.gain.setTargetAtTime(vol,t,.05)
  if(engine&&!running){running=true;starting=t;shot(startClip,1.15)}
  if(!engine)running=false
  // The start clip already contains the catch and first idle, so the loops fade in under it.
  const warm=running?Math.min(1,Math.max(0,(t-starting-.8)/1.3)):0
  const on={idle:rpm<850?1:tri(rpm,0,850,1700),low:tri(rpm,850,1900,3300),mid:tri(rpm,1900,3300,5000),high:rpm>=5000?1:tri(rpm,3300,5000,1e5)}
  const off={idle:on.idle,coast:tri(rpm,850,1900,4200),over:rpm>=4200?1:tri(rpm,1900,4200,1e5)}
  const load=.25+.75*gas,lift=1-gas
  for(const k in layers){
   let w=k==='idle'?on.idle:(on[k]||0)*load+(off[k]||0)*lift
   w=Math.sqrt(Math.min(1,w))*warm
   layers[k].g.gain.setTargetAtTime(w*(k==='mid'||k==='high'?1.1:1),t,engine?.05:.12)
   layers[k].src.playbackRate.setTargetAtTime(Math.min(3.6,Math.max(.35,(rpm||ENGINE[k])/ENGINE[k])),t,.03)
  }
  engineBus.gain.setTargetAtTime(.4*(.8+.45*gas)*(.85+.3*Math.min(1,rpm/5000))*(cabin?.8:1),t,.06)
  tone.frequency.setTargetAtTime(cabin?1050+gas*700:Math.min(12000,2400+rpm*.8+gas*2200),t,.08)
  const roll=Math.min(1,(kmh/30)**1.2)*(.6+.4*Math.min(1,kmh/90))
  for(const k of ROAD){
   road[k].g.gain.setTargetAtTime(k===surface?roll*(cabin?.32:.5):0,t,.12)
   road[k].src.playbackRate.setTargetAtTime(.75+Math.min(.6,kmh/200),t,.1)
  }
  wind.g.gain.setTargetAtTime(Math.min(.6,(kmh/130)**2)*(cabin?.3:.8),t,.15)
  skid.src.playbackRate.setTargetAtTime(.83+Math.abs(s.v)*.04,t,.055)
  skid.g.gain.setTargetAtTime(.79*slip*(surface==='asphalt'?1:surface==='wet'?.45:.2),t,.049)
  // Loose stones flick into the arches more often the faster the car goes.
  if(surface==='gravel'&&kmh>8&&Math.random()<kmh/2400){
   const d=stones.buffer.duration
   shot(stones,(.35+Math.random()*.6)*(cabin?1.2:.8),.9+Math.random()*.3,Math.random()*(d-.45),.18+Math.random()*.25)
  }
 }
 return {update,layers,get context(){return ctx}}
}
