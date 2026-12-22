// Music: menu loop, silent yard and road test, rally loop, faster loop in the last sector, clean seams.
// Run: node tests/music-check.cjs [desktop|phone]
const path=require('node:path'),fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict')
let pw;try{pw=require('playwright-core')}catch{pw=require('../../Ridge3D/node_modules/playwright-core')}
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css'}
const IPHONE='Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'
async function check(b,home,phone){
 const c=await b.newContext(phone?{viewport:{width:844,height:390},isMobile:true,hasTouch:true,userAgent:IPHONE}:{viewport:{width:1280,height:720}})
 const page=await c.newPage(),errors=[],asked=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{const m=r.url().match(/music-(\w+)\.js/);if(m)asked.push(m[1])})
 await page.addInitScript(()=>{
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...a){if(this.buffer?.numberOfChannels===2)(window.songs??=[]).push(this);return start.apply(this,a)}
 })
 await page.goto(home+'?menu');await page.waitForTimeout(800)
 const g=phone?page.frames().find(f=>f!==page.mainFrame()):page.mainFrame()
 await g.waitForFunction(()=>window.kemu)
 const heard=n=>g.waitForFunction(n=>kemu.music[0]===n&&(n===null||kemu.music[1]>.05),n,{timeout:15000})
 // What plays after the loop end must be what plays after the loop start.
 const seam=()=>g.evaluate(()=>{
  const s=songs.at(-1),d=s.buffer.getChannelData(0),r=s.buffer.sampleRate,a=Math.round(s.loopStart*r),b=Math.round(s.loopEnd*r)
  let xy=0,xx=0,yy=0
  for(let i=-Math.round(.1*r);i<.15*r;i++){xy+=d[a+i]*d[b+i];xx+=d[a+i]**2;yy+=d[b+i]**2}
  return [xy/Math.sqrt(xx*yy),s.buffer.duration-s.loopEnd]
 })
 assert.deepEqual(asked,[],'nothing is fetched before the first tap')
 await (phone?page.touchscreen.tap(120,268):page.mouse.click(180,480));await heard('menu')
 const seams=[await seam()]
 await g.evaluate(()=>kemu.play({kind:'yard',license:'C2',mode:'single',item:0}));await heard(null)
 await g.evaluate(()=>kemu.play({kind:'road',license:'C2'}));await page.waitForTimeout(500);await heard(null)
 await g.evaluate(()=>kemu.play({kind:'rally',license:'C2',biome:0}));await heard('rally');seams.push(await seam())
 await g.evaluate(()=>{kemu.lap.gate=3});await heard('final');seams.push(await seam())
 await g.evaluate(()=>kemu.reset());await heard('rally')
 console.log(phone?'phone':'desktop','seams',JSON.stringify(seams.map(s=>s.map(v=>+v.toFixed(3)))),'fetched',asked.join(' '))
 for(const [same,room] of seams){assert(same>.9,'seam matches');assert(room>.15,'audio continues past the loop end')}
 assert.deepEqual(errors,[]);await c.close()
}
;(async()=>{
 const server=http.createServer((q,r)=>{
  const f=path.join(root,decodeURI(q.url.split('?')[0]).replace(/\/$/,'/index.html'))
  if(!f.startsWith(root)||!fs.existsSync(f))return r.writeHead(404).end()
  r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)
 }).listen(0,'127.0.0.1')
 await new Promise(r=>server.once('listening',r))
 const b=await pw.chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']})
 try{
  for(const k of process.argv[2]?[process.argv[2]]:['desktop','phone'])await check(b,'http://127.0.0.1:'+server.address().port+'/',k==='phone')
  console.log('Music OK')
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
