window.hardwareTests=()=>{
 const check=(test,msg)=>{if(!test)throw Error(msg)}
 let dev={id:'Thrustmaster Advance Racer',axes:[0,1,0,0,0,1,1,0],buttons:Array(25).fill(0),hat:[0,0],events:[]}
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[dev]})
 reset();src.selectedIndex=3;src.onchange();inputs();conf.valid=true;inputs()
 let count=0
 function key(k){dev.buttons[k-1]=1;inputs();dev.buttons[k-1]=0;inputs();count++}
 key(6);check(gear==='P','unbraked shift')
 dev.axes[5]=-1
 key(2);check(gear==='R','paddle up '+[brake,gear,block,warning])
 key(1);check(gear==='P','paddle down')
 key(6);check(gear==='D','D')
 key(5);check(gear==='R','R')
 key(4);check(park,'parking brake')
 key(3);check(mode===1,'camera')
 key(9);check(signal===-1,'right signal');key(10);check(signal===1,'left signal')
 key(8);check(paused,'pause');key(8);check(!paused,'resume')
 key(13);check(document.body.classList.contains('minimal'),'HUD');key(13)
 for(let k of [22,23]){
  dev.buttons[k-1]=1;inputs();check(glance===(k===22?1:-1),'glance '+k)
  dev.buttons[k-1]=0;inputs();check(glance===0,'glance release')
 }
 for(let [x,y,z] of [[-1,0,1],[1,0,3],[0,1,2],[0,-1,0]]){
  dev.hat=[x,y];inputs();check(focus===z,'D-pad '+x+' '+y);dev.hat=[0,0];inputs()
 }
 for(let [neg,pos,click,a,b] of [[15,14,11,0,1],[16,17,12,2,8],[18,19,24,4,3],[20,21,25,6,5]]){
  key(pos);check(view[a]===defaults[a]+1,'plus '+pos)
  key(neg);check(view[a]===defaults[a],'minus '+neg)
  key(click);key(pos);check(view[b]===defaults[b]+1,'encoder toggle '+click)
  key(neg);key(click)
 }
 dev.events=[[1,14],[2,14],[3,15]];inputs();inputs();check(view[0]===defaults[0]+1,'pulse queue')
 const clock=performance.now.bind(performance)
 dev.buttons[6]=1;inputs()
 Object.defineProperty(performance,'now',{configurable:true,value:()=>clock()+1300})
 inputs();delete performance.now
 check(!park&&gear==='P','hold reset')
 dev.buttons[6]=0;inputs()
 $('device').click();$('binds').children[4].click();key(4);dialog.close();key(4);check(mode===1,'button remap')
 return {buttons:25,hatDirections:4,queue:true,remap:true}
}
window.dynamicsTest=()=>{
 const values=[]
 function tick(n){
  for(let i=0;i<n;i++)step(.01)
  let m=state.chassis
  values.push([state.v,m.pitch,m.roll,m.yawRate,m.lift].map(v=>Number(v.toFixed(5))))
 }
 function assert(x,msg){if(!x)throw Error(msg+JSON.stringify(values))}
 reset();steer=gas=clutch=brake=0;pad=null;gear='D'
 tick(300);assert(state.v>1&&state.v<1.6,'creep')
 gas=1;tick(50);assert(state.chassis.pitch>.009,'pitch')
 steer=1;tick(110);assert(state.chassis.roll<-.01,'roll')
 gas=0;steer=0;brake=1;tick(35);assert(state.chassis.pitch<-.02,'dive')
 tick(320);assert(state.v===0&&abs(state.chassis.pitch)<.002,'settle')
 manual=true;item=4;reset();state.z=-9;gear='N';brake=0;tick(70);assert(state.v<-.45,'rollback')
 park=true;tick(100);assert(state.v===0,'hill brake')
 return values
}

