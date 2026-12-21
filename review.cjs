const {chromium}=require('../Ridge3D/node_modules/playwright-core')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1360,height:800}})
 p.setDefaultTimeout(18000)
 p.on('pageerror',e=>console.log(e.stack));p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,200))})
 await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href)
 async function shot(n){await p.waitForTimeout(380);await p.screenshot({path:n+'.png'})}
 await shot('cockpit')
 await p.keyboard.press('c');await shot('chase')
 await p.keyboard.press('c');await shot('plan')
 await p.selectOption('#item',{index:2});await p.keyboard.press('c');await shot('curve')
 }finally{await b.close()}
})()


