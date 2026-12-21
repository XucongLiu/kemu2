// Index order is shared with the stage generator and the trailer shot table.
export const BIOMES = [
 ['canyon','赤岩峡谷','Redrock Canyon','gravel','#ff703e',0],
 ['dunes','鸣沙之海','Singing Dunes','gravel','#f4bd57',0],
 ['marsh','水没森林','Sunken Grove','wet','#58c5a6',1],
 ['maple','红枫谷','Crimson Valley','asphalt','#ef5140',2],
 ['snow','霜峰垭口','Frostpeak Pass','snow','#99dbff',3],
 ['rain','午夜高架','Midnight Skyway','wet','#917fff',1,true],
 ['coast','帆影海岸','Sailboat Coast','asphalt','#3cc6fa',0],
 ['sakura','樱花岭','Blossom Ridge','asphalt','#ff8eb2',0]
].map(([id,zh,en,surface,accent,weather,night=false])=>({id,zh,en,surface,accent,weather,night}))
