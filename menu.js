import { BIOMES } from './biomes.js';
import { touch } from './device.js';

export const MENU_EN = {
  // Brand & title screen
  'iKun驾校': 'iKun Driving School',
  'iKun驾校 · Kemu2': 'iKun Driving School · Kemu2',
  '驾考训练 · 道路考试 · 八域拉力': 'Yard Drills · Road Exam · Eight Rally Biomes',
  '场地训练 · 道路模拟 · 八大独立拉力赛段': 'Yard training · Road simulation · Eight standalone rally stages',
  '按 Enter 或点击开始': 'Press Enter or click to start',
  '驾校训练场 · 八大拉力赛区': 'Training Yard · 8 Rally Stages',
  '选择模式': 'Select Mode',

  // Main menu
  '科目二': 'Driving Test Part 2',
  '科目三': 'Driving Test Part 3',
  '拉力赛': 'Rally',
  '新手教程': 'Beginner tutorial',
  '设置': 'Settings',
  '倒车入库 · 侧方停车 · 曲线行驶 · 直角转弯 · 坡道起步': 'Reverse · Parallel · S-curve · Right-angle · Hill start',
  '道路模拟考试 · 灯光起步 · 变道通行 · 靠边停车': 'Road exam · Lights & pull-away · Lane change · Pull over',
  '8 大独立地貌赛段 · 砂石 · 湿地 · 柏油 · 雪地': '8 standalone biomes · Gravel · Wet · Asphalt · Snow',
  '第一次开车？从这里开始': 'New to driving? Start here',
  '悬挂 · 声音 · 场地 · 输入设备 · 语言': 'Suspension · Audio · Track · Controls · Language',
  '悬挂 · 声音 · 提示 · 场地 · 输入设备 · 语言': 'Suspension · Audio · Alerts · Track · Controls · Language',

  // Drills & yard screen (Kemu2)
  '训练场 · 科目二考场': 'Training Yard · Kemu2 Course',
  '倒车入库': 'Reverse parking',
  '侧方停车': 'Parallel parking',
  '曲线行驶': 'S-curve',
  '直角转弯': 'Right-angle turn',
  '坡道定点停车和起步': 'Hill stop and start',
  '单项练习': 'Single drill',
  '全场连练': 'Full course',
  '模拟考试': 'Mock exam',
  '驾照类型': 'License',
  'C2 自动挡': 'C2 automatic',
  'C1 手动挡': 'C1 manual',
  '选择单项练习项目': 'Choose a drill',
  '按考场路线依次完成全部项目': 'Drive every drill in one continuous run',
  '标准评分，80 分及格': 'Scored exam, 80 points to pass',

  // Road screen (Kemu3)
  '城市公开道路 · 科目三': 'Open Road · Kemu3 Exam',
  '道路驾驶技能': 'Road Driving Exam',
  '仅支持键鼠或标准手柄。绕车检查后，操作驾驶室内高亮的部件。90 分合格。': 'Keyboard and mouse or standard gamepad only. Inspect the car, then use highlighted cockpit controls. Pass at 90.',
  '键鼠': 'Keyboard & Mouse',
  '手柄': 'Controller',
  'W/S 油门刹车 · A/D 转向 · Q/E 转向灯 · 1-4 换挡 · 空格 手刹 · 拖动环视 · Tab 选件 · F 操作': 'W/S Gas & brake · A/D Steer · Q/E Signals · 1-4 Gears · Space Handbrake · Drag to look · Tab focus · F use',
  'W/S 油门刹车 · A/D 转向 · Shift 离合 · 0/1-5/B 换挡 · Q/E 转向灯 · 拖动环视 · Tab 选件 · F 操作': 'W/S Gas & brake · A/D Steer · Shift Clutch · 0/1-5/B Gears · Q/E Signals · Drag to look · Tab focus · F use',
  '左杆转向 · 右杆环视 · 十字键选件 · X 操作 · B 确认 · RT/LT 踏板 · LB/RB 换挡 · 左杆按下离合': 'LS steer · RS aim · D-pad focus · X use · B confirm · RT/LT pedals · LB/RB shift · L3 clutch',
  '开始科目三': 'Start Kemu3',
  '进入道路驾驶模拟': 'Launch open-road exam',

  // Rally screen
  '独立地貌赛段': 'Standalone Biome Stage',
  '选择赛段': 'Select stage',
  '上一个赛段': 'Previous stage',
  '下一个赛段': 'Next stage',
  '赛段 {n}': 'Stage {n}',
  '砂石路面': 'Gravel',
  '湿滑路面': 'Wet tarmac',
  '柏油路面': 'Asphalt',
  '冰雪路面': 'Snow & ice',
  '晴空': 'Clear',
  '雨幕': 'Rain',
  '秋风': 'Autumn',
  '降雪': 'Snowfall',
  '夜赛': 'Night',
  'C1 手动挡 · 序列挡': 'C1 manual · sequential',
  '开始比赛': 'Start stage',
  '观看自动驾驶演示': 'Watch autopilot demo',
  '最佳成绩': 'Best time',
  '最佳成绩 {t}': 'Best time {t}',
  '还没有成绩': 'No best time yet',

  // Settings screen
  '系统配置': 'System Config',
  '语言': 'Language',
  '悬挂': 'Suspension',
  '弹簧刚度': 'Spring rate',
  '偏软': 'Soft',
  '适中': 'Balanced',
  '偏硬': 'Firm',
  '阻尼': 'Damping',
  '偏弱': 'Light',
  '偏强': 'Strong',
  '预设': 'Presets',
  '舒适': 'Comfort',
  '标准': 'Standard',
  '运动': 'Sport',
  '赛道': 'Track',
  '刚度越高车身侧倾和点头越小；阻尼越高回弹越快停止。': 'Higher stiffness reduces body roll and pitch; higher damping settles rebounds faster.',
  '声音': 'Audio',
  '音乐音量': 'Music',
  '领航员音量': 'Co-driver voice',
  '倾斜手机转向': 'Tilt to steer',
  '仅拉力赛': 'Rally only',
  '全部': 'Always',
  '打满方向的倾斜角度': 'Tilt for full steering',
  '把手机当方向盘左右倾斜。左下角刹车，右下角油门。角度越小，转向越灵敏。': 'Turn the phone like a steering wheel. Brake in the left corner, gas in the right. A smaller angle steers more sharply.',
  '车辆音量': 'Car sounds',
  '考试提示': 'Exam HUD',
  '扣分醒目提示': 'Prominent scoring alerts',
  '科目二 / 科目三扣分居中放大提示，关闭则在右下角精简显示。': 'Show Kemu2 / Kemu3 penalty alerts centered when on, or compact at bottom-right when off.',
  '右下精简': 'Compact',
  '居中醒目': 'Center',
  '场地': 'Track',
  '科目二场地': 'Kemu2 Track',
  '季节': 'Season',
  '春': 'Spring',
  '夏': 'Summer',
  '秋': 'Autumn',
  '冬': 'Winter',
  '夜间': 'Night',
  '关': 'Off',
  '开': 'On',
  '控制': 'Controls',
  '输入设备与标定…': 'Input devices & calibration…',
  '座椅与后视镜…': 'Seat & mirrors…',

  // Pause screen & common actions / hints / aria labels
  '训练已暂停': 'Session Paused',
  '已暂停': 'Paused',
  '继续': 'Resume',
  '回到驾驶画面': 'Return to driving',
  '重新开始': 'Restart',
  '重置当前项目或赛段': 'Reset current drill or stage',
  '返回主菜单': 'Main menu',
  '退出当前训练': 'Leave current session',
  '调整车辆、声音与显示': 'Tune car, audio & display',
  '返回': 'Back',
  '↑↓ 选择 · Enter 确认 · Esc 返回': '↑↓ Select · Enter Confirm · Esc Back',
  '↑↓ 选择 · ←→ 调节 · Esc 返回': '↑↓ Select · ←→ Adjust · Esc Back',
  '↑↓ 选择 · ←→ 切换地图 · Q/E 快切 · Esc 返回': '↑↓ Select · ←→ Cycle map · Q/E Quick switch · Esc Back',
  '↑↓ 选择 · Enter 确认 · Esc 继续': '↑↓ Select · Enter Confirm · Esc Resume',
  'Enter / 点击开始 · L 切换语言': 'Enter / Click to start · L Language',
  '↑↓ 选择 · Enter 确认 · L 语言 · Esc 返回': '↑↓ Select · Enter Confirm · L Language · Esc Back',
  '游戏菜单': 'Game menu',
  '主菜单': 'Main menu',
  '切换语言': 'Switch language',
  '中文': '中文',
  '英文': 'English',
};

const SVG_NS = 'http://www.w3.org/2000/svg';
const BADGE_PATH = 'M0 26L14 3l6 10-4 6-2-4-7 11zm12 0L27 1l13 25H24l-3-6h9l-3-6-8 12z';
const PIN_PATH = 'M8 1.2C4.9 1.2 2.4 3.7 2.4 6.8c0 3.9 4.7 7.9 5.1 8.2a.8.8 0 0 0 1 0c.4-.3 5.1-4.3 5.1-8.2 0-3.1-2.5-5.6-5.6-5.6zm0 7.7a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2z';
const STORAGE_BIOME_KEY = 'k2rallyBiome';

const PRESETS = [
  { name: '舒适', spring: 1.4, damping: 0.35 },
  { name: '标准', spring: 1.8, damping: 0.50 },
  { name: '运动', spring: 2.3, damping: 0.65 },
  { name: '赛道', spring: 3.0, damping: 0.80 },
];

const SEASONS = ['春', '夏', '秋', '冬'];
const DEFAULT_DRILLS_C2 = ['倒车入库', '侧方停车', '曲线行驶', '直角转弯'];
const DEFAULT_DRILLS_C1 = ['倒车入库', '侧方停车', '曲线行驶', '直角转弯', '坡道定点停车和起步'];

const SURFACE_LABEL = {
  gravel: '砂石路面',
  wet: '湿滑路面',
  asphalt: '柏油路面',
  snow: '冰雪路面',
};

const WEATHER_LABEL = ['晴空', '雨幕', '秋风', '降雪'];

