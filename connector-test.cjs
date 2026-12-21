const {chromium}=require('../Ridge3D/node_modules/playwright-core')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1280,height:760}})
 p.on('pageerror',e=>console.log(e.message))
 await p.goto('http://127.0.0.1:18753/')
 await p.click('#device');await p.waitForTimeout(500)
 console.log(await p.locator('#idx').innerText(),await p.locator('#raw').innerText())
 await p.selectOption('#source',{index:0});await p.click('#hide');await p.waitForTimeout(300)
 await p.screenshot({path:'cockpit.png'})
 await p.keyboard.press('c');await p.waitForTimeout(250);await p.screenshot({path:'chase.png'})
 await p.keyboard.press('s');await p.keyboard.down('s');await p.keyboard.press('4');await p.keyboard.up('s');await p.waitForTimeout(1200)
 console.log(await p.locator('#gear .active').innerText(),await p.locator('#speed').innerText())
 await p.keyboard.down('s');await p.waitForTimeout(700);console.log('stop',await p.locator('#speed').innerText())
 }finally{await b.close()}
})()
