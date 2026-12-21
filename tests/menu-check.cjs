const path=require('node:path'),url=require('node:url'),assert=require('node:assert/strict')
let pw;try{pw=require('playwright-core')}catch{pw=require('../../Ridge3D/node_modules/playwright-core')}
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
 try{
 const errors=[]
 const p=await b.newPage({reducedMotion:'reduce'})
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 await p.goto(url.pathToFileURL(path.resolve(__dirname,'../index.html')).href+'?capture&menu')
 for(const [width,height] of [[1440,900],[1280,720],[390,844],[844,390]]){
  await p.setViewportSize({width,height})
  const layout=await p.evaluate(()=>{
   const root=document.querySelector('#kmenu')
   const tap=key=>{for(let type of ['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(type,{key,cancelable:true,bubbles:true}))}
   const overflows=[]
   const test=name=>{
    const col=root.querySelector('.km-col,.km-title-hero')
    const scroll=root.querySelector('.km-scroll')
    if(!col)throw Error('Missing '+name)
    const b=col.getBoundingClientRect()
    if(b.left< -2||b.right>innerWidth+2||b.bottom>innerHeight+2||b.top< -2||scroll&&scroll.clientHeight<74)
     overflows.push([name,b.left,b.right,b.top,b.bottom,scroll?.clientHeight])
   }
   for(let i=0;i<2;i++){
    test('title');tap('Enter');test('main')
    for(let n of [0,1,2,4]){
     tap('Home')
     for(let k=0;k<n;k++)tap('ArrowDown')
     tap('Enter')
     test('screen'+n)
     if(n===2){
      const names=new Set()
      for(let j=0;j<8;j++){
       names.add(root.querySelector('.km-biome-name')?.textContent)
       tap('e')
      }
      if(names.size!==8)throw Error('Biome selector '+[...names]+' in '+root.textContent.slice(0,100))
     }
     tap('Escape')
    }
    tap('Escape');tap('l')
   }
   return {overflows,lang:document.documentElement.lang}
  })
  console.log(width,layout)
  assert.deepEqual(layout.overflows,[])
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