const CSS = `
#kmenu{
  --km-orange:#ff5517;
  --km-orange-hi:#ff7842;
  --km-cream:#fffaf0;
  --km-sand:rgba(255,248,236,.70);
  --km-muted:rgba(255,244,228,.48);
  --km-ink:#140d09;
  --km-rule:rgba(255,250,240,.16);
  --km-rule-strong:rgba(255,250,240,.30);
  --km-display:"Bahnschrift Condensed","Bahnschrift","DIN Condensed","Arial Narrow","Roboto Condensed","Microsoft YaHei UI","PingFang SC","Noto Sans SC",sans-serif;
  --km-body:"Bahnschrift","Segoe UI","Microsoft YaHei UI","PingFang SC","Noto Sans SC",sans-serif;
  position:fixed;inset:0;z-index:20;display:none;
  font-family:var(--km-body);
  color:var(--km-cream);
  user-select:none;-webkit-user-select:none;
  overflow:hidden;
  isolation:isolate;
}
#kmenu::before{
  content:'';position:absolute;inset:0;pointer-events:none;z-index:0;
  background:
    linear-gradient(94deg,
      rgba(15,11,9,.93) 0%,
      rgba(17,12,10,.86) 24%,
      rgba(20,14,11,.66) 40%,
      rgba(22,16,12,.26) 56%,
      rgba(22,16,12,.04) 70%,
      transparent 84%),
    linear-gradient(0deg,rgba(14,10,8,.68) 0%,transparent 16%),
    radial-gradient(ellipse 72% 90% at 8% 52%,rgba(255,85,23,.09),transparent 62%);
}
#kmenu::after{
  content:'';position:absolute;inset:0;pointer-events:none;z-index:0;
  background:
    repeating-linear-gradient(-38deg,rgba(255,250,240,.022) 0 1px,transparent 1px 11px),
    radial-gradient(rgba(255,250,240,.065) 1px,transparent 1px);
  background-size:auto,18px 18px;
  -webkit-mask-image:linear-gradient(90deg,rgba(0,0,0,.95) 0%,rgba(0,0,0,.55) 34%,transparent 58%);
  mask-image:linear-gradient(90deg,rgba(0,0,0,.95) 0%,rgba(0,0,0,.55) 34%,transparent 58%);
}
#kmenu *{box-sizing:border-box}
#kmenu button{
  font-family:inherit;font-size:inherit;line-height:normal;color:inherit;
  margin:0;padding:0;border:none;background:transparent;
  cursor:pointer;text-align:left;
  touch-action:manipulation;-webkit-tap-highlight-color:transparent;
}
#kmenu button:focus{outline:none}

/* Stage layout */
#kmenu .km-stage{
  position:relative;z-index:1;width:100%;height:100%;
  display:flex;flex-direction:column;justify-content:center;align-items:flex-start;
  padding:clamp(18px,3.2vh,38px) clamp(22px,4.6vw,68px);
  opacity:1;transform:translate3d(0,0,0);
  transition:opacity 210ms ease,transform 230ms cubic-bezier(.2,.88,.28,1);
}
#kmenu .km-stage.km-enter{opacity:0;transform:translate3d(-18px,0,0)}
#kmenu .km-stage.km-title-stage{
  justify-content:space-between;cursor:pointer;
}
#kmenu .km-stage.km-pause-stage::before{
  content:'';position:absolute;inset:0;pointer-events:none;z-index:-1;
  background:linear-gradient(90deg,rgba(12,8,6,.55) 0%,rgba(12,8,6,.22) 55%,rgba(12,8,6,.08) 100%);
}

/* Top-right minimal skewed language switcher */
#kmenu .km-lang-bar{
  position:absolute;top:clamp(14px,2.8vh,28px);right:clamp(16px,3vw,42px);z-index:5;
  display:inline-flex;align-items:center;gap:4px;
}
#kmenu .km-lang-btn{
  position:relative;isolation:isolate;padding:6px 12px;
  font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;
  color:var(--km-sand);transition:color 150ms ease;
}
#kmenu .km-lang-btn::before{
  content:'';position:absolute;inset:0;z-index:-1;
  transform:skewX(-15deg);
  background:rgba(18,13,10,.62);
  border:1px solid var(--km-rule);
  transition:background-color 160ms ease,border-color 160ms ease;
}
#kmenu .km-lang-btn:hover{color:var(--km-cream)}
#kmenu .km-lang-btn:hover::before{border-color:var(--km-rule-strong);background:rgba(36,26,20,.78)}
#kmenu .km-lang-btn.km-active{color:var(--km-ink)}
#kmenu .km-lang-btn.km-active::before{background:var(--km-orange);border-color:var(--km-orange)}

/* Shared graphic motifs: triple speed stripes, pin, thin rule */
#kmenu .km-stripes{
  display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;
  height:14px;padding-inline:2px;
}
#kmenu .km-stripes i{
  display:block;height:100%;transform:skewX(-20deg);
  background:var(--km-orange);
}
#kmenu .km-stripes i:nth-child(1){width:7px}
#kmenu .km-stripes i:nth-child(2){width:4.5px;opacity:.86}
#kmenu .km-stripes i:nth-child(3){width:2.5px;background:var(--km-cream);opacity:.8}

#kmenu .km-stripes.km-stripes-lg{height:24px;gap:5px}
#kmenu .km-stripes.km-stripes-lg i:nth-child(1){width:10px}
#kmenu .km-stripes.km-stripes-lg i:nth-child(2){width:6px}
#kmenu .km-stripes.km-stripes-lg i:nth-child(3){width:3px}

#kmenu .km-pin{
  width:13px;height:13px;flex:0 0 auto;fill:var(--km-orange);display:block;
}
#kmenu .km-badge-svg{
  width:28px;height:auto;flex:0 0 auto;fill:var(--km-orange);display:block;
}
#kmenu .km-rule{
  position:relative;width:100%;height:1px;flex:0 0 auto;
  background:var(--km-rule);
}
#kmenu .km-rule::before{
  content:'';position:absolute;left:0;top:-1px;width:44px;height:3px;
  background:var(--km-accent,var(--km-orange));
  transform:skewX(-20deg);
}

/* Editorial location/kicker line */
#kmenu .km-meta{
  display:flex;align-items:center;gap:8px;flex-wrap:wrap;
  font-size:11.5px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;
  color:var(--km-sand);
}
#kmenu .km-meta-code{
  color:var(--km-orange);font-weight:800;font-variant-numeric:tabular-nums;
}
#kmenu .km-meta-sep{opacity:.36}

/* Huge italic condensed racing headlines */
#kmenu .km-hero-title{
  margin:0;padding-right:.12em;
  font-family:var(--km-display);font-stretch:condensed;font-style:italic;font-weight:900;
  font-size:clamp(54px,7.2vw,108px);
  line-height:.94;letter-spacing:.01em;color:var(--km-cream);
  text-shadow:0 6px 28px rgba(0,0,0,.46);
}
#kmenu.km-en .km-hero-title{
  font-size:clamp(42px,5.6vw,84px);letter-spacing:-.01em;text-transform:uppercase;
}
#kmenu .km-screen-title{
  margin:0;padding-right:.1em;
  font-family:var(--km-display);font-stretch:condensed;font-style:italic;font-weight:900;
  font-size:clamp(34px,4.2vw,58px);
  line-height:.98;letter-spacing:.02em;color:var(--km-cream);
  text-shadow:0 4px 20px rgba(0,0,0,.4);
}
#kmenu.km-en .km-screen-title{
  font-size:clamp(30px,3.6vw,50px);letter-spacing:0;text-transform:uppercase;
}

/* Title screen composition */
#kmenu .km-title-top{
  display:flex;align-items:center;gap:10px;
  max-width:min(540px,72vw);
}
#kmenu .km-title-hero{
  display:flex;flex-direction:column;align-items:flex-start;gap:clamp(10px,1.8vh,18px);
  max-width:min(560px,54vw);
  margin-block:auto;
}
#kmenu .km-title-lockup{
  display:flex;align-items:flex-end;gap:14px;flex-wrap:wrap;
}
#kmenu .km-title-badge{
  width:clamp(46px,4.4vw,72px);height:auto;fill:var(--km-orange);flex:0 0 auto;
  filter:drop-shadow(0 4px 14px rgba(255,85,23,.28));
}
#kmenu .km-title-kicker-row{
  display:flex;align-items:center;gap:12px;
}
#kmenu .km-title-tag{
  font-family:var(--km-display);font-stretch:condensed;font-style:italic;font-weight:800;
  font-size:clamp(16px,1.7vw,24px);letter-spacing:.14em;text-transform:uppercase;
  color:var(--km-orange);
}
#kmenu .km-title-sub{
  margin:0;max-width:44ch;
  font-size:clamp(13px,1.15vw,16px);font-weight:500;line-height:1.5;
  letter-spacing:.06em;color:var(--km-sand);
}
#kmenu .km-start-cta{
  position:relative;isolation:isolate;display:inline-flex;align-items:center;gap:14px;
  margin-top:6px;padding:13px 30px 13px 24px;margin-left:10px;
  color:var(--km-ink);
  font-family:var(--km-display);font-stretch:condensed;font-style:italic;font-weight:900;
  font-size:clamp(16px,1.45vw,21px);letter-spacing:.1em;text-transform:uppercase;
  transition:transform 170ms cubic-bezier(.2,.88,.28,1);
}
#kmenu .km-start-cta::before{
  content:'';position:absolute;inset:0;z-index:-1;
  transform:skewX(-15deg);
  background:var(--km-orange);
  box-shadow:0 10px 28px rgba(255,85,23,.32);
  transition:background-color 160ms ease,box-shadow 160ms ease;
}
#kmenu .km-start-cta::after{
  content:'';position:absolute;left:-7px;top:3px;bottom:3px;width:3px;
  transform:skewX(-15deg);background:var(--km-cream);
  animation:km-blink 1.6s ease-in-out infinite;
}
#kmenu .km-start-cta:hover,
#kmenu .km-start-cta.km-focus{transform:translate3d(6px,0,0)}
#kmenu .km-start-cta:hover::before{
  background:var(--km-orange-hi);box-shadow:0 12px 32px rgba(255,85,23,.45);
}
#kmenu .km-start-chev{
  display:inline-flex;align-items:center;font-style:normal;font-weight:900;
  animation:km-nudge 1.4s ease-in-out infinite;
}
@keyframes km-blink{0%,100%{opacity:1}50%{opacity:.28}}
@keyframes km-nudge{0%,100%{transform:translateX(0)}50%{transform:translateX(5px)}}

/* Main / Submenu asymmetric left column (keeps right 50%+ open for 3D car) */
#kmenu .km-col{
  width:min(450px,45vw);
  max-height:calc(100dvh - clamp(36px,6.4vh,76px));
  display:flex;flex-direction:column;gap:clamp(8px,1.2vh,13px);
}
#kmenu .km-col.km-col-wide{
  width:min(490px,47vw);
}
#kmenu .km-head{
  flex:0 0 auto;display:flex;flex-direction:column;gap:6px;
}
#kmenu .km-head-bar{
  display:flex;align-items:flex-end;justify-content:space-between;gap:12px;
}
#kmenu .km-head-left{
  display:flex;align-items:center;gap:10px;min-width:0;
}
#kmenu .km-counter{
  font-family:var(--km-display);font-stretch:condensed;font-style:italic;font-weight:900;
  font-size:clamp(18px,1.8vw,24px);letter-spacing:.06em;
  color:var(--km-orange);font-variant-numeric:tabular-nums;white-space:nowrap;
}
#kmenu .km-counter span{color:var(--km-muted);font-size:.76em;font-weight:700}

/* Scrollable body without opaque boxes */
#kmenu .km-scroll{
  flex:1 1 auto;min-height:0;
  display:flex;flex-direction:column;gap:6px;
  overflow-y:auto;overflow-x:hidden;
  padding:6px 18px 6px 14px;margin-left:-14px;margin-right:-18px;
  overscroll-behavior:contain;
  scrollbar-width:thin;scrollbar-color:rgba(255,85,23,.55) transparent;
}
#kmenu .km-scroll::-webkit-scrollbar{width:4px}
#kmenu .km-scroll::-webkit-scrollbar-track{background:transparent}
#kmenu .km-scroll::-webkit-scrollbar-thumb{background:rgba(255,85,23,.52)}

/* Sharp skewed primary tabs (Main menu & Pause menu) */
#kmenu .km-tab-list{
  display:flex;flex-direction:column;gap:7px;
}
#kmenu .km-tab{
  position:relative;isolation:isolate;display:flex;align-items:center;gap:14px;
  width:calc(100% - 10px);
  padding:clamp(10px,1.45vh,14px) 18px clamp(10px,1.45vh,14px) 16px;
  border-bottom:1px solid var(--km-rule);
  transition:transform 190ms cubic-bezier(.16,1,.3,1),border-color 150ms ease;
}
#kmenu .km-tab::before{
  content:'';position:absolute;inset:0;z-index:-1;
  transform:skewX(-14deg) scaleX(0);transform-origin:left center;opacity:0;
  background:var(--km-orange);
  box-shadow:0 8px 24px rgba(255,85,23,.28);
  transition:transform 210ms cubic-bezier(.16,1,.3,1),opacity 140ms ease;
}
#kmenu .km-tab::after{
  content:'';position:absolute;left:-7px;top:3px;bottom:3px;width:3.5px;z-index:1;
  transform:skewX(-14deg) scaleY(0);transform-origin:center;opacity:0;
  background:var(--km-cream);
  transition:transform 190ms cubic-bezier(.16,1,.3,1),opacity 140ms ease;
}
#kmenu .km-tab:hover{
  border-bottom-color:rgba(255,85,23,.52);
}
#kmenu .km-tab.km-focus{
  transform:translate3d(8px,0,0);
  border-bottom-color:transparent;
}
#kmenu .km-tab.km-focus::before{
  transform:skewX(-14deg) scaleX(1);opacity:1;
}
#kmenu .km-tab.km-focus::after{
  transform:skewX(-14deg) scaleY(1);opacity:1;
}
#kmenu .km-tab>*{position:relative;z-index:1}
#kmenu .km-tab-num{
  flex:0 0 auto;min-width:26px;
  font-family:var(--km-display);font-stretch:condensed;font-style:italic;font-weight:900;
  font-size:15px;letter-spacing:.06em;font-variant-numeric:tabular-nums;
  color:var(--km-orange);transition:color 110ms ease;
}
#kmenu .km-tab.km-focus .km-tab-num{color:var(--km-ink);opacity:.85}
#kmenu .km-tab-body{
  flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;
}
#kmenu .km-tab-title{
  font-family:var(--km-display);font-stretch:condensed;font-style:italic;font-weight:900;
  font-size:clamp(20px,2vw,26px);line-height:1.08;letter-spacing:.03em;
  color:var(--km-cream);transition:color 110ms ease;
}
#kmenu.km-en .km-tab-title{text-transform:uppercase;letter-spacing:.02em}
#kmenu .km-tab.km-focus .km-tab-title{color:var(--km-ink)}
#kmenu .km-tab-sub{
  font-size:12px;font-weight:500;line-height:1.35;color:var(--km-sand);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
  transition:color 110ms ease;
}
#kmenu .km-tab.km-focus .km-tab-sub{color:rgba(20,13,9,.82);font-weight:600}
#kmenu .km-tab-chev{
  flex:0 0 auto;font-size:18px;font-weight:900;line-height:1;
  color:var(--km-muted);
  transition:transform 170ms ease,color 110ms ease;
}
#kmenu .km-tab.km-focus .km-tab-chev{
  color:var(--km-ink);transform:translateX(3px);
}

/* Open airy sub-screen rows (no opaque rounded boxes) */
#kmenu .km-row{
  position:relative;isolation:isolate;display:flex;flex-direction:column;gap:7px;
  width:calc(100% - 6px);
  padding:9px 14px 9px 14px;
  transition:transform 160ms cubic-bezier(.2,.88,.28,1);
}
#kmenu .km-row::before{
  content:'';position:absolute;inset:0;z-index:-1;
  transform:skewX(-12deg);
  background:transparent;
  border-bottom:1px solid var(--km-rule);
  border-left:3px solid transparent;
  transition:background-color 150ms ease,border-color 150ms ease;
}
#kmenu .km-row>*{position:relative;z-index:1}
#kmenu button.km-row{
  flex-direction:row;align-items:center;justify-content:space-between;gap:12px;
  padding:11px 16px 11px 14px;
}
#kmenu button.km-row:hover::before{
  background:rgba(255,250,240,.065);
  border-left-color:rgba(255,85,23,.55);
}
#kmenu .km-row.km-focus::before,
#kmenu button.km-row.km-focus::before{
  background:rgba(255,250,240,.10);
  border-bottom-color:rgba(255,85,23,.42);
  border-left:4px solid var(--km-orange);
}
#kmenu button.km-row.km-focus{transform:translate3d(5px,0,0)}

/* Primary CTA row on sub-screens (Start Stage, Start Kemu3, etc.) */
#kmenu button.km-row.km-cta::before{
  background:rgba(255,85,23,.16);
  border:1px solid rgba(255,85,23,.48);
  border-left:4px solid var(--km-orange);
}
#kmenu button.km-row.km-cta .km-row-label{
  font-family:var(--km-display);font-stretch:condensed;font-style:italic;font-weight:900;
  font-size:19px;letter-spacing:.05em;text-transform:uppercase;
}
#kmenu button.km-row.km-cta.km-focus::before,
#kmenu button.km-row.km-cta:hover::before{
  background:var(--km-orange);border-color:var(--km-orange);
  border-left:4px solid var(--km-cream);
  box-shadow:0 8px 22px rgba(255,85,23,.28);
}
#kmenu button.km-row.km-cta.km-focus .km-row-label,
#kmenu button.km-row.km-cta:hover .km-row-label{color:var(--km-ink)}
#kmenu button.km-row.km-cta.km-focus .km-row-sub,
#kmenu button.km-row.km-cta:hover .km-row-sub{color:rgba(20,13,9,.82);font-weight:600}
#kmenu button.km-row.km-cta.km-focus .km-row-chev,
#kmenu button.km-row.km-cta:hover .km-row-chev{color:var(--km-ink);transform:translateX(3px)}

#kmenu .km-row-main{display:flex;flex-direction:column;gap:2px;min-width:0}
#kmenu .km-row-top{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%}
#kmenu .km-row-label{font-size:14.5px;font-weight:700;color:var(--km-cream);line-height:1.25}
#kmenu .km-row-sub{font-size:11.5px;font-weight:400;color:var(--km-sand);line-height:1.38}
#kmenu .km-row-val{
  font-size:12.5px;font-weight:800;color:var(--km-orange);
  font-variant-numeric:tabular-nums;white-space:nowrap;letter-spacing:.04em;
}
#kmenu .km-row-chev{
  flex:0 0 auto;color:var(--km-muted);font-size:16px;font-weight:900;line-height:1;
  transition:transform 150ms ease,color 150ms ease;
}
#kmenu .km-row.km-focus .km-row-chev{color:var(--km-orange);transform:translateX(2px)}

#kmenu .km-row-back{margin-top:2px;padding-block:9px}
#kmenu .km-row-back::before{border-bottom-color:transparent}
#kmenu .km-row-back .km-row-label{
  font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;
  color:var(--km-sand);
}
#kmenu .km-row-back.km-focus .km-row-label{color:var(--km-cream)}

#kmenu .km-row-inline{
  flex-direction:row;align-items:center;justify-content:space-between;gap:12px;
}
#kmenu .km-row-inline .km-seg{width:auto;flex:0 0 auto;min-width:154px}

/* Sharp skewed segmented controls & grids */
#kmenu .km-seg{display:flex;gap:6px;width:100%}
#kmenu .km-grid-4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;width:100%}
#kmenu .km-seg-btn{
  position:relative;isolation:isolate;flex:1 1 0;min-width:0;
  padding:8px 10px;text-align:center;
  font-size:12.5px;font-weight:800;line-height:1.2;letter-spacing:.03em;
  color:var(--km-cream);transition:color 150ms ease;
}
#kmenu .km-seg-btn::before{
  content:'';position:absolute;inset:0;z-index:-1;
  transform:skewX(-12deg);
  background:rgba(16,12,9,.52);
  border:1px solid var(--km-rule);
  transition:background-color 150ms ease,border-color 150ms ease;
}
#kmenu .km-seg-btn:hover::before{
  background:rgba(255,250,240,.13);border-color:var(--km-rule-strong);
}
#kmenu .km-seg-btn.km-active{color:var(--km-ink)}
#kmenu .km-seg-btn.km-active::before{
  background:var(--km-orange);border-color:var(--km-orange);
}
#kmenu .km-grid-4 .km-seg-btn{padding:8px 4px}

/* Drill grid in Kemu2 */
#kmenu .km-drills{
  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;width:100%;
  padding-inline:2px;
}
#kmenu .km-drill-btn{
  position:relative;isolation:isolate;padding:9px 10px;text-align:center;
  font-size:12.5px;font-weight:700;line-height:1.25;color:var(--km-cream);
  transition:color 150ms ease;
}
#kmenu .km-drill-btn::before{
  content:'';position:absolute;inset:0;z-index:-1;
  transform:skewX(-10deg);
  background:rgba(16,12,9,.56);border:1px solid var(--km-rule);
  transition:background-color 150ms ease,border-color 150ms ease;
}
#kmenu .km-drill-btn:hover::before{background:rgba(255,250,240,.14);border-color:var(--km-rule-strong)}
#kmenu .km-drill-btn.km-active{color:var(--km-ink);font-weight:800}
#kmenu .km-drill-btn.km-active::before{background:var(--km-orange);border-color:var(--km-orange)}

/* Sleek sharp range sliders */
#kmenu input[type="range"]{
  -webkit-appearance:none;appearance:none;
  width:100%;height:22px;margin:2px 0 0;background:transparent;cursor:pointer;
}
#kmenu input[type="range"]::-webkit-slider-runnable-track{
  height:4px;
  background:linear-gradient(90deg,var(--km-orange) var(--km-pct,50%),rgba(255,250,240,.22) var(--km-pct,50%));
}
#kmenu input[type="range"]::-webkit-slider-thumb{
  -webkit-appearance:none;appearance:none;
  width:13px;height:16px;margin-top:-6px;
  background:var(--km-cream);border:2px solid var(--km-orange);
  transform:skewX(-12deg);
  transition:background-color 140ms ease,transform 140ms ease;
}
#kmenu input[type="range"]:hover::-webkit-slider-thumb,
#kmenu .km-row.km-focus input[type="range"]::-webkit-slider-thumb{
  background:var(--km-orange);border-color:var(--km-cream);
}
#kmenu input[type="range"]::-moz-range-track{
  height:4px;background:rgba(255,250,240,.22);border:none;
}
#kmenu input[type="range"]::-moz-range-progress{
  height:4px;background:var(--km-orange);
}
#kmenu input[type="range"]::-moz-range-thumb{
  width:12px;height:15px;border-radius:0;
  background:var(--km-cream);border:2px solid var(--km-orange);
  transform:skewX(-12deg);
}

/* Section headers & editorial notes in Settings / Road */
#kmenu .km-sec{
  display:flex;align-items:center;gap:8px;
  margin:10px 0 2px;padding-left:2px;
  font-family:var(--km-display);font-stretch:condensed;font-style:italic;font-weight:800;
  font-size:13px;letter-spacing:.14em;text-transform:uppercase;
  color:var(--km-orange);
}
#kmenu .km-sec::after{
  content:'';flex:1 1 auto;height:1px;background:var(--km-rule);
}
#kmenu .km-note{
  margin:2px 4px 4px 12px;font-size:11.5px;line-height:1.45;color:var(--km-muted);
}

/* Kemu3 brief instructions strip */
#kmenu .km-brief{
  display:flex;flex-direction:column;gap:7px;
  padding:9px 12px 10px 14px;
  border-left:3px solid var(--km-orange);
  background:linear-gradient(90deg,rgba(255,85,23,.09),rgba(18,13,10,.36) 72%,transparent);
}
#kmenu .km-brief-desc{
  margin:0;font-size:12.5px;line-height:1.48;color:var(--km-cream);
}
#kmenu .km-brief-grid{
  display:flex;flex-direction:column;gap:5px;
  padding-top:6px;border-top:1px solid var(--km-rule);
}
#kmenu .km-brief-line{
  display:flex;align-items:baseline;gap:8px;font-size:11.5px;line-height:1.42;color:var(--km-sand);
}
#kmenu .km-brief-tag{
  flex:0 0 auto;padding:1px 6px;
  font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;
  color:var(--km-ink);background:var(--km-cream);
  transform:skewX(-12deg);
}
#kmenu .km-brief-tag span{display:inline-block;transform:skewX(12deg)}

/* Rally Biome Showcase */
#kmenu .km-biome-row{
  position:relative;display:flex;flex-direction:column;gap:7px;
  padding:8px 8px 9px 10px;
  border-left:3px solid var(--km-accent,var(--km-orange));
  background:linear-gradient(90deg,rgba(20,14,10,.72),rgba(20,14,10,.36));
  transition:border-color 180ms ease,background 180ms ease;
}
#kmenu .km-biome-row.km-focus{
  border-left-width:4px;
  border-left-color:var(--km-orange);
  background:linear-gradient(90deg,rgba(255,85,23,.14),rgba(20,14,10,.52));
}
#kmenu .km-biome-stage{
  position:relative;width:100%;height:clamp(108px,16.5vh,146px);
  overflow:hidden;border:1px solid var(--km-rule-strong);
  background:#140e0b;
  touch-action:pan-y;
}
#kmenu .km-biome-row.km-focus .km-biome-stage{
  border-color:rgba(255,85,23,.72);
  box-shadow:0 8px 24px rgba(0,0,0,.38);
}
#kmenu .km-biome-art{
  position:absolute;inset:0;width:100%;height:100%;
  opacity:1;transform:translate3d(0,0,0);
  transition:opacity 180ms ease,transform 210ms cubic-bezier(.2,.88,.28,1);
}
#kmenu .km-biome-art.km-swap-left{opacity:0;transform:translate3d(16px,0,0)}
#kmenu .km-biome-art.km-swap-right{opacity:0;transform:translate3d(-16px,0,0)}
#kmenu .km-biome-art svg{display:block;width:100%;height:100%}
#kmenu .km-biome-veil{
  position:absolute;inset:0;pointer-events:none;
  background:
    linear-gradient(180deg,rgba(14,10,8,.62) 0%,transparent 34%,rgba(14,10,8,.18) 58%,rgba(14,10,8,.90) 100%),
    linear-gradient(90deg,rgba(14,10,8,.55) 0%,transparent 36%,transparent 70%,rgba(14,10,8,.42) 100%);
}
#kmenu .km-biome-top{
  position:absolute;top:8px;left:10px;right:10px;z-index:2;
  display:flex;align-items:center;justify-content:space-between;gap:8px;
  pointer-events:none;
}
#kmenu .km-biome-loc{
  display:inline-flex;align-items:center;gap:5px;
  font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;
  color:var(--km-cream);text-shadow:0 1px 4px rgba(0,0,0,.7);
}
#kmenu .km-biome-pills{
  display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap;justify-content:flex-end;
}
#kmenu .km-pill{
  padding:2px 7px;
  font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;
  color:var(--km-cream);
  background:rgba(15,11,9,.72);border:1px solid rgba(255,250,240,.22);
  transform:skewX(-12deg);
}
#kmenu .km-pill span{display:inline-block;transform:skewX(12deg)}
#kmenu .km-pill.km-pill-accent{
  border-color:var(--km-accent,var(--km-orange));
  color:var(--km-cream);
}
#kmenu .km-biome-bottom{
  position:absolute;left:10px;right:10px;bottom:8px;z-index:2;
  display:flex;align-items:flex-end;justify-content:space-between;gap:8px;
}
#kmenu .km-biome-name-wrap{
  display:flex;align-items:center;gap:8px;min-width:0;pointer-events:none;
}
#kmenu .km-biome-swatch{
  width:5px;height:26px;flex:0 0 auto;transform:skewX(-16deg);
  background:var(--km-accent,var(--km-orange));
}
#kmenu .km-biome-name{
  margin:0;padding-right:4px;
  font-family:var(--km-display);font-stretch:condensed;font-style:italic;font-weight:900;
  font-size:clamp(22px,2.2vw,30px);line-height:1;letter-spacing:.03em;
  color:var(--km-cream);text-shadow:0 2px 10px rgba(0,0,0,.72);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}
#kmenu .km-biome-arrows{
  display:inline-flex;align-items:center;gap:5px;flex:0 0 auto;
}
#kmenu .km-cycle-btn{
  position:relative;isolation:isolate;width:32px;height:28px;
  display:inline-flex;align-items:center;justify-content:center;
  font-size:17px;font-weight:900;color:var(--km-cream);
  transition:color 140ms ease,transform 140ms ease;
}
#kmenu .km-cycle-btn::before{
  content:'';position:absolute;inset:0;z-index:-1;
  transform:skewX(-14deg);
  background:rgba(16,11,8,.78);border:1px solid rgba(255,250,240,.34);
  transition:background-color 140ms ease,border-color 140ms ease;
}
#kmenu .km-cycle-btn:hover{color:var(--km-ink)}
#kmenu .km-cycle-btn:hover::before{background:var(--km-orange);border-color:var(--km-orange)}
#kmenu .km-cycle-btn:active{transform:scale(.94)}

/* 8-biome quick strip */
#kmenu .km-biome-strip{
  display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;
  width:100%;padding-inline:4px;
}
#kmenu .km-biome-dot{
  position:relative;isolation:isolate;height:24px;
  display:flex;align-items:center;justify-content:center;
  font-size:10.5px;font-weight:800;font-variant-numeric:tabular-nums;
  color:var(--km-muted);transition:color 140ms ease;
}
#kmenu .km-biome-dot::before{
  content:'';position:absolute;inset:0;z-index:-1;
  transform:skewX(-14deg);
  background:rgba(18,13,10,.55);border:1px solid var(--km-rule);
  border-bottom:2px solid var(--km-dot-accent,var(--km-rule));
  transition:background-color 140ms ease,border-color 140ms ease;
}
#kmenu .km-biome-dot:hover{color:var(--km-cream)}
#kmenu .km-biome-dot:hover::before{background:rgba(255,250,240,.12);border-color:var(--km-rule-strong)}
#kmenu .km-biome-dot.km-active{color:var(--km-ink)}
#kmenu .km-biome-dot.km-active::before{
  background:var(--km-orange);border-color:var(--km-orange);
  border-bottom-color:var(--km-cream);
}

/* Best time telemetry strip */
#kmenu .km-best-strip{
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:6px 12px 6px 12px;
  border-left:2px solid var(--km-accent,var(--km-orange));
  background:rgba(18,13,10,.44);
  font-size:12px;letter-spacing:.06em;
}
#kmenu .km-best-key{
  color:var(--km-sand);font-weight:700;text-transform:uppercase;font-size:11px;letter-spacing:.12em;
}
#kmenu .km-best-val{
  font-family:var(--km-display);font-stretch:condensed;font-style:italic;font-weight:900;
  font-size:16px;letter-spacing:.06em;color:var(--km-orange);
  font-variant-numeric:tabular-nums;
}
#kmenu .km-best-val.km-best-empty{
  font-family:var(--km-body);font-style:normal;font-weight:500;
  font-size:12px;color:var(--km-muted);letter-spacing:.03em;
}

#kmenu .km-goals{display:flex;gap:11px;margin:0 auto 0 4px;color:var(--km-sand);font-variant-numeric:tabular-nums;letter-spacing:.02em}
#kmenu .km-goal::before,#kmenu .km-best-strip:not([data-medal=""]) .km-best-val::before{
  content:'';display:inline-block;width:9px;height:9px;margin-right:5px;border-radius:50%;background:#c9793f;
}
#kmenu .km-goal.km-gold::before,#kmenu .km-best-strip[data-medal=gold] .km-best-val::before{background:#ffc83d}
#kmenu .km-goal.km-silver::before,#kmenu .km-best-strip[data-medal=silver] .km-best-val::before{background:#cfd8e2}

/* Sleek small control hints at bottom */
#kmenu .km-hint{
  flex:0 0 auto;display:flex;align-items:center;gap:8px;flex-wrap:wrap;
  padding-top:6px;border-top:1px solid rgba(255,250,240,.10);
  font-size:11px;font-weight:600;letter-spacing:.08em;color:var(--km-muted);
}
#kmenu .km-hint-dot{
  width:6px;height:6px;flex:0 0 auto;transform:skewX(-18deg);
  background:var(--km-orange);
}

/* Tablet / Narrow landscape */
@media (max-width:1024px){
  #kmenu .km-col,
  #kmenu .km-col.km-col-wide{width:min(460px,56vw)}
  #kmenu .km-title-hero{max-width:min(520px,64vw)}
}

/* Portrait phone / narrow mobile (< 700px) */
@media (max-width:699px){
  #kmenu::before{
    background:
      linear-gradient(0deg,
        rgba(14,10,8,.95) 0%,
        rgba(16,12,9,.89) 46%,
        rgba(18,13,10,.54) 70%,
        rgba(18,13,10,.26) 100%),
      radial-gradient(ellipse 90% 45% at 20% 90%,rgba(255,85,23,.11),transparent 70%);
  }
  #kmenu::after{
    -webkit-mask-image:linear-gradient(0deg,rgba(0,0,0,.85) 0%,transparent 55%);
    mask-image:linear-gradient(0deg,rgba(0,0,0,.85) 0%,transparent 55%);
  }
  #kmenu .km-stage{
    padding:52px 16px 14px;
    justify-content:flex-end;align-items:stretch;
  }
  #kmenu .km-stage.km-title-stage{
    justify-content:space-between;padding:54px 16px 18px;
  }
  #kmenu .km-stage.km-enter{transform:translate3d(0,14px,0)}
  #kmenu .km-lang-bar{top:12px;right:14px}
  #kmenu .km-title-top{max-width:68vw}
  #kmenu .km-title-hero{
    max-width:100%;margin-block:auto 8px;gap:10px;
  }
  #kmenu .km-hero-title{font-size:clamp(42px,13vw,64px)}
  #kmenu.km-en .km-hero-title{font-size:clamp(32px,9.5vw,48px)}
  #kmenu .km-title-badge{width:42px}
  #kmenu .km-title-sub{font-size:13px}
  #kmenu .km-start-cta{padding:11px 22px 11px 18px;font-size:16px}
  #kmenu .km-col,
  #kmenu .km-col.km-col-wide{
    width:100%;max-height:calc(100dvh - 66px);gap:8px;
  }
  #kmenu .km-screen-title{font-size:clamp(28px,8.5vw,38px)}
  #kmenu.km-en .km-screen-title{font-size:clamp(24px,7.5vw,34px)}
  #kmenu .km-tab{width:calc(100% - 6px);padding:10px 14px 10px 12px;gap:10px}
  #kmenu .km-tab.km-focus{transform:translate3d(4px,0,0)}
  #kmenu .km-tab-title{font-size:19px}
  #kmenu .km-tab-sub{font-size:11.5px}
  #kmenu .km-scroll{padding:4px 12px 4px 10px;margin-left:-10px;margin-right:-12px}
  #kmenu .km-biome-stage{height:112px}
  #kmenu .km-biome-name{font-size:21px}
  #kmenu .km-row-inline{flex-wrap:wrap;gap:6px}
  #kmenu .km-row-inline .km-seg{width:100%;min-width:0}
  #kmenu .km-seg-btn,#kmenu .km-drill-btn{font-size:12px;padding:8px 6px}
  #kmenu .km-hint{font-size:10.5px}
}

/* Short landscape viewports (landscape phones, compact laptops) */
@media (max-height:540px){
  #kmenu .km-stage{padding:12px clamp(18px,3.6vw,44px)}
  #kmenu .km-col,#kmenu .km-col.km-col-wide{max-height:calc(100dvh - 24px);gap:6px}
  #kmenu .km-screen-title{font-size:clamp(24px,4.5vh,34px)}
  #kmenu .km-hero-title{font-size:clamp(34px,11vh,56px)}
  #kmenu .km-tab{padding:7px 14px 7px 12px}
  #kmenu .km-tab-title{font-size:18px}
  #kmenu .km-biome-stage{height:90px}
  #kmenu .km-biome-dot{height:20px}
  #kmenu .km-row{padding:6px 12px}
  #kmenu button.km-row{padding:8px 14px 8px 12px}
}

@media (prefers-reduced-motion:reduce){
  #kmenu .km-stage,#kmenu .km-tab,#kmenu .km-tab::before,#kmenu .km-tab::after,
  #kmenu .km-row,#kmenu .km-row::before,#kmenu .km-biome-art,#kmenu .km-start-cta,
  #kmenu button{transition:none}
  #kmenu .km-start-cta::after,#kmenu .km-start-chev{animation:none}
}
`;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function roundTo(v, digits) {
  const m = 10 ** digits;
  return Math.round(v * m) / m;
}

