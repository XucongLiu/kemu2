// Fully intercepted requests. No connector or wheel access.
const fs=require('fs'),assert=require('node:assert/strict')
const {chromium}=require('../Ridge3D/node_modules/playwright-core')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1280,height:800}})
  p.setDefaultTimeout(7500)
  const fake={id:'Thrustmaster Advance Racer',instance:7,haptic:true,feedback:'未启用',
    axes:[0,1,0,0,0,1],buttons:Array(25).fill(0),hat:[0,0],events:[]}
  const cmds=[],errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  await p.route('**/*',r=>{
   switch(new URL(r.request().url()).pathname){
   case '/':return r.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync('index.html')})
   case '/sim.js':return r.fulfill({contentType:'application/javascript',body:fs.readFileSync('sim.js')})
   case '/wheel':return r.fulfill({json:[fake]})
   case '/feedback':
    const d=r.request().postDataJSON();cmds.push(d);fake.feedback=d.enable?'运行中':'未启用'
    return r.fulfill({status:204})
   default:return r.abort()
   }
  })
  await p.addInitScript(()=>localStorage.setItem('k2cal2Thrustmaster Advance Racer',JSON.stringify({valid:true,axis:[0,1,5],base:[0,1,1],end:[1,-1,-1]})))
  await p.goto('http://127.0.0.1:18753/')
  await p.click('#device');await p.waitForFunction(()=>!document.getElementById('ff').disabled)
  assert.equal(cmds.length,0)
  await p.check('#ff');await p.waitForTimeout(140);assert.equal(cmds.length,0)
  await p.click('#hide');await p.waitForTimeout(860)
  assert(cmds.length>1&&cmds.every(d=>d.enable&&d.instance===7&&d.effort===.4&&d.speed===0))
  await p.keyboard.press('F8');await p.waitForTimeout(310)
  assert.equal(cmds.at(-1).enable,false)
  fake.axes[0]=1;await p.waitForFunction(()=>document.querySelector('#tele').textContent.includes('540°'))
  fake.axes[0]=-1;await p.waitForFunction(()=>document.querySelector('#tele').textContent.includes('-540°'))
  await p.click('#device');await p.waitForTimeout(240);assert(await p.isDisabled('#ff'))
  fake.axes[0]=0;await p.waitForFunction(()=>!document.getElementById('ff').disabled)
  await p.check('#ff');await p.click('#hide');await p.waitForTimeout(300)
  assert(cmds.at(-1).enable)
  await p.keyboard.press('Escape');await p.waitForTimeout(230);assert.equal(cmds.at(-1).enable,false)
  assert.deepEqual(errors,[])
  console.log('Intercepted browser checks passed: opt-in, off-centre inhibit, +540/-540, F8, pause')
 }finally{await b.close()}
})()
