import {alias} from './device.js'
export let lang='zh'
try{const v=JSON.parse(localStorage.getItem('k2lang'));if(v==='en'||v==='zh')lang=v}catch{}

export const EN={
 // Standard terms & static HTML (index.html)
 'iKun驾校 · 科目二、科目三与拉力赛':'iKun Driving School · Yard, Road Test & Rally',
 'iKun驾校':'iKun Driving School',
 '科目二':'Driving Test Part 2',
 '科目二  /  训练场':'Driving Test Part 2  /  Yard',
 '自动挡':'automatic',
 '手动挡':'manual',
 'C2 自动挡':'C2 automatic',
 'C1 手动挡':'C1 manual',
 '单项练习':'Single drill',
 '全场连练':'Full course',
 '拉力赛段':'Rally stage',
 '拉力赛段 8 km':'Rally stage 8 km',
 '模拟考试':'Mock exam',
 '驾驶室':'Cabin',
 '跟车':'Chase',
 '俯视':'Top-down',
 '驾驶室 C':'Cabin C',
 '跟车 C':'Chase C',
 '俯视 C':'Top-down C',
 '春 · 晴':'Spring · Clear',
 '夏 · 雨':'Summer · Rain',
 '秋 · 叶':'Autumn · Leaves',
 '冬 · 雪':'Winter · Snow',
 '座椅与后视镜':'Seat & mirrors',
 '输入设置':'Input settings',
 '全场路线 · 北朝上':'Full course map · North up',
 'F8 停止力反馈':'F8 Stop force feedback',
 '◀ 左灯':'◀ Left',
 '右灯 ▶':'Right ▶',
 '手刹':'Handbrake',
 '转向灯':'Indicator',
 'W / S 油门制动　A / D 转向　Q / E 转向灯　空格 手刹':'W / S Gas & brake · A / D Steer · Q / E Indicators · Space Handbrake',
 '重练 R':'Restart R',
 '下一项 →':'Next →',
 '完成':'Done',
 '场地环境':'Environment',
 '春':'Spring',
 '晴朗':'Clear',
 '夏':'Summer',
 '降雨':'Rain',
 '秋':'Autumn',
 '落叶':'Leaves',
 '冬':'Winter',
 '飘雪':'Snow',
 '夜间训练 · 自动开启近光灯和尾灯':'Night driving · Auto headlights & taillights',
 '发动机与轮胎声':'Engine & tire audio',
 '发动机、路面、风声与碎石音效由 ElevenLabs 为本游戏生成，按转速和油门分层混音。轮胎尖叫取自':'Engine, road, wind and gravel audio generated for this game with ElevenLabs, layered by RPM and throttle. Tire squeal from',
 '（CC0）。':' (CC0).',
 '冬季训练道路已清雪。急刹或快速转弯会留下轮胎印。':'Winter training roads are cleared of snow. Hard braking or sharp turns leave tire marks.',
 '清除胎印':'Clear tire marks',
 '输入设备与标定':'Input devices & calibration',
 '键盘':'Keyboard',
 '游戏手柄':'Gamepad',
 '方向盘 · Windows 连接器':'Wheel · Windows connector',
 '方向盘 · 浏览器':'Wheel · Browser',
 '自动识别 · 回正并松开踏板后点击':'Auto-detect · Center wheel & release pedals, then click',
 '记录回正与松开位置':'Record center & idle',
 '采集满舵与踏板行程':'Capture full lock & pedal travel',
 '先选择方向盘、油门和制动轴。方向盘回正、双脚松开后记录零位。再开始采集，打满左右方向并分别踩到底，最后保存。设置会在本机保留。':'Select the steering, throttle and brake axes first. Center the wheel and release both pedals, then record center. Start capturing, turn full lock left and right, press each pedal to the floor, and save. Settings are stored locally.',
 '手柄：左摇杆转向，RT 油门，LT 刹车，LB/RB 换挡，A 手刹，Y 视角。':'Gamepad: Left stick steers, RT throttle, LT brake, LB/RB shift, A handbrake, Y camera.',
 'T598P · 力反馈':'T598P · Force feedback',
 '请在驱动中设为 1080°（左右各 540°）。标定后停车、回正，握稳方向盘再勾选。点击完成后生效。F8 立即关闭，切换窗口、暂停、打开设置或重练会解除。':'Set wheel rotation to 1080° (540° each side) in the driver. After calibration, stop the car, center the wheel, hold it firmly, then enable. Active once you click Done. Press F8 to stop immediately; switching tabs, pausing, opening settings or restarting disengages it.',
 '低速阻力':'Low-speed resistance',
 '行驶回正':'Self-centering',
 'T598P · PC 按键分配与测试':'T598P · PC button bindings & test',
 '编号对应 PC 模式说明书，从 1 开始。点击一项，再按下方向盘按键即可重新绑定。S 切换编码器颜色，按编码器上方的 P 切换调整对象。方向键放大镜面，再按一次还原。':'Numbers match the PC-mode manual, starting from 1. Click an action, then press a wheel button to rebind. Press S to switch encoder color and P above the encoder to toggle what it adjusts. D-pad zooms mirrors; press again to reset.',
 '按下方向盘按键进行测试':'Press a wheel button to test',
 '恢复 PC 默认分配':'Reset PC defaults',
 'C2：踩住制动换挡，松刹车缓行。数字 1–4 对应 P、R、N、D。C1：Shift 离合器，0 空挡，1–5 前进挡，B 倒挡，I 点火。按 Esc 暂停，H 精简界面。模拟考试仅作训练参考。':'C2: Hold brake to shift, release to creep. Keys 1–4 select P, R, N, D. C1: Shift clutch, 0 neutral, 1–5 forward gears, B reverse, I ignition. Esc pauses, H toggles minimal HUD. Mock exam is for practice only.',
 '驾驶位置与镜面调节':'Driving position & mirrors',
 '鼠标拖动驾驶室画面转头，双击回正。三面镜子实时显示车辆后方。单位为厘米和度。':'Drag inside the cabin view to look around; double-click to recenter. All three mirrors show live rear views. Units are centimeters and degrees.',
 '恢复默认':'Reset defaults',

 // Exercises, HUD, calibration, exam & rally (main.js & rally.js)
 '倒车入库':'Reverse parking',
 '侧方停车':'Parallel parking',
 '曲线行驶':'S-curve',
 '直角转弯':'Right-angle turn',
 '坡道定点停车和起步':'Hill stop and start',
 '视点高度':'Eye height',
 '座椅前后':'Seat fore-aft',
 '垂直视角':'Vertical FOV',
 '左镜外偏':'Left mirror pan',
 '左镜下倾':'Left mirror tilt',
 '右镜外偏':'Right mirror pan',
 '右镜下倾':'Right mirror tilt',
 '中央镜左右':'Center mirror pan',
 '中央镜下倾':'Center mirror tilt',
 '已暂停 · Esc 或选项键继续':'Paused · Press Esc or Options to resume',
 '启动发动机':'Engine started',
 '转向':'Steering',
 '油门':'Throttle',
 '制动':'Brake',
 '轴 {n}':'Axis {n}',
 '反转':'Invert',
 '请先连接并选择方向盘。':'Please connect and select a steering wheel first.',
 '请回正方向盘并松开踏板':'Center the wheel and release pedals',
 '自动识别完成 · 重新标定':'Auto-detect complete · Recalibrate',
 '向右打满方向盘，再回正':'Turn wheel full right, then center',
 '踩到底并松开油门':'Press throttle to the floor and release',
 '踩到底并松开制动':'Press brake to the floor and release',
 '请先连接设备，并选择三个不同的有效轴。':'Connect your device and choose three distinct valid axes first.',
 '请先记录零位。':'Record center position first.',
 '三个轴均需产生明显变化，请继续转动和踩踏。':'All three axes must move noticeably; keep turning the wheel and pressing the pedals.',
 '保存标定':'Save calibration',
 '键盘模式':'Keyboard mode',
 '请从 Start-Wheel.cmd 启动方向盘连接器':'Launch the wheel connector via Start-Wheel.cmd',
 '未检测到设备，请按一下设备按钮':'No device detected; press a button on your device',
 '标准手柄':'Standard gamepad',
 '正在采集，请打满左右方向并分别踩下两踏板':'Capturing: turn full lock both ways and floor both pedals',
 '已标定':'Calibrated',
 '已记录零位，请采集行程':'Center recorded; capture travel next',
 '请完成标定后行驶':'Finish calibration before driving',
 '按键':'Buttons',
 '请先停车':'Stop the car first',
 '请先将车辆停稳':'Bring the car to a full stop first',
 '按住 Shift 踩离合换挡':'Hold Shift (clutch) to shift gears',
 '踩住制动 S 再换挡':'Hold S (brake) to shift gears',
 'iKun拉力 · 山麓赛段':'iKun Rally · Foothills Stage',
 'iKun拉力 · 山麓赛段  /  {zone}':'iKun Rally · Foothills Stage  /  {zone}',
 '全场连练  /  0{n}  {name}':'Full course  /  0{n}  {name}',
 '{mode}  /  {name}':'{mode}  /  {name}',
 '自由练习':'Free practice',
 '退出考试':'Exit exam',
 '终点区':'Finish zone',
 '请先通过当前项目':'Pass the current maneuver first',
 '发动机熄火，踩离合按 I 点火':'Engine stalled — hold clutch and press I to restart',
 '已离开训练区域，请按 R 重练':'Out of bounds — press R to restart',
 '撞上障碍物':'Hit obstacle',
 '新纪录！':'New record!',
 '最佳 {time}':'Best {time}',
 '首次完赛':'First finish',
 '完赛 · {time}  ·  {detail}  ·  按 R 重跑':'Finished · {time}  ·  {detail}  ·  Press R to retry',
 '已偏离赛道 · 按 R 回到检查点':'Off track · Press R for checkpoint',
 '回到检查点 · 罚时 5 秒':'Reset to checkpoint · +5s penalty',
 '回到起点':'Reset to start',
 '{msg}  −{n} 分':'{msg}  −{n} pts',
 '本次未通过 · 按 R 重新考试':'Exam failed · Press R to retry',
 '熄火':'Engine stalled',
 '车轮压线':'Wheel on line',
 '项目超时':'Time limit exceeded',
 '车身出线':'Body over line',
 '驶出未开左转向灯':'Left indicator not used on exit',
 '未开左转向灯':'Left indicator not used',
 '未开右转向灯':'Right indicator not used',
 '未定点停车':'Missed stop line',
 '后溜超过 30 厘米':'Rolled back over 30 cm',
 '中途停车':'Mid-maneuver stop',
 '倒车前两前轮未过控制线':'Reversed before both front wheels crossed the control line',
 '未按规定路线行驶':'Did not follow the prescribed route',
 '倒库不入':'Failed to reverse into the bay',
 '车身触碰库位边线':'Body touched a parking space boundary',
 '停车后车身出线':'Stopped with the body outside the parking space',
 '未使用二挡及以上':'Did not use second gear or higher',
 '踩离合，挂2挡':'Press the clutch and select second gear',
 '减速至 1–2 公里/小时，缓慢靠近停车线':'Slow to 1–2 km/h and ease up to the stop line',
 '挂 2 挡或更高挡位，沿 S 弯行驶':'Use second gear or higher through the S-curve',
 '挂 2 挡或更高挡位，直行进入曲线':'Use second gear or higher and enter the S-curve straight',
 '转弯后未关闭转向灯':'Indicator left on after the turn',
 '关闭转向灯，继续直行':'Switch off the indicator and continue straight',
 '停车未对准停车线':'Stopped off the target line',
 '车身距右侧边线超过 30 厘米':'Body more than 30 cm from the right edge line',
 '车身距右侧边线超过 50 厘米':'Body more than 50 cm from the right edge line',
 '未拉紧手刹':'Moved off without setting the handbrake',
 '起步后溜超过 10 厘米':'Rolled back more than 10 cm when starting',
 '起步超过 30 秒':'Took more than 30 seconds to move off',
 '挂 R 挡，向右倒入车库并停稳':'Shift to R, reverse right into the bay and stop',
 '挂 D 挡，向左驶出至控制线':'Shift to D, pull out left past the control line',
 '挂 1 挡，向左驶出至控制线':'Shift to 1, pull out left past the control line',
 '挂 R 挡，向左倒入车库并停稳':'Shift to R, reverse left into the bay and stop',
 '向右驶出车库，返回起点':'Exit right and return to the start',
 '挂 R 挡，倒入右侧车位并停稳':'Shift to R, reverse into the right bay and stop',
 '开左转向灯，挂 D 挡驶出车位':'Turn on left indicator, shift to D and exit',
 '开左转向灯，挂 1 挡驶出车位':'Turn on left indicator, shift to 1 and exit',
 '沿 S 弯行驶，保持车轮在线内':'Follow the S-curve and keep wheels inside the lines',
 '开右转向灯，向右转弯后直行':'Turn on right indicator, turn right and straighten out',
 '前保险杠对准中间黄线后停车':'Align front bumper with the center yellow line and stop',
 '拉起手刹，准备坡道起步':'Engage handbrake and prepare for hill start',
 '松手刹，平稳驶上坡顶':'Release handbrake and climb smoothly over the crest',
 '向左倒车入库，停稳':'Reverse left into the bay and stop',
 '右转出库，越过南侧控制线':'Turn right out of the bay past the south control line',
 '向右倒车入库，停稳':'Reverse right into the bay and stop',
 '再次右转出库，向南行驶':'Turn right out of the bay again and head south',
 '直行越过车位，停车后挂倒挡':'Drive past the bay, stop, then shift to reverse',
 '开左转向灯，左转后直行':'Turn on left indicator, turn left and straighten out',
 '沿选定车道向西行驶，越过终点线':'Follow your lane west across the finish line',
 '沿坡道下行，越过终点线':'Drive down the slope across the finish line',
 '项目完成 · {score} 分':'Maneuver complete · {score} pts',
 '模拟考试结束 · {score} 分':'Mock exam complete · {score} pts',
 '项目完成 · {score} 分，点击下一项':'Maneuver complete · {score} pts — click Next',
 '已抵达终点':'Finish reached',
 '全场完成 · {score} 分 · 按 R 再练':'Full course complete · {score} pts · Press R to drive again',
 '○ 倒挡　× 前进　□ 手刹　△ 视角':'○ Reverse · × Drive · □ Handbrake · △ Camera',
 'LB / RB 换挡　A 手刹　Y 视角':'LB / RB Shift · A Handbrake · Y Camera',
 'W / S 油门制动　A / D 转向　Q / E 灯':'W / S Gas & brake · A / D Steer · Q / E Indicators',
 '转向 {steer}°  油 {gas}%  刹 {brake}%':'Steer {steer}°  Gas {gas}%  Brake {brake}%',
 '请打开输入设置，连接设备并标定':'Open Input settings to connect and calibrate your device',
 '按住空格可以先给油 · 绿灯起步':'Hold Space to rev · Go on green',
 '赛段 {n} / 4':'Sector {n} / 4',
 '用时 {time}':'Time {time}',
 '分段 {splits}':'Splits {splits}',
 '挡位 {g}':'Gear {g}',
 '已熄火 · 踩离合按 I':'Stalled · Hold clutch and press I',
 '踩住制动，按 ○ 倒挡或 × 前进':'Hold brake, press ○ for R or × for D',
 '踩住制动，按 LB / RB 换挡':'Hold brake, press LB / RB to shift',
 '踩住 S 制动，按 2 倒挡或 4 前进挡':'Hold S (brake), press 2 for R or 4 for D',
 '{score} 分  ·  {sec} 秒':'{score} pts  ·  {sec} s',
 ' / {limit} 秒':' / {limit} s',
 '手刹已拉起':'Handbrake on',
 '春 · 花谷柏油':'Spring · Flower Valley Tarmac',
 '夏 · 湖畔湿滑柏油':'Summer · Wet Lakeside Tarmac',
 '秋 · 林间砂石':'Autumn · Forest Gravel',
 '冬 · 雪岭垭口':'Winter · Snow Pass',

 // Full course approach & minimap (layout.js)
 '向南行驶，左转进入侧方停车道':'Drive south, then turn left into the parallel parking lane',
 '继续直行，准备左转':'Keep straight and prepare to turn left',
 '直行进入曲线，先左后右':'Enter the S-curve straight: left first, then right',
 '直行至 C1 路口，左转上坡':'Go straight to the C1 junction, then turn left up the hill',
 '左转走 C2 平道，或至下一路口上坡':'Turn left onto the C2 flat lane, or take the next junction for the hill',
 '倒':'Rev',
 '侧':'Par',
 '直':'90°',
 '曲':'S',
 'C1 坡道':'C1 Hill',
 'C2 平道':'C2 Flat',

 // Wheel bindings & adjustments (wheel-controls.js)
 '降挡':'Shift down',
 '升挡':'Shift up',
 '左转向灯':'Left indicator',
 '右转向灯':'Right indicator',
 '切换视角':'Switch camera',
 '倒挡 / C1 点火':'Reverse / C1 ignition',
 '前进挡 / C1 离合':'Drive / C1 clutch',
 '向左看（按住）':'Look left (hold)',
 '向右看（按住）':'Look right (hold)',
 '创建':'Create',
 '长按重练':'Hold to restart',
 '选项':'Options',
 '暂停 / 继续 / 下一项':'Pause / Resume / Next',
 '精简界面':'Minimal HUD',
 '放大左镜':'Zoom left mirror',
 '放大右镜':'Zoom right mirror',
 '放大中央镜':'Zoom center mirror',
 '视线回正':'Recenter view',
 'E1 按压':'E1 press',
 '座高 / 前后':'Seat height / fore-aft',
 '座椅减':'Seat −',
 '座椅加':'Seat +',
 'E2 按压':'E2 press',
 '视角 / 中镜俯仰':'FOV / center mirror tilt',
 '视角减':'FOV −',
 '视角加':'FOV +',
 'E3 按压':'E3 press',
 '左镜俯仰 / 外偏':'Left mirror tilt / pan',
 '左镜减':'Left mirror −',
 '左镜加':'Left mirror +',
 'E4 按压':'E4 press',
 '右镜俯仰 / 外偏':'Right mirror tilt / pan',
 '右镜减':'Right mirror −',
 '右镜加':'Right mirror +',
 '座高':'Seat height',
 '视野':'FOV',
 '未绑定':'Unbound',
 '按下按键':'Press button',
 '已保存 · 若按钮已占用，将自动对调。':'Saved · Conflicting bindings are swapped automatically.',
 '请按下要分配的按键，再次点击取消。':'Press the button to assign, or click again to cancel.',
 '最近输入  {key}  ·  {desc}':'Last input  {key}  ·  {desc}',
 '未分配':'Unassigned',

 // Force feedback (feedback.js)
 '力反馈已关闭':'Force feedback off',
 '请使用 Windows 连接器':'Use the Windows connector',
 '未检测到支持力反馈的方向盘':'No force-feedback wheel detected',
 '请回正方向盘并完成轴 0 标定':'Center wheel and calibrate axis 0',
 '请先结束暂停':'Resume from pause first',
 '请停稳并挂 P 或 N 挡':'Stop the car and shift to P or N',
 '请回正后再开启':'Center the wheel before enabling',
 '已准备 · 关闭设置后启用':'Ready · Activates when settings close',
 '已连接 · {state}':'Connected · {state}',
 '力反馈已解除':'Force feedback disengaged',
 '力反馈已停止 · {state}':'Force feedback stopped · {state}',
 '连接器拒绝力反馈':'Connector rejected force feedback',
 '力反馈连接中断':'Force feedback connection lost',
 '运行中':'Running',
 '未启用':'Off',
 '运行中 · 回正 + 阻尼':'Running · Centering + Damper',
 '运行中 · 回正 + 阻尼 + 摩擦':'Running · Centering + Damper + Friction',
 '已停止':'Stopped',
 '未检测到力反馈接口':'No force-feedback interface detected',
 '驱动未提供弹簧和阻尼效果':'Driver lacks spring and damper effects',
 '设备不匹配':'Device mismatch',
 '驱动拒绝执行':'Driver rejected request'
}