function safeHex(hex, fallback = '#ff5517') {
  return typeof hex === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(hex.trim()) ? hex.trim() : fallback;
}

function springTag(v) {
  const r = roundTo(v, 1);
  return r < 1.6 ? '偏软' : r < 2.4 ? '适中' : '偏硬';
}

function dampingTag(v) {
  const r = roundTo(v, 2);
  return r < 0.4 ? '偏弱' : r < 0.75 ? '适中' : '偏强';
}

function matchingPresetIndex(spring, damping) {
  return PRESETS.findIndex(
    (p) => Math.abs(spring - p.spring) < 0.02 && Math.abs(damping - p.damping) < 0.015
  );
}

function hasModalDialog() {
  return !!document.querySelector('dialog[open]');
}

function injectStyle() {
  let style = document.getElementById('km-style');
  if (!style) {
    style = document.createElement('style');
    style.id = 'km-style';
    document.head.appendChild(style);
  }
  style.textContent = CSS;
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

function btn(cls, text, ariaLabel) {
  const b = el('button', cls, text);
  b.type = 'button';
  if (ariaLabel) b.setAttribute('aria-label', ariaLabel);
  return b;
}

function svgPathIcon(viewBox, d, cls) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('aria-hidden', 'true');
  if (cls) svg.setAttribute('class', cls);
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', d);
  svg.appendChild(path);
  return svg;
}

