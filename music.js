import {touch} from './device.js'
// Background music: one loop for the menu, one for rally, and a faster one for the last rally sector.
// Each track is its own script (music-<name>.js), fetched only when it is first needed.
const LEVEL=touch?{menu:1.5,rally:1,final:1}:{menu:.8,rally:.5,final:.5}
const BAR=240/160
export function music(){
 const tracks={}
 let ctx,now=null,playing=null
 function load(name){
  return tracks[name]??=(async()=>{
   if(!window.k2music?.[name])await new Promise((ok,no)=>{
    const s=document.createElement('script');s.src='music-'+name+'.js?v=1';s.onload=ok;s.onerror=no;document.head.append(s)
   })
   const [start,end,data]=window.k2music[name];delete window.k2music[name]
   const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer
   // Phones decode at 32 kHz: a third less memory, and no difference on their speakers.
   return {start,end,buffer:await (touch?new OfflineAudioContext(2,1,32000):ctx).decodeAudioData(bytes)}
  })().catch(()=>{setTimeout(()=>delete tracks[name],5000);return null})
 }
 function fade(p,at,time){
  p.g.gain.cancelScheduledValues(at);p.g.gain.setTargetAtTime(0,at,time/4);p.src.stop(at+time*2)
 }
 async function change(name){
  now=name
  const track=name&&await load(name)
  if(now!==name||name&&!track)return
  const t=ctx.currentTime,old=playing
  // The last sector comes in on a bar line of the rally loop.
  const at=track&&name==='final'&&old?.name==='rally'?old.at+Math.ceil((t+.05-old.at)/BAR)*BAR:t+.02
  if(old)fade(old,at,name==='final'?.12:.7)
  playing=null
  if(touch)for(const k in tracks)if(k!==name&&!(name==='rally'&&k==='final'))delete tracks[k]
  if(!track)return
  const src=ctx.createBufferSource(),g=ctx.createGain()
  src.buffer=track.buffer;src.loop=true;src.loopStart=track.start;src.loopEnd=track.end
  g.gain.value=0;src.connect(g).connect(ctx.destination);src.start(at)
  playing={name,src,g,at}
  if(name==='rally')load('final')
 }
 const hush=()=>{if(playing){playing.g.gain.cancelScheduledValues(0);playing.g.gain.value=0}}
 addEventListener('blur',hush);addEventListener('pagehide',hush)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()})
 return {
  // name: 'menu' | 'rally' | 'final' | null. vol 0..1.
  update(context,name,vol){
   if(!context||context.state!=='running')return
   ctx=context
   if(!vol&&!playing)name=null
   if(name!==now)change(name)
   if(playing&&ctx.currentTime>=playing.at)playing.g.gain.setTargetAtTime(playing.name===now||now==='final'?vol*LEVEL[playing.name]:0,ctx.currentTime,playing.name==='final'?.03:.25)
  },
  get track(){return playing?.name??null},get level(){return playing?playing.g.gain.value:0}
 }
}
