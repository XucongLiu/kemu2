// The co-driver's voice: recorded words, joined into calls and played through the game's own audio.
// Each voice is its own script (voice-<name>.js, made by tools/pack-voice.cjs), fetched when first needed.
import {touch} from './device.js'
const GAP=.035,LATE=1.4,LEVEL=touch?1.3:1
export function voice(context){
 const sets={}
 let playing=[],end=0,ctx,remark=false
 function load(name){
  return sets[name]??=(async()=>{
   if(!window.k2voice?.[name])await new Promise((ok,no)=>{
    const s=document.createElement('script');s.src='voice-'+name+'.js?v=1';s.onload=ok;s.onerror=no;document.head.append(s)
   })
   const [words,data]=window.k2voice[name];delete window.k2voice[name]
   const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0)),decode=c=>c.decodeAudioData(bytes.slice().buffer)
   // Decoded at its own rate it takes half the memory; a browser that refuses that gets the usual way.
   const buffer=await (async()=>decode(new OfflineAudioContext(1,1,24000)))().catch(()=>decode(context()))
   return sets[name]={words,buffer}
  })().catch(()=>{setTimeout(()=>delete sets[name],5000);return null})
 }
 function hush(){
  for(const p of playing){p.g.gain.cancelScheduledValues(0);p.g.gain.setTargetAtTime(0,ctx.currentTime,.012);p.src.stop(ctx.currentTime+.08)}
  playing=[];end=0
 }
 const api={
  heard:[],load,hush,
  get talking(){return !!ctx&&ctx.currentTime<end},
  // keys: the words of one call, in order. chat: a remark, which waits for silence and gives way to any call.
  // True if it was said.
  say(name,keys,volume,chat){
   ctx=context();const set=sets[name]
   if(!name||!volume||!ctx||ctx.state!=='running')return false
   if(!set?.buffer){load(name);return false}
   if(chat&&api.talking)return false
   // Finish the last call first, unless that would make this one late.
   if(remark||end-ctx.currentTime>LATE)hush()
   remark=!!chat
   playing=playing.filter(p=>p.end>ctx.currentTime)
   let t=Math.max(ctx.currentTime+.01,end&&end+.06)
   const g=ctx.createGain();g.gain.value=volume*LEVEL;g.connect(ctx.destination)
   for(const k of keys){
    const w=set.words[k];if(!w)continue
    const src=ctx.createBufferSource();src.buffer=set.buffer;src.connect(g)
    // Some phones keep the silence MP3 adds at the front, so play a little past the word's end.
    src.start(t,w[0],w[1]+.06);t+=w[1]+GAP;playing.push({src,g,end:t})
   }
   end=t;api.heard.push(keys.join(' '));if(api.heard.length>200)api.heard.shift()
   return true
  }
 }
 return api
}
