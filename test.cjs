const {chromium}=require('../Ridge3D/node_modules/playwright-core')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1280,height:760}})
 p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))})
 await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href)
 await p.waitForTimeout(500);await p.screenshot({path:'cockpit.png'})
 await p.keyboard.down('s');await p.waitForTimeout(200);await p.keyboard.press('2');await p.keyboard.up('s');await p.keyboard.down('d')
 await p.waitForTimeout(1400);await p.keyboard.up('d');console.log(await p.locator('footer').innerText())
 await p.keyboard.press('c');await p.screenshot({path:'chase.png'});await p.keyboard.press('c')
 for(let i=0;i<4;i++){await p.selectOption('#item',{index:i});await p.waitForTimeout(150);console.log(await p.locator('#guide').innerText())}
 await p.selectOption('#license',{index:1});await p.selectOption('#item',{index:4});await p.waitForTimeout(200);console.log(await p.locator('#guide').innerText())
 }finally{await b.close()}
})()
