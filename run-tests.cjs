const fs=require('fs'),{chromium}=require('../Ridge3D/node_modules/playwright-core'),esbuild=require('../Ridge3D/node_modules/esbuild')
const js=esbuild.buildSync({bundle:true,write:false,nodePaths:[require('path').resolve('../Ridge3D/node_modules')],stdin:{contents:fs.readFileSync('main.js','utf8')+'\n'+fs.readFileSync('tests.js','utf8'),resolveDir:process.cwd()}}).outputFiles[0].text
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage()
 await p.route('**/sim.js*',r=>r.fulfill({contentType:'text/javascript',body:js}))
 p.on('pageerror',e=>console.log(e.message))
 await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href)
 console.log(await p.evaluate(()=>window.tests()))
 }finally{await b.close()}
})()