function badgeSvg(cls) {
  return svgPathIcon('0 0 40 30', BADGE_PATH, cls);
}

function pinSvg(cls = 'km-pin') {
  return svgPathIcon('0 0 16 16', PIN_PATH, cls);
}

function speedStripes(large = false) {
  const wrap = el('span', large ? 'km-stripes km-stripes-lg' : 'km-stripes');
  wrap.setAttribute('aria-hidden', 'true');
  wrap.append(el('i'), el('i'), el('i'));
  return wrap;
}

function setRangeProgress(input, val, min, max) {
  const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
  input.style.setProperty('--km-pct', `${clamp(pct, 0, 100).toFixed(1)}%`);
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

// Original procedural SVG landscape vignettes for all 8 standalone biomes (360 x 136).
function buildBiomeIllustration(biome, uid) {
  const id = biome?.id || 'canyon';
  const accent = safeHex(biome?.accent, '#ff5517');
  const p = `kmb${uid}`;
  let inner = '';

  if (id === 'canyon') {
    inner = `
      <defs>
        <linearGradient id="${p}s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#22100a"/>
          <stop offset="52%" stop-color="#8f3617"/>
          <stop offset="100%" stop-color="#f2a256"/>
        </linearGradient>
        <radialGradient id="${p}u" cx=".78" cy=".34" r=".36">
          <stop offset="0%" stop-color="#fff4cc" stop-opacity=".95"/>
          <stop offset="35%" stop-color="#ff8c3a" stop-opacity=".42"/>
          <stop offset="100%" stop-color="#ff5517" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="${p}r" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#b85b2c"/>
          <stop offset="100%" stop-color="#5c2814"/>
        </linearGradient>
      </defs>
      <rect width="360" height="136" fill="url(#${p}s)"/>
      <rect width="360" height="136" fill="url(#${p}u)"/>
      <circle cx="280" cy="44" r="15" fill="#fff3cc" opacity=".9"/>
      <polygon points="0,84 36,64 78,64 94,76 142,76 156,58 214,58 232,74 304,68 330,52 360,52 360,136 0,136" fill="#632312"/>
      <polygon points="0,92 24,52 64,52 80,82 114,96 0,136" fill="#3e140a"/>
      <polygon points="24,52 64,52 72,66 30,66" fill="#a8411c" opacity=".55"/>
      <polygon points="236,92 268,66 312,66 328,44 360,44 360,136 218,136" fill="#321009"/>
      <polygon points="328,44 360,44 360,56 322,56" fill="#c95626" opacity=".45"/>
      <path d="M0,104 Q92,90 184,92 T360,98 L360,136 L0,136 Z" fill="#4f1e10"/>
      <path d="M138,136 C160,114 218,108 212,92 C207,84 188,82 178,79 L186,78 C202,81 226,86 226,97 C226,112 192,122 184,136 Z" fill="url(#${p}r)"/>
      <path d="M158,136 C174,117 219,109 216,95" fill="none" stroke="#ffbf80" stroke-width="1.3" stroke-dasharray="6 5" opacity=".65"/>
      <path d="M196,104 Q224,99 246,105" fill="none" stroke="#ffd8a8" stroke-width="3" stroke-linecap="round" opacity=".18"/>
      <path d="M210,110 Q236,106 258,112" fill="none" stroke="${accent}" stroke-width="1.6" stroke-linecap="round" opacity=".32"/>`;
  } else if (id === 'dunes') {
    inner = `
      <defs>
        <linearGradient id="${p}s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2b180b"/>
          <stop offset="48%" stop-color="#b4631e"/>
          <stop offset="100%" stop-color="#fae09e"/>
        </linearGradient>
        <radialGradient id="${p}u" cx=".26" cy=".3" r=".38">
          <stop offset="0%" stop-color="#fff8d8" stop-opacity=".95"/>
          <stop offset="42%" stop-color="#ffb84d" stop-opacity=".38"/>
          <stop offset="100%" stop-color="#d46b1a" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="360" height="136" fill="url(#${p}s)"/>
      <rect width="360" height="136" fill="url(#${p}u)"/>
      <circle cx="94" cy="40" r="16" fill="#fff7d6" opacity=".92"/>
      <path d="M0,78 Q72,56 154,74 T360,64 L360,136 L0,136 Z" fill="#c77a2b"/>
      <path d="M154,74 Q224,52 360,64 L360,104 L182,102 Z" fill="#8f4a16" opacity=".65"/>
      <path d="M0,94 Q108,64 214,88 T360,82 L360,136 L0,136 Z" fill="#e09a43"/>
      <path d="M98,77 Q152,85 214,88 L226,136 L58,136 Z" fill="#6b3410" opacity=".78"/>
      <path d="M0,114 Q86,86 196,106 T360,96 L360,136 L0,136 Z" fill="#a85b1e"/>
      <path d="M112,136 C144,116 192,108 232,96 C252,90 264,87 272,85 L279,86 C268,90 256,95 240,102 C206,116 174,124 162,136 Z" fill="#52260c"/>
      <path d="M134,136 C164,117 212,106 270,87" fill="none" stroke="#ffdf9e" stroke-width="1.2" opacity=".55"/>
      <path d="M32,84 Q96,76 158,82" fill="none" stroke="#fff0c2" stroke-width="1.2" opacity=".26"/>
      <path d="M214,98 Q276,90 338,94" fill="none" stroke="${accent}" stroke-width="1.4" opacity=".35"/>`;
  } else if (id === 'marsh') {
    inner = `
      <defs>
        <linearGradient id="${p}s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#111d21"/>
          <stop offset="55%" stop-color="#2a4547"/>
          <stop offset="100%" stop-color="#769691"/>
        </linearGradient>
        <linearGradient id="${p}w" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#4e6e6b"/>
          <stop offset="100%" stop-color="#132124"/>
        </linearGradient>
      </defs>
      <rect width="360" height="136" fill="url(#${p}s)"/>
      <rect x="0" y="64" width="360" height="18" fill="#9fbab4" opacity=".22"/>
      <path d="M0,74 Q42,60 88,68 T188,66 T292,70 T360,64 L360,86 L0,86 Z" fill="#1d3334"/>
      <rect x="0" y="84" width="360" height="52" fill="url(#${p}w)"/>
      <path d="M22,94 H116 M236,96 H334 M48,108 H128 M248,112 H346" stroke="#a6cbc4" stroke-width="1.2" opacity=".28"/>
      <path d="M132,136 C152,110 170,96 184,84 L196,84 C190,98 188,114 202,136 Z" fill="#1c2527"/>
      <path d="M162,136 C171,114 180,98 189,84" fill="none" stroke="${accent}" stroke-width="1.3" stroke-dasharray="5 5" opacity=".7"/>
      <path d="M10,136 L14,82 M20,136 L26,90 M32,136 L29,96 M44,136 L48,102 M318,136 L314,92 M332,136 L336,84 M346,136 L341,94" stroke="#0c1718" stroke-width="2.6" stroke-linecap="round"/>
      <g stroke="#d5ebe6" stroke-width="1" opacity=".28">
        <line x1="64" y1="14" x2="54" y2="42"/><line x1="126" y1="8" x2="116" y2="38"/>
        <line x1="194" y1="18" x2="184" y2="48"/><line x1="258" y1="10" x2="248" y2="40"/>
        <line x1="312" y1="22" x2="302" y2="52"/><line x1="94" y1="48" x2="84" y2="76"/>
        <line x1="228" y1="42" x2="218" y2="72"/>
      </g>`;
  } else if (id === 'maple') {
    inner = `
      <defs>
        <linearGradient id="${p}s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#221720"/>
          <stop offset="52%" stop-color="#9c3f20"/>
          <stop offset="100%" stop-color="#f2b872"/>
        </linearGradient>
      </defs>
      <rect width="360" height="136" fill="url(#${p}s)"/>
      <circle cx="256" cy="46" r="14" fill="#ffe9bd" opacity=".82"/>
      <path d="M0,78 L64,50 L132,74 L208,44 L288,72 L360,54 L360,136 L0,136 Z" fill="#591e17"/>
      <path d="M0,88 Q90,72 178,86 T360,80 L360,136 L0,136 Z" fill="#38130f"/>
      <circle cx="34" cy="76" r="24" fill="#c93318"/><circle cx="72" cy="84" r="20" fill="#e65b22"/>
      <circle cx="104" cy="92" r="16" fill="#f09a32"/><circle cx="326" cy="74" r="26" fill="#b82914"/>
      <circle cx="288" cy="84" r="20" fill="#e85820"/><circle cx="258" cy="92" r="15" fill="#ed9d34"/>
      <path d="M126,136 C158,116 210,110 206,94 C203,85 178,82 162,78 L171,77 C194,81 222,87 222,98 C222,114 190,122 184,136 Z" fill="#1e1c1e"/>
      <path d="M150,136 C174,117 215,109 213,95 C211,88 190,83 168,78" fill="none" stroke="#fff1d0" stroke-width="1.5" stroke-dasharray="6 5" opacity=".85"/>
      <g fill="${accent}" opacity=".85">
        <polygon points="126,44 132,48 128,53 123,49"/><polygon points="214,34 220,37 216,42 211,39"/>
        <polygon points="174,58 180,61 176,65 171,62"/><polygon points="274,56 280,59 276,64 271,60"/>
      </g>`;
  } else if (id === 'snow') {
    inner = `
      <defs>
        <linearGradient id="${p}s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#131e30"/>
          <stop offset="56%" stop-color="#3a587a"/>
          <stop offset="100%" stop-color="#c3d9ed"/>
        </linearGradient>
      </defs>
      <rect width="360" height="136" fill="url(#${p}s)"/>
      <polygon points="0,84 58,34 114,76 178,24 244,74 304,36 360,72 360,136 0,136" fill="#466484"/>
      <polygon points="58,34 78,56 44,54" fill="#e6f2fc"/><polygon points="178,24 206,56 156,52" fill="#eff7ff"/>
      <polygon points="304,36 326,56 288,54" fill="#dfeefb"/>
      <path d="M0,92 Q96,76 184,88 T360,82 L360,136 L0,136 Z" fill="#c7dcf0"/>
      <g fill="#1c2f44">
        <polygon points="24,96 34,64 44,96"/><polygon points="48,100 57,72 66,100"/>
        <polygon points="300,96 310,66 320,96"/><polygon points="326,102 338,62 350,102"/>
      </g>
      <path d="M128,136 C150,114 204,108 198,94 C194,87 174,84 162,81 L170,80 C188,83 214,88 214,98 C214,112 184,122 178,136 Z" fill="#7c98b5"/>
      <path d="M148,136 C168,116 206,109 205,96" fill="none" stroke="#f5fbff" stroke-width="2" opacity=".82"/>
      <g fill="#ffffff" opacity=".75">
        <circle cx="52" cy="24" r="1.5"/><circle cx="118" cy="18" r="1.8"/><circle cx="164" cy="46" r="1.4"/>
        <circle cx="232" cy="28" r="1.8"/><circle cx="284" cy="20" r="1.4"/><circle cx="332" cy="42" r="1.6"/>
        <circle cx="92" cy="58" r="1.3"/><circle cx="256" cy="60" r="1.5"/>
      </g>`;
  } else if (id === 'rain') {
    inner = `
      <defs>
        <linearGradient id="${p}s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#070b15"/>
          <stop offset="56%" stop-color="#162138"/>
          <stop offset="100%" stop-color="#352946"/>
        </linearGradient>
        <linearGradient id="${p}r" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1b2234"/>
          <stop offset="100%" stop-color="#0b0f18"/>
        </linearGradient>
      </defs>
      <rect width="360" height="136" fill="url(#${p}s)"/>
      <rect x="0" y="68" width="360" height="22" fill="${accent}" opacity=".14"/>
      <path d="M0,88 L0,52 L18,52 L18,64 L32,64 L32,36 L52,36 L52,58 L70,58 L70,26 L88,26 L88,54 L108,54 L108,42 L126,42 L126,64 L148,64 L148,30 L166,30 L166,48 L186,48 L186,20 L198,20 L198,46 L218,46 L218,34 L238,34 L238,58 L256,58 L256,28 L278,28 L278,52 L298,52 L298,38 L318,38 L318,60 L338,60 L338,44 L360,44 L360,88 Z" fill="#0d1322"/>
      <g fill="#ffca7a" opacity=".78">
        <rect x="37" y="42" width="3" height="3"/><rect x="44" y="48" width="3" height="3"/>
        <rect x="75" y="32" width="3" height="3"/><rect x="81" y="40" width="3" height="3"/>
        <rect x="153" y="38" width="3" height="3"/><rect x="190" y="28" width="3" height="3"/>
        <rect x="262" y="34" width="3" height="3"/><rect x="270" y="42" width="3" height="3"/>
        <rect x="304" y="46" width="3" height="3"/>
      </g>
      <g fill="${accent}" opacity=".85">
        <rect x="76" y="48" width="4" height="2"/><rect x="190" y="36" width="5" height="2"/>
        <rect x="223" y="42" width="4" height="2"/><rect x="344" y="52" width="4" height="2"/>
        <circle cx="192" cy="18" r="1.6" fill="#ff5517"/><circle cx="79" cy="24" r="1.5" fill="#ff5517"/>
      </g>
      <rect x="0" y="86" width="360" height="50" fill="url(#${p}r)"/>
      <path d="M122,136 L174,86 L196,86 L236,136 Z" fill="#151b29"/>
      <path d="M184,86 L178,136" stroke="#ff5517" stroke-width="1.6" stroke-dasharray="6 5" opacity=".88"/>
      <path d="M76,94 V120 M192,92 V124 M266,94 V118" stroke="${accent}" stroke-width="2" opacity=".32"/>
      <path d="M150,104 V130 M214,102 V128" stroke="#ff5517" stroke-width="2" opacity=".36"/>
      <g stroke="#b8d8ff" stroke-width="1" opacity=".30">
        <line x1="42" y1="12" x2="32" y2="42"/><line x1="112" y1="8" x2="102" y2="38"/>
        <line x1="176" y1="16" x2="166" y2="46"/><line x1="244" y1="10" x2="234" y2="40"/>
        <line x1="316" y1="14" x2="306" y2="44"/><line x1="280" y1="54" x2="270" y2="82"/>
        <line x1="138" y1="52" x2="128" y2="80"/>
      </g>`;
  } else if (id === 'coast') {
    inner = `
      <defs>
        <linearGradient id="${p}s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#112b4a"/>
          <stop offset="56%" stop-color="#3275ad"/>
          <stop offset="100%" stop-color="#f7d6a3"/>
        </linearGradient>
        <linearGradient id="${p}o" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#21729c"/>
          <stop offset="100%" stop-color="#0d3452"/>
        </linearGradient>
      </defs>
      <rect width="360" height="136" fill="url(#${p}s)"/>
      <circle cx="286" cy="42" r="14" fill="#fff7da" opacity=".92"/>
      <rect x="0" y="72" width="360" height="64" fill="url(#${p}o)"/>
      <path d="M236,80 H334 M254,88 H322 M268,96 H312" stroke="#ffecc4" stroke-width="1.5" opacity=".45"/>
      <path d="M204,72 L248,60 L278,66 L296,72 Z" fill="#2e4e66"/>
      <path d="M0,48 L56,54 L112,74 L168,94 L214,136 L0,136 Z" fill="#5b483b"/>
      <path d="M0,62 L46,66 L94,84 L138,136 L0,136 Z" fill="#3a2d25"/>
      <path d="M98,136 C128,110 162,96 184,82 L198,84 C182,100 162,116 156,136 Z" fill="#22252b"/>
      <path d="M126,136 C148,114 172,98 190,83" fill="none" stroke="#fff6e0" stroke-width="1.4" stroke-dasharray="6 5" opacity=".82"/>
      <path d="M158,136 C168,116 184,100 198,84" fill="none" stroke="${accent}" stroke-width="2" opacity=".85"/>`;
  } else if (id === 'sakura') {
    inner = `
      <defs>
        <linearGradient id="${p}s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#24192c"/>
          <stop offset="52%" stop-color="#9e5a74"/>
          <stop offset="100%" stop-color="#fbd4cf"/>
        </linearGradient>
      </defs>
      <rect width="360" height="136" fill="url(#${p}s)"/>
      <path d="M112,84 L182,34 L252,84 Z" fill="#46334c"/>
      <polygon points="182,34 202,49 190,48 182,53 174,48 162,49" fill="#fdf2f4" opacity=".92"/>
      <path d="M0,86 Q88,72 180,84 T360,78 L360,136 L0,136 Z" fill="#261929"/>
      <path d="M128,136 C158,116 208,108 204,94 C200,86 176,84 162,81 L170,80 C192,83 220,88 220,98 C220,114 188,122 180,136 Z" fill="#1e1b22"/>
      <path d="M152,136 C174,117 212,109 211,96" fill="none" stroke="#ffeef4" stroke-width="1.4" stroke-dasharray="6 5" opacity=".8"/>
      <path d="M0,30 Q52,36 96,58 M360,24 Q306,36 264,56" fill="none" stroke="#1e1118" stroke-width="4" stroke-linecap="round"/>
      <g fill="#ffa8c4" opacity=".92">
        <circle cx="28" cy="34" r="16"/><circle cx="60" cy="40" r="14"/><circle cx="88" cy="52" r="11"/>
        <circle cx="332" cy="28" r="18"/><circle cx="298" cy="38" r="15"/><circle cx="268" cy="52" r="11"/>
      </g>
      <g fill="#ffd8e6" opacity=".85">
        <circle cx="42" cy="30" r="9"/><circle cx="76" cy="46" r="7"/>
        <circle cx="316" cy="30" r="10"/><circle cx="282" cy="46" r="7"/>
      </g>
      <g fill="${accent}" opacity=".9">
        <ellipse cx="128" cy="46" rx="3" ry="1.6" transform="rotate(-24 128 46)"/>
        <ellipse cx="222" cy="42" rx="3" ry="1.6" transform="rotate(28 222 42)"/>
        <ellipse cx="152" cy="68" rx="2.6" ry="1.4" transform="rotate(-18 152 68)"/>
        <ellipse cx="246" cy="70" rx="2.8" ry="1.4" transform="rotate(20 246 70)"/>
      </g>`;
  } else {
    // Graceful generic fallback for any custom biome id
    inner = `
      <defs>
        <linearGradient id="${p}s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1b1512"/>
          <stop offset="100%" stop-color="${accent}"/>
        </linearGradient>
      </defs>
      <rect width="360" height="136" fill="url(#${p}s)"/>
      <path d="M0,92 L92,58 L184,86 L278,52 L360,82 L360,136 L0,136 Z" fill="#2a1d17"/>
      <path d="M138,136 L176,86 L194,86 L220,136 Z" fill="#181412"/>`;
  }

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 360 136');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = inner;
  return svg;
}

export function createMenu(o = {}) {
  injectStyle();

  const existing = document.getElementById('kmenu');
  if (existing) {
    existing._kmDestroy?.();
    existing.remove();
  }

  const root = document.createElement('div');
  root.id = 'kmenu';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.style.display = 'none';
  document.body.appendChild(root);

  const biomeList =
    Array.isArray(o.biomes) && o.biomes.length
      ? o.biomes
      : Array.isArray(BIOMES) && BIOMES.length
      ? BIOMES
      : [];

  let open = false;
  let screen = 'title';
  let settingsReturn = 'main';
  let license = 'C2';
  let singleExpanded = false;
  let drillIdx = 0;
  let biomeIdx = 0;
  let focusIdx = 0;
  let mainFocusIdx = 0;
  let pauseFocusIdx = 0;
  let rows = [];
  let renderSeq = 0;
  let navSeq = 0;
  let svgUid = 0;
  let curSettings = null;
  let screenQuickStep = null;

  try {
    const savedBiome = JSON.parse(localStorage.getItem(STORAGE_BIOME_KEY));
    if (Number.isInteger(savedBiome) && biomeList.length) {
      biomeIdx = clamp(savedBiome, 0, biomeList.length - 1);
    }
  } catch {}

  // Gamepad polling state
  let gpRaf = 0;
  let gpInitialized = false;
  let gpWasModal = false;
  let gpPrevA = false;
  let gpPrevB = false;
  let gpPrevLB = false;
  let gpPrevRB = false;
  let gpPrevStart = false;
  let gpLastBtnTime = 0;
  let gpHeldDir = '';
  let gpNextDirTime = 0;
  const gpAxisRest = new Map();

  function persistBiome(idx) {
    try {
      localStorage.setItem(STORAGE_BIOME_KEY, JSON.stringify(idx));
    } catch {}
  }

  function getLang() {
    return o.getLang?.() === 'en' ? 'en' : 'zh';
  }

  function tr(zh, vars) {
    if (typeof o.tr === 'function') return o.tr(zh, vars);
    let s = getLang() === 'en' && MENU_EN[zh] ? MENU_EN[zh] : zh;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        s = s.replaceAll('{' + k + '}', String(v));
      }
    }
    return s;
  }

  function biomeName(b) {
    if (!b) return '';
    return getLang() === 'en' ? b.en || tr(b.zh || b.id || '') : b.zh || b.en || b.id || '';
  }

  function switchLang(lang) {
    const next = lang === 'en' ? 'en' : 'zh';
    if (getLang() === next) return;
    const before = renderSeq;
    o.setLang?.(next);
    if (renderSeq === before && open) {
      render({ animate: false, preserveScroll: true });
    }
  }

  function getDrills(lic) {
    const list = o.items?.(lic);
    if (Array.isArray(list) && list.length > 0) return list;
    return lic === 'C1' ? DEFAULT_DRILLS_C1 : DEFAULT_DRILLS_C2;
  }

  function readSettings() {
    const raw = o.getSettings?.() || {};
    return {
      spring: clamp(roundTo(Number.isFinite(raw.spring) ? raw.spring : 2.3, 1), 1.0, 3.5),
      damping: clamp(roundTo(Number.isFinite(raw.damping) ? raw.damping : 0.65, 2), 0.2, 1.0),
      volume: clamp(Math.round(Number.isFinite(raw.volume) ? raw.volume : 45), 0, 100),
      music: clamp(Math.round(Number.isFinite(raw.music) ? raw.music : 40), 0, 100),
      voice: clamp(Math.round(Number.isFinite(raw.voice) ? raw.voice : 80), 0, 100),
      season: clamp(Math.round(Number.isFinite(raw.season) ? raw.season : 0), 0, 3),
      night: Boolean(raw.night),
      alerts: raw.alerts === undefined ? true : Boolean(raw.alerts),
      tilt: raw.tilt || 'rally',
      tiltFull: clamp(Math.round(Number.isFinite(raw.tiltFull) ? raw.tiltFull : 32), 18, 50),
    };
  }

  function applySettings(partial) {
    if (!curSettings) curSettings = readSettings();
    Object.assign(curSettings, partial);
    o.setSettings?.(partial);
  }

  function rememberCurrentFocus() {
    if (screen === 'main') mainFocusIdx = focusIdx;
    else if (screen === 'pause') pauseFocusIdx = focusIdx;
  }

  function setFocus(idx, { scroll = true, domFocus = false } = {}) {
    if (!rows.length) return;
    const count = rows.length;
    focusIdx = ((idx % count) + count) % count;
    rememberCurrentFocus();
    for (let i = 0; i < count; i++) {
      const active = i === focusIdx;
      rows[i].el.classList.toggle('km-focus', active);
      rows[i].onFocus?.(active);
    }
    const target = rows[focusIdx];
    if (scroll) {
      target.el.scrollIntoView({ block: 'nearest' });
    }
    if (domFocus) {
      const node = target.focusEl || target.el;
      if (node && typeof node.focus === 'function') {
        node.focus({ preventScroll: true });
      }
    }
  }

  function bindPointerHover(rowEl, rowIndex) {
    rowEl.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') setFocus(rowIndex, { scroll: false });
    });
  }

  function addRow(entry) {
    const idx = rows.length;
    rows.push(entry);
    bindPointerHover(entry.el, idx);
    return idx;
  }

  function startGame(cfg) {
    hide();
    o.start?.(cfg);
  }

  function doResume() {
    hide();
    o.resume?.();
  }

  function doRestart() {
    hide();
    o.restart?.();
  }

  function doToMenu() {
    const seq = navSeq;
    o.toMenu?.();
    if (open && navSeq === seq && screen === 'pause') {
      showMain();
    }
  }

  function goBack() {
    if (screen === 'title') return;
    if (screen === 'main') {
      navigate('title', { focus: 0, animate: true });
      return;
    }
    if (screen === 'yard' || screen === 'road' || screen === 'rally') {
      navigate('main', { focus: mainFocusIdx, animate: true });
      return;
    }
    if (screen === 'settings') {
      const target = settingsReturn === 'pause' ? 'pause' : 'main';
      const restore = target === 'pause' ? pauseFocusIdx : mainFocusIdx;
      navigate(target, { focus: restore, animate: true });
      return;
    }
    if (screen === 'pause') {
      doResume();
    }
  }

  function navigate(nextScreen, { focus = 0, animate = true } = {}) {
    rememberCurrentFocus();
    navSeq++;
    screen = nextScreen;
    if (nextScreen === 'yard') singleExpanded = false;
    if (nextScreen === 'settings') curSettings = readSettings();
    focusIdx = focus;
    if (!open) {
      open = true;
      root.style.display = 'block';
      startGamepad();
    }
    render({ animate });
  }

  function buildLanguageBar() {
    const lang = getLang();
    const bar = el('div', 'km-lang-bar');
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', tr('切换语言'));

    const zhBtn = btn('km-lang-btn' + (lang === 'zh' ? ' km-active' : ''), tr('中文'), tr('中文'));
    zhBtn.setAttribute('aria-pressed', String(lang === 'zh'));
    zhBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      switchLang('zh');
    });

    const enBtn = btn('km-lang-btn' + (lang === 'en' ? ' km-active' : ''), 'EN', tr('英文'));
    enBtn.setAttribute('aria-pressed', String(lang === 'en'));
    enBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      switchLang('en');
    });

    bar.append(zhBtn, enBtn);
    return bar;
  }

  function buildHint(textKey) {
    const h = el('div', 'km-hint');
    h.append(el('span', 'km-hint-dot'), el('span', null, tr(textKey)));
    return h;
  }

  function buildScreenHeader({ code, locationKey, titleKey, counterEl, accent }) {
    const head = el('div', 'km-head');
    const meta = el('div', 'km-meta');
    meta.append(
      pinSvg(),
      el('span', 'km-meta-code', code),
      el('span', 'km-meta-sep', '//'),
      el('span', null, tr(locationKey))
    );

    const bar = el('div', 'km-head-bar');
    const left = el('div', 'km-head-left');
    left.append(speedStripes(true), el('h2', 'km-screen-title', tr(titleKey)));
    bar.append(left);
    if (counterEl) bar.append(counterEl);

    const rule = el('div', 'km-rule');
    if (accent) rule.style.setProperty('--km-accent', safeHex(accent));
    head.append(meta, bar, rule);
    return { head, rule };
  }

  function buildPrimaryTab(num, titleKey, subKey, action) {
    const titleText = tr(titleKey);
    const tab = btn('km-tab', null, titleText);
    const body = el('span', 'km-tab-body');
    body.append(el('span', 'km-tab-title', titleText));
    if (subKey) body.append(el('span', 'km-tab-sub', tr(subKey)));
    tab.append(
      el('span', 'km-tab-num', num),
      body,
      el('span', 'km-tab-chev', '»')
    );
    const idx = addRow({ el: tab, activate: action });
    tab.addEventListener('click', () => {
      setFocus(idx, { scroll: false });
      action();
    });
    return tab;
  }

  function buildLicenseRow(c1LabelKey, onChange) {
    const row = el('div', 'km-row');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', tr('驾照类型'));

    const top = el('div', 'km-row-top');
    top.append(el('span', 'km-row-label', tr('驾照类型')));

    const seg = el('div', 'km-seg');
    const c2Text = tr('C2 自动挡');
    const c1Text = tr(c1LabelKey);

    const bC2 = btn('km-seg-btn' + (license === 'C2' ? ' km-active' : ''), c2Text, c2Text);
    bC2.setAttribute('aria-pressed', String(license === 'C2'));
    const bC1 = btn('km-seg-btn' + (license === 'C1' ? ' km-active' : ''), c1Text, c1Text);
    bC1.setAttribute('aria-pressed', String(license === 'C1'));

    const entry = {
      el: row,
      focusEl: license === 'C2' ? bC2 : bC1,
      step: (dir) => setLic(dir < 0 ? 'C2' : 'C1'),
      activate: () => setLic(license === 'C2' ? 'C1' : 'C2'),
    };

    const setLic = (next) => {
      if (license === next) return;
      license = next;
      entry.focusEl = license === 'C2' ? bC2 : bC1;
      bC2.classList.toggle('km-active', license === 'C2');
      bC2.setAttribute('aria-pressed', String(license === 'C2'));
      bC1.classList.toggle('km-active', license === 'C1');
      bC1.setAttribute('aria-pressed', String(license === 'C1'));
      onChange?.(license);
    };

    const rowIdx = addRow(entry);

    bC2.addEventListener('click', () => {
      setFocus(rowIdx, { scroll: false });
      setLic('C2');
    });
    bC1.addEventListener('click', () => {
      setFocus(rowIdx, { scroll: false });
      setLic('C1');
    });

    seg.append(bC2, bC1);
    row.append(top, seg);
    return row;
  }

  function buildActionRow(labelKey, subKey, onActivate, extraCls = '', chevron = '›') {
    const labelText = tr(labelKey);
    const b = btn('km-row' + (extraCls ? ' ' + extraCls : ''), null, labelText);
    const main = el('span', 'km-row-main');
    main.append(el('span', 'km-row-label', labelText));
    if (subKey) main.append(el('span', 'km-row-sub', tr(subKey)));
    b.append(main);
    if (chevron) b.append(el('span', 'km-row-chev', chevron));
    const idx = addRow({ el: b, activate: onActivate });
    b.addEventListener('click', () => {
      setFocus(idx, { scroll: false });
      onActivate();
    });
    return b;
  }

  function renderTitle(stage) {
    stage.classList.add('km-title-stage');
    stage.append(buildLanguageBar());

    const topMeta = el('div', 'km-title-top km-meta');
    topMeta.append(
      pinSvg(),
      el('span', 'km-meta-code', 'IKUN'),
      el('span', 'km-meta-sep', '//'),
      el('span', null, tr('驾校训练场 · 八大拉力赛区'))
    );

    const hero = el('div', 'km-title-hero');

    const kickerRow = el('div', 'km-title-kicker-row');
    kickerRow.append(speedStripes(true), el('span', 'km-title-tag', tr('驾考训练 · 道路考试 · 八域拉力')));

    const lockup = el('div', 'km-title-lockup');
    lockup.append(badgeSvg('km-title-badge'), el('h1', 'km-hero-title', tr('iKun驾校')));

    const rule = el('div', 'km-rule');
    const sub = el('p', 'km-title-sub', tr('场地训练 · 道路模拟 · 八大独立拉力赛段'));

    const promptText = tr('按 Enter 或点击开始');
    const goMain = () => navigate('main', { focus: 0, animate: true });
    const cta = btn('km-start-cta', null, promptText);
    cta.append(el('span', null, promptText), el('span', 'km-start-chev', '»'));
    cta.addEventListener('click', (e) => {
      e.stopPropagation();
      goMain();
    });

    hero.append(kickerRow, lockup, rule, sub, cta);
    stage.append(topMeta, hero, buildHint('Enter / 点击开始 · L 切换语言'));
    stage.addEventListener('click', goMain);

    addRow({ el: cta, activate: goMain });
  }

  function renderMain(stage) {
    stage.append(buildLanguageBar());

    const col = el('div', 'km-col');

    const head = el('div', 'km-head');
    const meta = el('div', 'km-meta');
    meta.append(
      badgeSvg('km-badge-svg'),
      el('span', 'km-meta-code', tr('iKun驾校')),
      el('span', 'km-meta-sep', '//'),
      pinSvg(),
      el('span', null, tr('驾校训练场 · 八大拉力赛区'))
    );

    const bar = el('div', 'km-head-bar');
    const left = el('div', 'km-head-left');
    left.append(speedStripes(true), el('h1', 'km-screen-title', tr('选择模式')));
    bar.append(left);
    head.append(meta, bar, el('div', 'km-rule'));

    const scroll = el('nav', 'km-scroll km-tab-list');
    scroll.setAttribute('aria-label', tr('主菜单'));

    const items = [
      {
        num: '01',
        title: '科目二',
        sub: '倒车入库 · 侧方停车 · 曲线行驶 · 直角转弯 · 坡道起步',
        action: () => navigate('yard', { focus: 0, animate: true }),
      },
      {
        num: '02',
        title: '科目三',
        sub: '道路模拟考试 · 灯光起步 · 变道通行 · 靠边停车',
        action: () => navigate('road', { focus: 0, animate: true }),
      },
      {
        num: '03',
        title: '拉力赛',
        sub: '8 大独立地貌赛段 · 砂石 · 湿地 · 柏油 · 雪地',
        action: () => navigate('rally', { focus: 0, animate: true }),
      },
      {
        num: '04',
        title: '新手教程',
        sub: '第一次开车？从这里开始',
        action: () => startGame({ kind: 'tutorial' }),
      },
      {
        num: '05',
        title: '设置',
        sub: '悬挂 · 声音 · 提示 · 场地 · 输入设备 · 语言',
        action: () => {
          settingsReturn = 'main';
          navigate('settings', { focus: 0, animate: true });
        },
      },
    ];

    for (const item of items) {
      scroll.append(buildPrimaryTab(item.num, item.title, item.sub, item.action));
    }

    col.append(head, scroll, buildHint('↑↓ 选择 · Enter 确认 · L 语言 · Esc 返回'));
    stage.append(col);
  }

  function renderYard(stage) {
    const col = el('div', 'km-col');
    const { head } = buildScreenHeader({
      code: '01',
      locationKey: '训练场 · 科目二考场',
      titleKey: '科目二',
    });

    const scroll = el('div', 'km-scroll');

    scroll.append(
      buildLicenseRow('C1 手动挡', () => {
        const drills = getDrills(license);
        drillIdx = clamp(drillIdx, 0, drills.length - 1);
        if (singleExpanded) render({ animate: false, preserveScroll: true });
      })
    );

    const toggleSingle = () => {
      singleExpanded = !singleExpanded;
      focusIdx = singleExpanded ? 2 : 1;
      render({ animate: false, preserveScroll: true });
    };
    const singleBtn = buildActionRow(
      '单项练习',
      '选择单项练习项目',
      toggleSingle,
      '',
      singleExpanded ? '⌄' : '›'
    );
    singleBtn.setAttribute('aria-expanded', String(singleExpanded));
    scroll.append(singleBtn);

    if (singleExpanded) {
      const drills = getDrills(license);
      drillIdx = clamp(drillIdx, 0, drills.length - 1);

      const drillRow = el('div', 'km-row');
      drillRow.setAttribute('role', 'group');
      drillRow.setAttribute('aria-label', tr('单项练习'));
      const grid = el('div', 'km-drills');
      const drillBtns = [];

      const drillEntry = {
        el: drillRow,
        focusEl: null,
        step: (dir) => {
          drillIdx = clamp(drillIdx + dir, 0, drills.length - 1);
          syncDrills(true);
        },
        activate: () => launchDrill(drillIdx),
        onFocus: (active) => syncDrills(active),
      };

      const syncDrills = (rowFocused) => {
        drillEntry.focusEl = drillBtns[drillIdx] || drillRow;
        drillBtns.forEach((b, i) => {
          const active = rowFocused && i === drillIdx;
          b.classList.toggle('km-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
      };

      const launchDrill = (idx) => {
        startGame({ kind: 'yard', license, mode: 'single', item: idx });
      };

      const drillRowIdx = addRow(drillEntry);

      drills.forEach((name, i) => {
        const text = tr(name);
        const db = btn('km-drill-btn', text, text);
        db.addEventListener('pointerenter', (e) => {
          if (e.pointerType === 'mouse') {
            drillIdx = i;
            setFocus(drillRowIdx, { scroll: false });
          }
        });
        db.addEventListener('click', () => {
          drillIdx = i;
          setFocus(drillRowIdx, { scroll: false });
          launchDrill(i);
        });
        drillBtns.push(db);
        grid.append(db);
      });

      drillRow.append(grid);
      scroll.append(drillRow);
    }

    scroll.append(
      buildActionRow('全场连练', '按考场路线依次完成全部项目', () =>
        startGame({ kind: 'yard', license, mode: 'full', item: 0 })
      )
    );
    scroll.append(
      buildActionRow(
        '模拟考试',
        '标准评分，80 分及格',
        () => startGame({ kind: 'yard', license, mode: 'exam', item: 0 }),
        'km-cta',
        '»'
      )
    );
    scroll.append(buildActionRow('返回', null, goBack, 'km-row-back', '‹'));

    col.append(head, scroll, buildHint('↑↓ 选择 · ←→ 调节 · Esc 返回'));
    stage.append(col);
  }

  function renderRoad(stage) {
    const col = el('div', 'km-col km-col-wide');
    const { head } = buildScreenHeader({
      code: '02',
      locationKey: '城市公开道路 · 科目三',
      titleKey: '科目三',
    });

    const scroll = el('div', 'km-scroll');

    const brief = el('div', 'km-brief');
    brief.append(
      el('p', 'km-brief-desc', tr('仅支持键鼠或标准手柄。绕车检查后，操作驾驶室内高亮的部件。90 分合格。'))
    );

    const kbLine = el('div', 'km-brief-line');
    const kbTag = el('span', 'km-brief-tag');
    kbTag.append(el('span', null, tr('键鼠')));
    const kbTextEl = el('span', null, '');
    kbLine.append(kbTag, kbTextEl);

    const padLine = el('div', 'km-brief-line');
    const padTag = el('span', 'km-brief-tag');
    padTag.append(el('span', null, tr('手柄')));
    padLine.append(
      padTag,
      el('span', null, tr('左杆转向 · 右杆环视 · 十字键选件 · X 操作 · B 确认 · RT/LT 踏板 · LB/RB 换挡 · 左杆按下离合'))
    );

    const syncRoadHints = () => {
      kbTextEl.textContent = tr(
        license === 'C1'
          ? 'W/S 油门刹车 · A/D 转向 · Shift 离合 · 0/1-5/B 换挡 · Q/E 转向灯 · 拖动环视 · Tab 选件 · F 操作'
          : 'W/S 油门刹车 · A/D 转向 · Q/E 转向灯 · 1-4 换挡 · 空格 手刹 · 拖动环视 · Tab 选件 · F 操作'
      );
    };
    syncRoadHints();

    const briefGrid = el('div', 'km-brief-grid');
    briefGrid.append(kbLine, padLine);
    if (!touch) brief.append(briefGrid);
    scroll.append(brief);

    scroll.append(buildLicenseRow('C1 手动挡', syncRoadHints));
    scroll.append(
      buildActionRow(
        '开始科目三',
        '进入道路驾驶模拟',
        () => startGame({ kind: 'road', license }),
        'km-cta',
        '»'
      )
    );
    scroll.append(buildActionRow('返回', null, goBack, 'km-row-back', '‹'));

    col.append(head, scroll, buildHint('↑↓ 选择 · ←→ 调节 · Esc 返回'));
    stage.append(col);
  }

  function renderRally(stage) {
    const total = biomeList.length;
    if (total > 0) biomeIdx = clamp(biomeIdx, 0, total - 1);

    const col = el('div', 'km-col km-col-wide');
    const counterEl = el('div', 'km-counter');
    const counterCur = el('strong', null, total ? pad2(biomeIdx + 1) : '00');
    const counterTot = el('span', null, ` / ${pad2(total)}`);
    counterEl.append(counterCur, counterTot);

    const initialAccent = safeHex(biomeList[biomeIdx]?.accent, '#ff5517');
    const { head, rule } = buildScreenHeader({
      code: '03',
      locationKey: '独立地貌赛段',
      titleKey: '拉力赛',
      counterEl,
      accent: initialAccent,
    });

    const scroll = el('div', 'km-scroll');

    // Biome selector row (focused by default for immediate left/right map cycling)
    const biomeRow = el('div', 'km-biome-row');
    biomeRow.setAttribute('role', 'group');
    biomeRow.setAttribute('aria-label', tr('选择赛段'));

    const stageBox = el('div', 'km-biome-stage');
    const artWrap = el('div', 'km-biome-art');
    const veil = el('div', 'km-biome-veil');

    const topBar = el('div', 'km-biome-top');
    const locWrap = el('span', 'km-biome-loc');
    const locText = el('span', null, '');
    locWrap.append(pinSvg(), locText);
    const pillsWrap = el('div', 'km-biome-pills');
    topBar.append(locWrap, pillsWrap);

    const bottomBar = el('div', 'km-biome-bottom');
    const nameWrap = el('div', 'km-biome-name-wrap');
    const swatchEl = el('span', 'km-biome-swatch');
    const nameEl = el('h3', 'km-biome-name', '');
    nameWrap.append(swatchEl, nameEl);

    const arrows = el('div', 'km-biome-arrows');
    const prevBtn = btn('km-cycle-btn', '‹', tr('上一个赛段'));
    const nextBtn = btn('km-cycle-btn', '›', tr('下一个赛段'));
    arrows.append(prevBtn, nextBtn);

    bottomBar.append(nameWrap, arrows);
    stageBox.append(artWrap, veil, topBar, bottomBar);

    const strip = el('div', 'km-biome-strip');
    const dotBtns = [];

    const bestStrip = el('div', 'km-best-strip');
    const bestKey = el('span', 'km-best-key', tr('最佳成绩'));
    const bestVal = el('span', 'km-best-val', '');
    const goalsEl = el('span', 'km-goals');
    bestStrip.append(bestKey, goalsEl, bestVal);

    let swapRaf = 0;

    const makePill = (labelKey, isAccent = false) => {
      const p = el('span', isAccent ? 'km-pill km-pill-accent' : 'km-pill');
      p.append(el('span', null, tr(labelKey)));
      return p;
    };

    const syncBiomeUI = (dir = 0) => {
      const b = biomeList[biomeIdx];
      const accent = safeHex(b?.accent, '#ff5517');

      counterCur.textContent = total ? pad2(biomeIdx + 1) : '00';
      rule.style.setProperty('--km-accent', accent);
      biomeRow.style.setProperty('--km-accent', accent);
      bestStrip.style.setProperty('--km-accent', accent);

      locText.textContent = tr('赛段 {n}', { n: pad2(biomeIdx + 1) });
      nameEl.textContent = biomeName(b);

      pillsWrap.replaceChildren();
      if (b) {
        const surfKey = SURFACE_LABEL[b.surface];
        if (surfKey) pillsWrap.append(makePill(surfKey, true));
        const weatherKey = WEATHER_LABEL[b.weather];
        if (weatherKey) pillsWrap.append(makePill(weatherKey));
        if (b.night) pillsWrap.append(makePill('夜赛'));
      }

      const nextSvg = buildBiomeIllustration(b, ++svgUid);
      if (swapRaf) cancelAnimationFrame(swapRaf);
      artWrap.classList.remove('km-swap-left', 'km-swap-right');
      artWrap.replaceChildren(nextSvg);
      if (dir !== 0) {
        const cls = dir > 0 ? 'km-swap-left' : 'km-swap-right';
        artWrap.classList.add(cls);
        void artWrap.offsetWidth;
        swapRaf = requestAnimationFrame(() => {
          swapRaf = 0;
          artWrap.classList.remove('km-swap-left', 'km-swap-right');
        });
      }

      dotBtns.forEach((db, i) => {
        const active = i === biomeIdx;
        db.classList.toggle('km-active', active);
        db.setAttribute('aria-pressed', String(active));
      });

      const best = o.best?.(biomeIdx);
      const medals = o.medals?.(biomeIdx);
      bestStrip.dataset.medal = medals?.won || '';
      goalsEl.replaceChildren(
        ...(medals?.goals || []).map((g) => {
          const e = el('span', `km-goal km-${g.id}`, g.time);
          e.title = g.name;
          e.setAttribute('aria-label', `${g.name} ${g.time}`);
          return e;
        })
      );
      if (best) {
        bestVal.textContent = String(best);
        bestVal.classList.remove('km-best-empty');
      } else {
        bestVal.textContent = tr('还没有成绩');
        bestVal.classList.add('km-best-empty');
      }
    };

    const selectBiome = (nextIdx, dir = 0) => {
      if (!total) return;
      const wrapped = ((nextIdx % total) + total) % total;
      if (wrapped === biomeIdx && dir === 0) return;
      biomeIdx = wrapped;
      persistBiome(biomeIdx);
      syncBiomeUI(dir);
    };

    const stepBiome = (dir) => {
      if (!total) return;
      selectBiome(biomeIdx + (dir < 0 ? -1 : 1), dir < 0 ? -1 : 1);
    };

    const biomeRowIdx = addRow({
      el: biomeRow,
      focusEl: nextBtn,
      step: stepBiome,
      activate: () => {
        if (rows.length > 2) setFocus(2, { scroll: true, domFocus: true });
      },
    });

    screenQuickStep = stepBiome;

    prevBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setFocus(biomeRowIdx, { scroll: false });
      stepBiome(-1);
    });
    nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setFocus(biomeRowIdx, { scroll: false });
      stepBiome(1);
    });

    stageBox.addEventListener('click', () => {
      setFocus(biomeRowIdx, { scroll: false });
    });

    // Touch horizontal swipe on the biome vignette
    let swipeX = null;
    let swipeY = null;
    stageBox.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      swipeX = e.clientX;
      swipeY = e.clientY;
    });
    stageBox.addEventListener('pointerup', (e) => {
      if (swipeX == null || e.pointerType === 'mouse') return;
      const dx = e.clientX - swipeX;
      const dy = e.clientY - swipeY;
      swipeX = null;
      swipeY = null;
      if (Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        setFocus(biomeRowIdx, { scroll: false });
        stepBiome(dx < 0 ? 1 : -1);
      }
    });
    stageBox.addEventListener('pointercancel', () => {
      swipeX = null;
      swipeY = null;
    });

    biomeList.forEach((b, i) => {
      const label = `${pad2(i + 1)} ${biomeName(b)}`;
      const db = btn('km-biome-dot', pad2(i + 1), label);
      db.title = label;
      db.style.setProperty('--km-dot-accent', safeHex(b?.accent, '#ff5517'));
      db.addEventListener('click', () => {
        setFocus(biomeRowIdx, { scroll: false });
        selectBiome(i, i === biomeIdx ? 0 : i > biomeIdx ? 1 : -1);
      });
      dotBtns.push(db);
      strip.append(db);
    });

    biomeRow.append(stageBox, strip, bestStrip);
    syncBiomeUI(0);
    scroll.append(biomeRow);

    scroll.append(buildLicenseRow('C1 手动挡 · 序列挡'));
    scroll.append(
      buildActionRow(
        '开始比赛',
        null,
        () => startGame({ kind: 'rally', license, demo: false, biome: biomeIdx }),
        'km-cta',
        '»'
      )
    );
    scroll.append(
      buildActionRow('观看自动驾驶演示', null, () =>
        startGame({ kind: 'rally', license, demo: true, biome: biomeIdx })
      )
    );
    scroll.append(buildActionRow('返回', null, goBack, 'km-row-back', '‹'));

    col.append(head, scroll, buildHint('↑↓ 选择 · ←→ 切换地图 · Q/E 快切 · Esc 返回'));
    stage.append(col);
  }

  function renderSettings(stage) {
    curSettings = readSettings();
    const col = el('div', 'km-col km-col-wide');
    const { head } = buildScreenHeader({
      code: 'CFG',
      locationKey: '系统配置',
      titleKey: '设置',
    });

    const scroll = el('div', 'km-scroll');

    // Language toggle row
    {
      const lang = getLang();
      const row = el('div', 'km-row km-row-inline');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', tr('语言'));
      row.append(el('span', 'km-row-label', tr('语言')));

      const seg = el('div', 'km-seg');
      const bZh = btn('km-seg-btn' + (lang === 'zh' ? ' km-active' : ''), tr('中文'), tr('中文'));
      bZh.setAttribute('aria-pressed', String(lang === 'zh'));
      const bEn = btn('km-seg-btn' + (lang === 'en' ? ' km-active' : ''), 'EN', tr('英文'));
      bEn.setAttribute('aria-pressed', String(lang === 'en'));

      const rowIdx = addRow({
        el: row,
        focusEl: lang === 'zh' ? bZh : bEn,
        step: (dir) => switchLang(dir < 0 ? 'zh' : 'en'),
        activate: () => switchLang(getLang() === 'zh' ? 'en' : 'zh'),
      });

      bZh.addEventListener('click', () => {
        setFocus(rowIdx, { scroll: false });
        switchLang('zh');
      });
      bEn.addEventListener('click', () => {
        setFocus(rowIdx, { scroll: false });
        switchLang('en');
      });

      seg.append(bZh, bEn);
      row.append(seg);
      scroll.append(row);
    }

    // Section: Suspension
    scroll.append(el('div', 'km-sec', tr('悬挂')));

    const presetBtns = [];
    let springInput = null;
    let springValEl = null;
    let dampInput = null;
    let dampValEl = null;

    const formatSpring = (v) => `${v.toFixed(1)} Hz · ${tr(springTag(v))}`;
    const formatDamping = (v) => `${v.toFixed(2)} · ${tr(dampingTag(v))}`;

    const syncSuspensionUI = () => {
      const s = curSettings.spring;
      const d = curSettings.damping;
      if (springInput) {
        springInput.value = s.toFixed(1);
        springInput.setAttribute('aria-valuenow', s.toFixed(1));
        springInput.setAttribute('aria-valuetext', formatSpring(s));
        setRangeProgress(springInput, s, 1.0, 3.5);
      }
      if (springValEl) springValEl.textContent = formatSpring(s);

      if (dampInput) {
        dampInput.value = d.toFixed(2);
        dampInput.setAttribute('aria-valuenow', d.toFixed(2));
        dampInput.setAttribute('aria-valuetext', formatDamping(d));
        setRangeProgress(dampInput, d, 0.2, 1.0);
      }
      if (dampValEl) dampValEl.textContent = formatDamping(d);

      const match = matchingPresetIndex(s, d);
      presetBtns.forEach((b, i) => {
        const active = i === match;
        b.classList.toggle('km-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    };

    // Spring slider
    {
      const row = el('div', 'km-row');
      const top = el('div', 'km-row-top');
      top.append(el('span', 'km-row-label', tr('弹簧刚度')));
      springValEl = el('span', 'km-row-val', formatSpring(curSettings.spring));
      top.append(springValEl);

      springInput = document.createElement('input');
      springInput.type = 'range';
      springInput.min = '1.0';
      springInput.max = '3.5';
      springInput.step = '0.1';
      springInput.value = curSettings.spring.toFixed(1);
      springInput.setAttribute('aria-label', tr('弹簧刚度'));
      springInput.setAttribute('aria-valuemin', '1.0');
      springInput.setAttribute('aria-valuemax', '3.5');
      springInput.setAttribute('aria-valuenow', curSettings.spring.toFixed(1));
      springInput.setAttribute('aria-valuetext', formatSpring(curSettings.spring));
      setRangeProgress(springInput, curSettings.spring, 1.0, 3.5);

      const setSpring = (v) => {
        const next = clamp(roundTo(v, 1), 1.0, 3.5);
        if (Math.abs(next - curSettings.spring) < 1e-6) return;
        applySettings({ spring: next });
        syncSuspensionUI();
      };

      const rowIdx = addRow({
        el: row,
        focusEl: springInput,
        step: (dir) => setSpring(curSettings.spring + dir * 0.1),
      });

      springInput.addEventListener('input', () => {
        setFocus(rowIdx, { scroll: false });
        setSpring(parseFloat(springInput.value));
      });

      row.append(top, springInput);
      scroll.append(row);
    }

    // Damping slider
    {
      const row = el('div', 'km-row');
      const top = el('div', 'km-row-top');
      top.append(el('span', 'km-row-label', tr('阻尼')));
      dampValEl = el('span', 'km-row-val', formatDamping(curSettings.damping));
      top.append(dampValEl);

      dampInput = document.createElement('input');
      dampInput.type = 'range';
      dampInput.min = '0.20';
      dampInput.max = '1.00';
      dampInput.step = '0.05';
      dampInput.value = curSettings.damping.toFixed(2);
      dampInput.setAttribute('aria-label', tr('阻尼'));
      dampInput.setAttribute('aria-valuemin', '0.20');
      dampInput.setAttribute('aria-valuemax', '1.00');
      dampInput.setAttribute('aria-valuenow', curSettings.damping.toFixed(2));
      dampInput.setAttribute('aria-valuetext', formatDamping(curSettings.damping));
      setRangeProgress(dampInput, curSettings.damping, 0.2, 1.0);

      const setDamping = (v) => {
        const next = clamp(roundTo(v, 2), 0.2, 1.0);
        if (Math.abs(next - curSettings.damping) < 1e-6) return;
        applySettings({ damping: next });
        syncSuspensionUI();
      };

      const rowIdx = addRow({
        el: row,
        focusEl: dampInput,
        step: (dir) => setDamping(curSettings.damping + dir * 0.05),
      });

      dampInput.addEventListener('input', () => {
        setFocus(rowIdx, { scroll: false });
        setDamping(parseFloat(dampInput.value));
      });

      row.append(top, dampInput);
      scroll.append(row);
    }

    // Preset buttons
    {
      const row = el('div', 'km-row');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', tr('预设'));

      const grid = el('div', 'km-grid-4');

      const applyPreset = (idx) => {
        const p = PRESETS[clamp(idx, 0, PRESETS.length - 1)];
        applySettings({ spring: p.spring, damping: p.damping });
        syncSuspensionUI();
      };

      const rowIdx = addRow({
        el: row,
        step: (dir) => {
          const cur = matchingPresetIndex(curSettings.spring, curSettings.damping);
          if (cur >= 0) {
            applyPreset(cur + dir);
          } else if (dir < 0) {
            let pick = 0;
            for (let i = PRESETS.length - 1; i >= 0; i--) {
              if (PRESETS[i].spring < curSettings.spring) {
                pick = i;
                break;
              }
            }
            applyPreset(pick);
          } else {
            let pick = PRESETS.length - 1;
            for (let i = 0; i < PRESETS.length; i++) {
              if (PRESETS[i].spring > curSettings.spring) {
                pick = i;
                break;
              }
            }
            applyPreset(pick);
          }
        },
        activate: () => {
          const cur = matchingPresetIndex(curSettings.spring, curSettings.damping);
          applyPreset(cur >= 0 ? (cur + 1) % PRESETS.length : 2);
        },
      });

      PRESETS.forEach((p, i) => {
        const name = tr(p.name);
        const pb = btn('km-seg-btn', name, name);
        pb.addEventListener('click', () => {
          setFocus(rowIdx, { scroll: false });
          applyPreset(i);
        });
        presetBtns.push(pb);
        grid.append(pb);
      });

      row.append(grid);
      scroll.append(row);
      syncSuspensionUI();
    }

    scroll.append(
      el('p', 'km-note', tr('刚度越高车身侧倾和点头越小；阻尼越高回弹越快停止。'))
    );

    // Section: Audio
    scroll.append(el('div', 'km-sec', tr('声音')));
    for (const [key, label] of [['music', '音乐音量'], ['volume', '车辆音量'], ['voice', '领航员音量']]) {
      if (key === 'voice' && getLang() === 'en') continue; // recorded in Chinese only so far
      const row = el('div', 'km-row');
      const top = el('div', 'km-row-top');
      top.append(el('span', 'km-row-label', tr(label)));
      const volValEl = el('span', 'km-row-val', `${curSettings[key]}%`);
      top.append(volValEl);

      const volInput = document.createElement('input');
      volInput.type = 'range';
      volInput.min = '0';
      volInput.max = '100';
      volInput.step = '1';
      volInput.value = String(curSettings[key]);
      volInput.setAttribute('aria-label', tr(label));
      volInput.setAttribute('aria-valuemin', '0');
      volInput.setAttribute('aria-valuemax', '100');
      volInput.setAttribute('aria-valuenow', String(curSettings[key]));
      volInput.setAttribute('aria-valuetext', `${curSettings[key]}%`);
      setRangeProgress(volInput, curSettings[key], 0, 100);

      const setVol = (v) => {
        const next = clamp(Math.round(v), 0, 100);
        if (next === curSettings[key]) return;
        applySettings({ [key]: next });
        volInput.value = String(next);
        volInput.setAttribute('aria-valuenow', String(next));
        volInput.setAttribute('aria-valuetext', `${next}%`);
        setRangeProgress(volInput, next, 0, 100);
        volValEl.textContent = `${next}%`;
      };

      const rowIdx = addRow({
        el: row,
        focusEl: volInput,
        step: (dir) => setVol(curSettings[key] + dir * 5),
      });

      volInput.addEventListener('input', () => {
        setFocus(rowIdx, { scroll: false });
        setVol(parseInt(volInput.value, 10));
      });

      row.append(top, volInput);
      scroll.append(row);
    }

    // Section: Prominent scoring alerts (Kemu2 / Kemu3)
    scroll.append(el('div', 'km-sec', tr('考试提示')));
    {
      const row = el('div', 'km-row');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', tr('扣分醒目提示'));

      const top = el('div', 'km-row-top');
      top.append(el('span', 'km-row-label', tr('扣分醒目提示')));

      const seg = el('div', 'km-seg');
      const compactText = tr('右下精简');
      const centerText = tr('居中醒目');
      const bCompact = btn(
        'km-seg-btn' + (!curSettings.alerts ? ' km-active' : ''),
        compactText,
        compactText
      );
      bCompact.setAttribute('aria-pressed', String(!curSettings.alerts));
      const bCenter = btn(
        'km-seg-btn' + (curSettings.alerts ? ' km-active' : ''),
        centerText,
        centerText
      );
      bCenter.setAttribute('aria-pressed', String(curSettings.alerts));

      const alertsEntry = {
        el: row,
        focusEl: curSettings.alerts ? bCenter : bCompact,
        step: (dir) => setAlerts(dir > 0),
        activate: () => setAlerts(!curSettings.alerts),
      };

      const setAlerts = (val) => {
        const next = Boolean(val);
        if (next === curSettings.alerts) return;
        applySettings({ alerts: next });
        alertsEntry.focusEl = next ? bCenter : bCompact;
        bCompact.classList.toggle('km-active', !next);
        bCompact.setAttribute('aria-pressed', String(!next));
        bCenter.classList.toggle('km-active', next);
        bCenter.setAttribute('aria-pressed', String(next));
      };

      const rowIdx = addRow(alertsEntry);

      bCompact.addEventListener('click', () => {
        setFocus(rowIdx, { scroll: false });
        setAlerts(false);
      });
      bCenter.addEventListener('click', () => {
        setFocus(rowIdx, { scroll: false });
        setAlerts(true);
      });

      seg.append(bCompact, bCenter);
      row.append(
        top,
        seg,
        el('span', 'km-row-sub', tr('科目二 / 科目三扣分居中放大提示，关闭则在右下角精简显示。'))
      );
      scroll.append(row);
    }

    // Section: Kemu2 Track (season + night preserved for Kemu2)
    scroll.append(el('div', 'km-sec', tr('科目二场地')));

    // Season buttons
    {
      const row = el('div', 'km-row');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', tr('季节'));

      const top = el('div', 'km-row-top');
      top.append(el('span', 'km-row-label', tr('季节')));

      const grid = el('div', 'km-grid-4');
      const seasonBtns = [];

      const setSeason = (idx) => {
        const next = clamp(idx, 0, 3);
        if (next === curSettings.season) return;
        applySettings({ season: next });
        seasonBtns.forEach((b, i) => {
          const active = i === next;
          b.classList.toggle('km-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
      };

      const rowIdx = addRow({
        el: row,
        step: (dir) => setSeason(curSettings.season + dir),
        activate: () => setSeason((curSettings.season + 1) % 4),
      });

      SEASONS.forEach((s, i) => {
        const text = tr(s);
        const active = i === curSettings.season;
        const sb = btn('km-seg-btn' + (active ? ' km-active' : ''), text, text);
        sb.setAttribute('aria-pressed', String(active));
        sb.addEventListener('click', () => {
          setFocus(rowIdx, { scroll: false });
          setSeason(i);
        });
        seasonBtns.push(sb);
        grid.append(sb);
      });

      row.append(top, grid);
      scroll.append(row);
    }

    // Night toggle
    {
      const row = el('div', 'km-row km-row-inline');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', tr('夜间'));
      row.append(el('span', 'km-row-label', tr('夜间')));

      const seg = el('div', 'km-seg');
      const offText = tr('关');
      const onText = tr('开');
      const bOff = btn('km-seg-btn' + (!curSettings.night ? ' km-active' : ''), offText, offText);
      bOff.setAttribute('aria-pressed', String(!curSettings.night));
      const bOn = btn('km-seg-btn' + (curSettings.night ? ' km-active' : ''), onText, onText);
      bOn.setAttribute('aria-pressed', String(curSettings.night));

      const nightEntry = {
        el: row,
        focusEl: curSettings.night ? bOn : bOff,
        step: (dir) => setNight(dir > 0),
        activate: () => setNight(!curSettings.night),
      };

      const setNight = (val) => {
        const next = Boolean(val);
        if (next === curSettings.night) return;
        applySettings({ night: next });
        nightEntry.focusEl = next ? bOn : bOff;
        bOff.classList.toggle('km-active', !next);
        bOff.setAttribute('aria-pressed', String(!next));
        bOn.classList.toggle('km-active', next);
        bOn.setAttribute('aria-pressed', String(next));
      };

      const rowIdx = addRow(nightEntry);

      bOff.addEventListener('click', () => {
        setFocus(rowIdx, { scroll: false });
        setNight(false);
      });
      bOn.addEventListener('click', () => {
        setFocus(rowIdx, { scroll: false });
        setNight(true);
      });

      seg.append(bOff, bOn);
      row.append(seg);
      scroll.append(row);
    }

    // Section: Controls
    scroll.append(el('div', 'km-sec', tr('控制')));
    if (touch) {
      const row = el('div', 'km-row');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', tr('倾斜手机转向'));
      const top = el('div', 'km-row-top');
      top.append(el('span', 'km-row-label', tr('倾斜手机转向')));
      const seg = el('div', 'km-seg');
      const modes = [['off', '关'], ['rally', '仅拉力赛'], ['all', '全部']];
      const buttons = modes.map(([id, label]) => {
        const b = btn('km-seg-btn', tr(label), tr(label));
        b.addEventListener('click', () => {
          setFocus(rowIdx, { scroll: false });
          setTilt(id);
        });
        return b;
      });
      const entry = {
        el: row,
        step: (dir) => setTilt(modes[clamp(modes.findIndex(([id]) => id === curSettings.tilt) + dir, 0, 2)][0]),
      };
      const paint = () => buttons.forEach((b, i) => {
        const on = modes[i][0] === curSettings.tilt;
        b.classList.toggle('km-active', on);
        b.setAttribute('aria-pressed', String(on));
        if (on) entry.focusEl = b;
      });
      const setTilt = (id) => {
        applySettings({ tilt: id });
        paint();
      };
      paint();
      const rowIdx = addRow(entry);
      seg.append(...buttons);
      row.append(top, seg);

      const angleRow = el('div', 'km-row');
      const angleTop = el('div', 'km-row-top');
      const angleVal = el('span', 'km-row-val', `${curSettings.tiltFull}°`);
      angleTop.append(el('span', 'km-row-label', tr('打满方向的倾斜角度')), angleVal);
      const angle = document.createElement('input');
      Object.assign(angle, { type: 'range', min: '18', max: '50', step: '1', value: String(curSettings.tiltFull) });
      angle.setAttribute('aria-label', tr('打满方向的倾斜角度'));
      setRangeProgress(angle, curSettings.tiltFull, 18, 50);
      const setAngle = (v) => {
        const next = clamp(Math.round(v), 18, 50);
        applySettings({ tiltFull: next });
        angle.value = String(next);
        angleVal.textContent = `${next}°`;
        setRangeProgress(angle, next, 18, 50);
      };
      const angleIdx = addRow({ el: angleRow, focusEl: angle, step: (dir) => setAngle(curSettings.tiltFull + dir * 2) });
      angle.addEventListener('input', () => {
        setFocus(angleIdx, { scroll: false });
        setAngle(parseInt(angle.value, 10));
      });
      angleRow.append(angleTop, angle);
      scroll.append(row, angleRow, el('p', 'km-note', tr('把手机当方向盘左右倾斜。左下角刹车，右下角油门。角度越小，转向越灵敏。')));
    }
    if (!touch) scroll.append(
      buildActionRow('输入设备与标定…', null, () => o.openDialog?.('inputs'))
    );
    scroll.append(
      buildActionRow('座椅与后视镜…', null, () => o.openDialog?.('views'))
    );

    scroll.append(buildActionRow('返回', null, goBack, 'km-row-back', '‹'));

    col.append(head, scroll, buildHint('↑↓ 选择 · ←→ 调节 · Esc 返回'));
    stage.append(col);
  }

  function renderPause(stage) {
    stage.classList.add('km-pause-stage');

    const col = el('div', 'km-col');
    const { head } = buildScreenHeader({
      code: 'II',
      locationKey: '训练已暂停',
      titleKey: '已暂停',
    });

    const scroll = el('div', 'km-scroll km-tab-list');
    scroll.append(
      buildPrimaryTab('01', '继续', '回到驾驶画面', doResume),
      buildPrimaryTab('02', '重新开始', '重置当前项目或赛段', doRestart),
      buildPrimaryTab('03', '设置', '调整车辆、声音与显示', () => {
        settingsReturn = 'pause';
        navigate('settings', { focus: 0, animate: true });
      }),
      buildPrimaryTab('04', '返回主菜单', '退出当前训练', doToMenu)
    );

    col.append(head, scroll, buildHint('↑↓ 选择 · Enter 确认 · Esc 继续'));
    stage.append(col);
  }

  function render({ animate = false, preserveScroll = false } = {}) {
    renderSeq++;
    const prevScroll = preserveScroll ? root.querySelector('.km-scroll') : null;
    const prevScrollTop = prevScroll ? prevScroll.scrollTop : 0;

    root.classList.toggle('km-en', getLang() === 'en');
    root.setAttribute('aria-label', tr('游戏菜单'));

    rows = [];
    screenQuickStep = null;
    const stage = el('div', 'km-stage' + (animate ? ' km-enter' : ''));

    if (screen === 'title') renderTitle(stage);
    else if (screen === 'main') renderMain(stage);
    else if (screen === 'yard') renderYard(stage);
    else if (screen === 'road') renderRoad(stage);
    else if (screen === 'rally') renderRally(stage);
    else if (screen === 'settings') renderSettings(stage);
    else if (screen === 'pause') renderPause(stage);

    root.replaceChildren(stage);

    if (rows.length > 0) {
      focusIdx = clamp(focusIdx, 0, rows.length - 1);
      setFocus(focusIdx, { scroll: false });
    }

    if (preserveScroll && prevScrollTop > 0) {
      const nextScroll = root.querySelector('.km-scroll');
      if (nextScroll) nextScroll.scrollTop = prevScrollTop;
    }

    if (animate) {
      void stage.offsetWidth;
      requestAnimationFrame(() => {
        stage.classList.remove('km-enter');
      });
    }
  }

  function onKeyDown(e) {
    if (!open || hasModalDialog()) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'F5' || e.key === 'F12') return;

    e.preventDefault();
    e.stopImmediatePropagation();

    const k = e.key.toLowerCase();
    const isSpace = k === ' ' || e.code === 'Space';

    if ((screen === 'main' || screen === 'title') && k === 'l' && !e.repeat) {
      switchLang(getLang() === 'zh' ? 'en' : 'zh');
      return;
    }

    if (screen === 'title') {
      if (!e.repeat && (k === 'enter' || isSpace)) {
        navigate('main', { focus: 0, animate: true });
      }
      return;
    }

    if (screenQuickStep && (k === 'q' || k === '[')) {
      screenQuickStep(-1);
      return;
    }
    if (screenQuickStep && (k === 'e' || k === ']')) {
      screenQuickStep(1);
      return;
    }

    if (k === 'arrowup' || k === 'w' || (k === 'tab' && e.shiftKey)) {
      setFocus(focusIdx - 1, { scroll: true, domFocus: true });
      return;
    }
    if (k === 'arrowdown' || k === 's' || (k === 'tab' && !e.shiftKey)) {
      setFocus(focusIdx + 1, { scroll: true, domFocus: true });
      return;
    }
    if (k === 'home' && !e.repeat) {
      setFocus(0, { scroll: true, domFocus: true });
      return;
    }
    if (k === 'end' && !e.repeat) {
      setFocus(rows.length - 1, { scroll: true, domFocus: true });
      return;
    }
    if (k === 'arrowleft' || k === 'a') {
      rows[focusIdx]?.step?.(-1);
      return;
    }
    if (k === 'arrowright' || k === 'd') {
      rows[focusIdx]?.step?.(1);
      return;
    }
    if ((k === 'enter' || isSpace) && !e.repeat) {
      rows[focusIdx]?.activate?.();
      return;
    }
    if ((k === 'escape' || k === 'backspace') && !e.repeat) {
      goBack();
    }
  }

  function onLangChange() {
    if (open) render({ animate: false, preserveScroll: true });
  }

  function readGamepadState() {
    let pads;
    try {
      pads = navigator.getGamepads ? navigator.getGamepads() : [];
    } catch {
      return { dir: '', a: false, b: false, lb: false, rb: false, start: false };
    }

    let up = false;
    let down = false;
    let left = false;
    let right = false;
    let a = false;
    let b = false;
    let lb = false;
    let rb = false;
    let start = false;

    for (const pad of pads) {
      if (!pad || !pad.connected || (document.body.classList.contains('roadtest') && (pad.mapping !== 'standard' || /thrustmaster|wheel|advanced (mode )?racer|t598|fanatec|simagic|moza/i.test(pad.id)))) continue;
      const btns = pad.buttons || [];
      const pressed = (i) => Boolean(btns[i] && (btns[i].pressed || btns[i].value > 0.5));

      if (pressed(0)) a = true;
      if (pressed(1)) b = true;
      if (pressed(4)) lb = true;
      if (pressed(5)) rb = true;
      if (pressed(9)) start = true;
      if (pressed(12)) up = true;
      if (pressed(13)) down = true;
      if (pressed(14)) left = true;
      if (pressed(15)) right = true;

      const axes = pad.axes || [];
      if (axes.length >= 2) {
        const key = `${pad.index}:${pad.id}`;
        let base = gpAxisRest.get(key);
        if (!base) {
          base = { x: axes[0], y: axes[1] };
          gpAxisRest.set(key, base);
        }
        // Only treat axes[0]/axes[1] as a stick on standard pads or axes centered near 0
        // (prevents steering wheel pedals resting at +/-1 from scrolling continuously).
        const isStd = pad.mapping === 'standard';
        if (isStd || Math.abs(base.x) < 0.35) {
          if (axes[0] < -0.5) left = true;
          if (axes[0] > 0.5) right = true;
        }
        if (isStd || Math.abs(base.y) < 0.35) {
          if (axes[1] < -0.5) up = true;
          if (axes[1] > 0.5) down = true;
        }
      }
    }

    let dir = '';
    if (up && !down) dir = 'up';
    else if (down && !up) dir = 'down';
    else if (left && !right) dir = 'left';
    else if (right && !left) dir = 'right';

    return { dir, a, b, lb, rb, start };
  }

  function pollGamepad(ts) {
    if (!open) {
      gpRaf = 0;
      return;
    }
    gpRaf = requestAnimationFrame(pollGamepad);

    const modal = hasModalDialog();
    const state = readGamepadState();

    if (modal) {
      gpWasModal = true;
      gpPrevA = state.a;
      gpPrevB = state.b;
      gpPrevLB = state.lb;
      gpPrevRB = state.rb;
      gpPrevStart = state.start;
      gpHeldDir = state.dir;
      return;
    }

    if (!gpInitialized || gpWasModal) {
      gpInitialized = true;
      gpWasModal = false;
      gpPrevA = state.a;
      gpPrevB = state.b;
      gpPrevLB = state.lb;
      gpPrevRB = state.rb;
      gpPrevStart = state.start;
      gpHeldDir = state.dir;
      gpNextDirTime = ts + 260;
      return;
    }

    const syncBtns = () => {
      gpPrevA = state.a;
      gpPrevB = state.b;
      gpPrevLB = state.lb;
      gpPrevRB = state.rb;
      gpPrevStart = state.start;
    };

    // Button 0 (A / Cross) activates
    if (state.a && !gpPrevA && ts - gpLastBtnTime >= 180) {
      gpLastBtnTime = ts;
      syncBtns();
      if (screen === 'title') {
        navigate('main', { focus: 0, animate: true });
      } else {
        rows[focusIdx]?.activate?.();
      }
      return;
    }

    // Button 1 (B / Circle) backs out
    if (state.b && !gpPrevB && ts - gpLastBtnTime >= 180) {
      gpLastBtnTime = ts;
      syncBtns();
      goBack();
      return;
    }

    // Start / Options enters main from title or resumes from pause
    if (state.start && !gpPrevStart && ts - gpLastBtnTime >= 200) {
      gpLastBtnTime = ts;
      syncBtns();
      if (screen === 'title') navigate('main', { focus: 0, animate: true });
      else if (screen === 'pause') doResume();
      return;
    }

    // LB / RB quick-cycle rally biomes from any row
    if (screenQuickStep && state.lb && !gpPrevLB && ts - gpLastBtnTime >= 140) {
      gpLastBtnTime = ts;
      syncBtns();
      screenQuickStep(-1);
      return;
    }
    if (screenQuickStep && state.rb && !gpPrevRB && ts - gpLastBtnTime >= 140) {
      gpLastBtnTime = ts;
      syncBtns();
      screenQuickStep(1);
      return;
    }

    syncBtns();

    if (!state.dir) {
      gpHeldDir = '';
      gpNextDirTime = 0;
      return;
    }

    const freshDir = state.dir !== gpHeldDir;
    if (freshDir || ts >= gpNextDirTime) {
      gpHeldDir = state.dir;
      gpNextDirTime = ts + (freshDir ? 290 : 135);
      if (screen !== 'title') {
        if (state.dir === 'up') setFocus(focusIdx - 1, { scroll: true, domFocus: true });
        else if (state.dir === 'down') setFocus(focusIdx + 1, { scroll: true, domFocus: true });
        else if (state.dir === 'left') rows[focusIdx]?.step?.(-1);
        else if (state.dir === 'right') rows[focusIdx]?.step?.(1);
      }
    }
  }

  function startGamepad() {
    if (gpRaf) return;
    gpInitialized = false;
    gpWasModal = false;
    gpHeldDir = '';
    gpNextDirTime = 0;
    gpAxisRest.clear();
    gpRaf = requestAnimationFrame(pollGamepad);
  }

  function stopGamepad() {
    if (gpRaf) {
      cancelAnimationFrame(gpRaf);
      gpRaf = 0;
    }
    gpInitialized = false;
    gpHeldDir = '';
  }

  function showTitle() {
    navigate('title', { focus: 0, animate: true });
  }

  function showMain() {
    mainFocusIdx = 0;
    navigate('main', { focus: 0, animate: true });
  }

  function showPause() {
    pauseFocusIdx = 0;
    navigate('pause', { focus: 0, animate: true });
  }

  function hide() {
    if (!open) return;
    navSeq++;
    open = false;
    stopGamepad();
    root.style.display = 'none';
  }

  function isOpen() {
    return open;
  }

  window.addEventListener('keydown', onKeyDown, { capture: true });
  window.addEventListener('langchange', onLangChange);

  root._kmDestroy = () => {
    stopGamepad();
    window.removeEventListener('keydown', onKeyDown, { capture: true });
    window.removeEventListener('langchange', onLangChange);
  };

  return { showTitle, showMain, showPause, hide, isOpen };
}