export function tr(zh,vars){
 if(alias&&Object.prototype.hasOwnProperty.call(alias,zh))zh=alias[zh]
 let s=lang==='en'&&Object.prototype.hasOwnProperty.call(EN,zh)?EN[zh]:zh
 if(vars)s=String(s).replace(/\{(\w+)\}/g,(m,k)=>Object.prototype.hasOwnProperty.call(vars,k)&&vars[k]!=null?vars[k]:m)
 return s
}

export function addTranslations(obj){if(obj)Object.assign(EN,obj)}

const ATTRS=['title','aria-label','placeholder']
const textOrig=new WeakMap(),attrOrig=new WeakMap()

function translatePreservingSpace(orig){
 if(lang==='zh')return orig
 const key=orig.trim()
 if(!key||!Object.prototype.hasOwnProperty.call(EN,key))return orig
 const i=orig.indexOf(key)
 return orig.slice(0,i)+EN[key]+orig.slice(i+key.length)
}

export function applyDom(root){
 if(!root)return
 const walk=n=>{
  if(n.nodeType===3){
   const p=n.parentNode?.nodeName?.toUpperCase()
   if(p==='SCRIPT'||p==='STYLE')return
   let orig=textOrig.get(n)
   if(orig===undefined){
    const v=n.nodeValue
    if(!v||!Object.prototype.hasOwnProperty.call(EN,v.trim()))return
    orig=v;textOrig.set(n,orig)
   }
   const next=translatePreservingSpace(orig)
   if(n.nodeValue!==next)n.nodeValue=next
   return
  }
  if(n.nodeType===1){
   const tag=n.nodeName.toUpperCase()
   if(tag==='SCRIPT'||tag==='STYLE')return
   let map=attrOrig.get(n)
   for(const a of ATTRS){
    if(!n.hasAttribute(a))continue
    let orig=map?.[a]
    if(orig===undefined){
     const v=n.getAttribute(a)
     if(!v||!Object.prototype.hasOwnProperty.call(EN,v.trim()))continue
     if(!map){map={};attrOrig.set(n,map)}
     orig=map[a]=v
    }
    const next=translatePreservingSpace(orig)
    if(n.getAttribute(a)!==next)n.setAttribute(a,next)
   }
  }
  for(let c=n.firstChild;c;c=c.nextSibling)walk(c)
 }
 walk(root)
}

export function setLang(l){
 lang=l==='en'?'en':'zh'
 try{localStorage.setItem('k2lang',JSON.stringify(lang))}catch{}
 if(typeof document!=='undefined'){
  document.documentElement.lang=lang==='en'?'en':'zh-CN'
  document.title=tr('iKun驾校 · 科目二、科目三与拉力赛')
  if(document.body)applyDom(document.body)
 }
 if(typeof window!=='undefined')window.dispatchEvent(new Event('langchange'))
}
