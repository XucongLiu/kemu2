// The page around the game on a phone. The game runs in a frame that is always landscape: when the
// phone is upright (or rotation is locked, or the browser cannot lock it, as on iPhone) the frame is
// turned a quarter turn, so holding the phone sideways just works. Touches arrive already rotated.
// Sound plays even with the iPhone's silent switch on; the frame asks for the same (audio.js).
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
document.addEventListener('DOMContentLoaded',()=>{
 document.querySelector('meta[name=viewport]').content='width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover'
 const style=document.createElement('style')
 style.textContent=`html,body{margin:0;height:100%;overflow:hidden;background:#140d09;overscroll-behavior:none;touch-action:none}
 iframe{position:fixed;left:0;top:0;border:0;transform-origin:0 0}
 #edge{position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}`
 const edge=document.createElement('div');edge.id='edge'
 const game=document.createElement('iframe'),url=new URL(location.href)
 url.searchParams.set('framed','')
 game.allow='fullscreen; autoplay; screen-wake-lock; accelerometer; gyroscope';game.title=document.title;game.src=url.href
 document.body.replaceChildren(edge,game);document.head.append(style)

 function fit(){
  const w=innerWidth,h=innerHeight,turned=h>w,c=getComputedStyle(edge)
  const [t,r,b,l]=['Top','Right','Bottom','Left'].map(k=>parseFloat(c['padding'+k])||0)
  game.style.width=(turned?h:w)+'px';game.style.height=(turned?w:h)+'px'
  game.style.transform=turned?`translateX(${w}px) rotate(90deg)`:''
  game.contentWindow?.postMessage({k2:'insets',...(turned?{l:t,t:r,r:b,b:l}:{l,t,r,b})},'*')
 }
 addEventListener('resize',fit);addEventListener('orientationchange',()=>setTimeout(fit,250));fit()

 addEventListener('message',e=>{
  if(e.source!==game.contentWindow)return
  if(e.data?.k2==='ready')fit()
  if(e.data?.k2==='fullscreen'&&!document.fullscreenElement){
   const page=document.documentElement,go=page.requestFullscreen||page.webkitRequestFullscreen
   // iPhone Safari has no fullscreen for pages; the turned frame covers it there.
   if(go)Promise.resolve(go.call(page,{navigationUI:'hide'})).then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})
  }
 })
})
