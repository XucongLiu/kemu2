// Index order is shared with the stage generator and the trailer shot table.
export const BIOMES = [
 ['canyon','赤岩峡谷','Redrock Canyon','gravel','#ff703e',0,false,251],
 ['dunes','鸣沙之海','Singing Dunes','gravel','#f4bd57',0,false,233],
 ['marsh','水没森林','Sunken Grove','wet','#58c5a6',1,false,175],
 ['maple','红枫谷','Crimson Valley','asphalt','#ef5140',2,false,184],
 ['snow','霜峰垭口','Frostpeak Pass','snow','#99dbff',3,false,300],
 ['rain','午夜高架','Midnight Skyway','wet','#917fff',1,true,157],
 ['coast','帆影海岸','Sailboat Coast','asphalt','#3cc6fa',0,false,155],
 ['sakura','樱花岭','Blossom Ridge','asphalt','#ff8eb2',0,false,155]
].map(([id,zh,en,surface,accent,weather,night,gold])=>({id,zh,en,surface,accent,weather,night,gold}))
// Gold is the demo driver's own time plus about a second; silver and bronze allow 12 % and 30 % more.
export const goals=b=>[['gold',b.gold],['silver',Math.round(b.gold*1.12)],['bronze',Math.round(b.gold*1.3)]].map(([id,time])=>({id,time}))
export const medalOf=(b,t)=>t==null?'':goals(b).find(g=>t<=g.time)?.id??''
