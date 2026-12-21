const fs=require('fs'),{chromium}=require('../Ridge3D/node_modules/playwright-core'),esbuild=require('../Ridge3D/node_modules/esbuild')
const js=esbuild.buildSync({bundle:true,write:false,nodePaths:[require('path').resolve('../Ridge3D/node_modules')],stdin:{contents:fs.readFileSync('main.js','utf8')+'\n'+fs.readFileSync('tests.js','utf8')+'\n'+fs.readFileSync('hardware-tests.js','utf8')+'\n'+fs.readFileSync('route-tests.js','utf8'),resolveDir:process.cwd()}}).outputFiles[0].text
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage()
 await p.route('**/sim.js*',r=>r.fulfill({contentType:'text/javascript',body:js}))
 p.on('pageerror',e=>console.log(e.message))
 await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href)
 const results=await p.evaluate(()=>[window.tests(),window.hardwareTests(),window.dynamicsTest(),window.routeTests()]);console.log(results);if(results[0].some((row,i)=>row[2]!==100||([3,5,6,7].includes(i)&&!row[3])))throw Error('Course regression')
 }finally{await b.close()}
})()

