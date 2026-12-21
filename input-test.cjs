const {chromium}=require('../Ridge3D/node_modules/playwright-core'),assert=require('assert')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage()
 await p.addInitScript(()=>{window.device={id:'Test',axes:[0,1,0,0,0,1,1,0],buttons:Array(16).fill(0)};navigator.getGamepads=()=>[device]})
 await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href)
 await p.click('#device');await p.selectOption('#source',{index:3});await p.waitForTimeout(300);await p.click('#wizard')
 for(let [i,v] of [[0,1],[0,0],[6,-1],[6,1],[1,-1],[1,1]]){
  await p.evaluate(([i,v])=>device.axes[i]=v,[i,v]);await p.waitForTimeout(230)
 }
 console.log(await p.locator('#feed').innerText())
 assert.deepEqual(await p.locator('#axes select').evaluateAll(a=>a.map(e=>e.selectedIndex)),[0,6,1])
 await p.click('#hide');await p.evaluate(()=>device.axes[1]=-1);await p.waitForTimeout(220);await p.keyboard.press('4')
 await p.evaluate(()=>{device.axes[1]=1;device.axes[6]=-1});await p.waitForTimeout(900)
 console.log(await p.locator('#tele').innerText(),await p.locator('#speed').innerText())
 await p.click('#device');await p.selectOption('#source',{index:1});await p.click('#hide')
 await p.evaluate(()=>{device.axes[0]=-.5;device.buttons[6]=1});await p.waitForTimeout(200);await p.keyboard.press('4');await p.evaluate(()=>{device.buttons[6]=0;device.buttons[7]=.5});await p.waitForTimeout(500)
 console.log(await p.locator('#tele').innerText(),await p.locator('#speed').innerText())
 }finally{await b.close()}
})()
