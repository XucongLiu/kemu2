export const MENU_EN = {
  // Brand & title screen
  'iKun驾校': 'iKun Driving School',
  'iKun驾校 · Kemu2': 'iKun Driving School · Kemu2',
  '科目二模拟训练 · 四季拉力赛段': 'Driving Test Part 2 · Four-Season Rally',
  '按 Enter 或点击开始': 'Press Enter or click to start',

  // Main menu
  '科目二': 'Driving Test Part 2',
  '拉力赛': 'Rally',
  '新手教程': 'Beginner tutorial',
  '设置': 'Settings',
  '倒车入库 · 侧方停车 · 曲线行驶 · 直角转弯 · 坡道起步': 'Reverse · Parallel · S-curve · Right-angle · Hill start',
  '8.2 公里 · 四季 · 四种路面': '8.2 km · Four seasons · Four surfaces',
  '第一次开车？从这里开始': 'New to driving? Start here',
  '悬挂 · 声音 · 场地 · 输入设备 · 语言': 'Suspension · Audio · Track · Controls · Language',

  // Drills & yard screen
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

  // Rally screen
  'C1 手动挡 · 序列挡': 'C1 manual · sequential',
  '开始比赛': 'Start stage',
  '观看自动驾驶演示': 'Watch autopilot demo',
  '最佳成绩 {t}': 'Best time {t}',
  '还没有成绩': 'No best time yet',

  // Settings screen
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
  '音量': 'Volume',
  '场地': 'Track',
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
  '已暂停': 'Paused',
  '继续': 'Resume',
  '重新开始': 'Restart',
  '返回主菜单': 'Main menu',
  '返回': 'Back',
  '↑↓ 选择 · Enter 确认 · Esc 返回': '↑↓ Select · Enter Confirm · Esc Back',
  '↑↓ 选择 · ←→ 调节 · Esc 返回': '↑↓ Select · ←→ Adjust · Esc Back',
  '↑↓ 选择 · Enter 确认 · Esc 继续': '↑↓ Select · Enter Confirm · Esc Resume',
  '游戏菜单': 'Game menu',
  '主菜单': 'Main menu',
  '切换语言': 'Switch language',
  '中文': '中文',
  '英文': 'English',
};

const BADGE_PATH = 'M0 26L14 3l6 10-4 6-2-4-7 11zm12 0L27 1l13 25H24l-3-6h9l-3-6-8 12z';

const PRESETS = [
  { name: '舒适', spring: 1.4, damping: 0.35 },
  { name: '标准', spring: 1.8, damping: 0.50 },
  { name: '运动', spring: 2.3, damping: 0.65 },
  { name: '赛道', spring: 3.0, damping: 0.80 },
];

const SEASONS = ['春', '夏', '秋', '冬'];
const DEFAULT_DRILLS_C2 = ['倒车入库', '侧方停车', '曲线行驶', '直角转弯'];
const DEFAULT_DRILLS_C1 = ['倒车入库', '侧方停车', '曲线行驶', '直角转弯', '坡道定点停车和起步'];

const CSS = `
#kmenu{
  position:fixed;inset:0;z-index:20;display:none;
  font-family:"Microsoft YaHei UI","Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif;
  color:#fff4de;
  background:linear-gradient(90deg,rgba(14,19,28,.72),transparent 60%);
  user-select:none;-webkit-user-select:none;
  overflow:hidden;
}
#kmenu *{box-sizing:border-box}
#kmenu button{
  font-family:inherit;font-size:inherit;line-height:normal;color:inherit;margin:0;
  background:rgba(255,255,255,.06);
  border:1px solid transparent;border-radius:8px;
  cursor:pointer;padding:0;text-align:left;
  transition:opacity 180ms ease,transform 180ms ease;
}
#kmenu button:hover{background:rgba(255,255,255,.14);border-color:#ffffff26}
#kmenu button:focus{outline:none}
#kmenu input[type="range"]{
  accent-color:#ffb75c;width:100%;margin:4px 0 0;cursor:pointer;height:22px;
}

#kmenu .km-stage{
  position:relative;width:100%;height:100%;
  display:flex;flex-direction:column;justify-content:center;align-items:flex-start;
  padding:4vh 6vw;
  opacity:1;transform:translate3d(0,0,0);
  transition:opacity 200ms ease,transform 200ms ease;
}
#kmenu .km-stage.km-enter{opacity:0;transform:translate3d(-14px,0,0)}
#kmenu .km-stage.km-pause-stage{
  align-items:center;justify-content:center;
  background:rgba(14,19,28,.38);padding:20px;
}
#kmenu .km-stage.km-pause-stage.km-enter{transform:translate3d(0,12px,0)}
#kmenu .km-stage.km-title-stage{cursor:pointer}

/* Title banner */
#kmenu .km-title-wrap{
  display:flex;flex-direction:column;align-items:flex-start;
  max-width:min(680px,88vw);
}
#kmenu .km-title-banner{
  position:relative;overflow:hidden;
  background:#8f1d21;
  border:1px solid rgba(255,255,255,.18);
  border-radius:10px;
  padding:28px 34px 26px;
  box-shadow:0 6px 21px #10182329;
  max-width:100%;
}
#kmenu .km-title-banner::before,
#kmenu .km-title-banner::after{
  content:'';position:absolute;left:0;right:0;height:5px;
  background:rgba(255,255,255,.28);pointer-events:none;
}
#kmenu .km-title-banner::before{top:9px}
#kmenu .km-title-banner::after{bottom:9px}
#kmenu .km-title-row{
  display:flex;align-items:center;gap:14px;flex-wrap:nowrap;
}
#kmenu .km-title-badge{
  width:clamp(46px,4vw,74px);height:auto;flex:0 0 auto;fill:#ffb75c;display:block;
}
#kmenu .km-title-name{
  display:block;margin:0;font-weight:900;font-size:clamp(42px,5vw,76px);
  line-height:1.06;letter-spacing:3px;color:#fff4de;white-space:nowrap;
}
#kmenu.km-en .km-title-row{flex-wrap:wrap}
#kmenu.km-en .km-title-name{
  font-size:clamp(24px,3vw,46px);letter-spacing:.4px;white-space:normal;
}
#kmenu .km-title-code{
  font-weight:800;font-size:clamp(18px,1.8vw,28px);
  letter-spacing:2px;color:#ffb75c;align-self:flex-end;
  padding-bottom:6px;white-space:nowrap;
}
#kmenu .km-title-sub{
  margin:10px 0 0;font-size:clamp(13px,1.15vw,17px);font-weight:600;
  letter-spacing:1.5px;color:#fff4de;opacity:.88;
}
#kmenu .km-start-prompt{
  margin-top:20px;padding:10px 18px;
  background:rgba(22,28,37,.84);border:1px solid #ffffff26;border-radius:10px;
  color:#fff4de;font-size:15px;font-weight:700;letter-spacing:1.2px;
  box-shadow:0 6px 21px #10182329;
  animation:km-pulse 1.8s ease-in-out infinite;
}
#kmenu .km-start-prompt:hover{background:rgba(38,48,64,.95);border-color:#ffb75c}
@keyframes km-pulse{0%,100%{opacity:1}50%{opacity:.42}}

/* Top-right language pill */
#kmenu .km-lang-pill{
  position:absolute;top:22px;right:26px;z-index:4;
  display:inline-flex;align-items:center;gap:4px;
  padding:4px 5px;
  background:rgba(22,28,37,.93);border:1px solid #ffffff26;border-radius:13px;
  box-shadow:0 6px 21px #10182329;
}
#kmenu .km-lang-pill .km-lang-btn{
  padding:6px 11px;border-radius:8px;font-size:13px;font-weight:700;
  background:transparent;color:#c1c7d0;text-align:center;min-width:44px;
}
#kmenu .km-lang-pill .km-lang-btn:hover{background:rgba(255,255,255,.12);color:#fff4de;border-color:transparent}
#kmenu .km-lang-pill .km-lang-btn.km-active,
#kmenu .km-lang-pill .km-lang-btn.km-active:hover{
  background:#ffb75c;color:#322116;border-color:transparent;
}
#kmenu .km-lang-sep{color:#ffffff38;font-size:12px;pointer-events:none;padding:0 1px}

/* Left column container (Main, Yard, Rally, Settings) */
#kmenu .km-col{
  width:min(440px,88vw);max-height:calc(100dvh - 6vh);
  display:flex;flex-direction:column;
}

/* Compact mini banner header on main menu */
#kmenu .km-mini-banner{
  position:relative;overflow:hidden;flex:0 0 auto;
  display:flex;align-items:center;gap:10px;
  background:#8f1d21;border:1px solid rgba(255,255,255,.18);
  border-radius:10px;padding:11px 16px;margin-bottom:12px;
  box-shadow:0 6px 21px #10182329;
}
#kmenu .km-mini-banner::before,
#kmenu .km-mini-banner::after{
  content:'';position:absolute;left:0;right:0;height:2px;
  background:rgba(255,255,255,.24);pointer-events:none;
}
#kmenu .km-mini-banner::before{top:4px}
#kmenu .km-mini-banner::after{bottom:4px}
#kmenu .km-mini-badge{width:26px;height:auto;fill:#ffb75c;flex:0 0 auto;display:block}
#kmenu .km-mini-text{
  font-size:15px;font-weight:800;letter-spacing:1.2px;color:#fff4de;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}

/* Main menu cards */
#kmenu .km-card-list{
  display:flex;flex-direction:column;gap:10px;
  overflow-y:auto;padding-right:2px;
}
#kmenu .km-card{
  display:flex;flex-direction:column;gap:4px;width:100%;
  background:rgba(22,28,37,.93);
  border:1px solid #ffffff26;border-radius:13px;
  padding:15px 18px 15px 19px;
  box-shadow:0 6px 21px #10182329;
}
#kmenu .km-card:hover{background:rgba(34,43,57,.95);border-color:#ffffff38}
#kmenu .km-card.km-focus,
#kmenu .km-card.km-focus:hover{
  background:rgba(40,50,66,.96);
  border-color:#ffffff38;border-left:4px solid #ffb75c;
  padding-left:16px;
}
#kmenu .km-card-title{
  font-size:19px;font-weight:800;color:#fff4de;line-height:1.25;
}
#kmenu .km-card-sub{
  font-size:12.5px;font-weight:400;color:#c1c7d0;line-height:1.4;
}

/* Standard panel (Yard, Rally, Settings, Pause) */
#kmenu .km-panel{
  width:100%;
  background:rgba(22,28,37,.93);
  border:1px solid #ffffff26;border-radius:13px;
  box-shadow:0 6px 21px #10182329;
  padding:16px;
  display:flex;flex-direction:column;gap:8px;
  max-height:calc(90dvh / var(--km-z, 1));
  overflow-y:auto;
  scrollbar-width:thin;scrollbar-color:#ffffff33 transparent;
}
#kmenu .km-pause-card{width:min(380px,88vw);padding:20px 18px}
#kmenu .km-panel-head{
  display:flex;align-items:baseline;justify-content:space-between;gap:6px 10px;
  flex-wrap:wrap;
  padding:2px 4px 10px;margin-bottom:2px;
  border-bottom:1px solid #ffffff26;
}
#kmenu .km-panel-title{
  margin:0;font-size:21px;font-weight:800;color:#fff4de;letter-spacing:.8px;
}
#kmenu .km-panel-kicker{
  font-size:12px;color:#ffb75c;font-weight:700;letter-spacing:.6px;
}

/* Rows inside panels */
#kmenu .km-row{
  display:flex;flex-direction:column;gap:6px;width:100%;
  padding:10px 12px 10px 12px;
  background:rgba(255,255,255,.04);
  border:1px solid transparent;border-left:4px solid transparent;
  border-radius:9px;
}
#kmenu button.km-row{
  flex-direction:row;align-items:center;justify-content:space-between;gap:10px;
  padding:12px 14px 12px 12px;
}
#kmenu button.km-row:hover{background:rgba(255,255,255,.10);border-color:#ffffff20;border-left-color:transparent}
#kmenu .km-row.km-focus,
#kmenu button.km-row.km-focus,
#kmenu button.km-row.km-focus:hover{
  background:rgba(255,255,255,.13);
  border-color:#ffffff24;border-left:4px solid #ffb75c;
}
#kmenu .km-row-main{display:flex;flex-direction:column;gap:2px;min-width:0}
#kmenu .km-row-label{font-size:15px;font-weight:700;color:#fff4de;line-height:1.3}
#kmenu .km-row-sub{font-size:12px;font-weight:400;color:#c1c7d0;line-height:1.35}
#kmenu .km-row-top{
  display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;
}
#kmenu .km-row-val{
  font-size:13px;font-weight:700;color:#ffb75c;
  font-variant-numeric:tabular-nums;white-space:nowrap;
}
#kmenu .km-row-chevron{
  flex:0 0 auto;color:#c1c7d0;font-size:15px;font-weight:700;line-height:1;
}
#kmenu .km-row.km-focus .km-row-chevron{color:#ffb75c}
#kmenu .km-row-back{
  margin-top:4px;border-top:1px solid #ffffff1a;
  background:rgba(255,255,255,.03);
}
#kmenu .km-row-back .km-row-label{color:#c1c7d0;font-size:14px}
#kmenu .km-row-back.km-focus .km-row-label{color:#fff4de}

/* Segmented buttons, drill grid, preset grid, season grid */
#kmenu .km-seg{display:flex;gap:6px;width:100%}
#kmenu .km-seg-btn{
  flex:1 1 0;min-width:0;padding:8px 10px;text-align:center;
  font-size:13px;font-weight:700;line-height:1.25;white-space:normal;color:#fff4de;
  background:rgba(255,255,255,.07);border:1px solid #ffffff1c;border-radius:8px;
}
#kmenu .km-seg-btn:hover{background:rgba(255,255,255,.15);border-color:#ffffff33}
#kmenu .km-seg-btn.km-active,
#kmenu .km-seg-btn.km-active:hover{
  background:#ffb75c;color:#322116;border-color:#ffb75c;
}

#kmenu .km-grid-4{
  display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;width:100%;
}
#kmenu .km-grid-4 .km-seg-btn{padding:8px 4px;font-size:13px}

#kmenu .km-drills{
  display:flex;flex-wrap:wrap;gap:6px;width:100%;
}
#kmenu .km-drill-btn{
  flex:1 1 calc(50% - 6px);min-width:120px;
  padding:9px 10px;text-align:center;
  font-size:13px;font-weight:700;line-height:1.25;white-space:normal;color:#fff4de;
  background:rgba(255,255,255,.07);border:1px solid #ffffff1f;border-radius:8px;
}
#kmenu .km-drill-btn:hover{background:rgba(255,255,255,.16);border-color:#ffffff36}
#kmenu .km-drill-btn.km-active,
#kmenu .km-drill-btn.km-active:hover{
  background:#ffb75c;color:#322116;border-color:#ffb75c;
}

/* Inline horizontal layout for compact toggles (Language, Night) */
#kmenu .km-row-inline{
  flex-direction:row;align-items:center;justify-content:space-between;gap:10px;
}
#kmenu .km-row-inline .km-seg{width:auto;flex:0 0 auto;min-width:136px}

/* Rally best time box */
#kmenu .km-best-box{
  padding:10px 12px;border-radius:9px;
  background:rgba(255,183,92,.09);border:1px solid rgba(255,183,92,.26);
  color:#ffb75c;font-size:14px;font-weight:700;
  font-variant-numeric:tabular-nums;
}
#kmenu .km-best-box.km-best-empty{
  background:rgba(255,255,255,.04);border-color:#ffffff1c;
  color:#c1c7d0;font-weight:500;
}

/* Settings sections & note */
#kmenu .km-sec-title{
  margin:6px 4px 0;font-size:12px;font-weight:800;
  letter-spacing:1.2px;color:#ffb75c;text-transform:uppercase;
}
#kmenu .km-note{
  margin:0 4px 2px;font-size:12px;line-height:1.45;color:#c1c7d0;
}

/* Bottom hint line */
#kmenu .km-hint{
  margin-top:10px;padding:6px 10px;flex:0 0 auto;
  font-size:12px;color:#c1c7d0;letter-spacing:.4px;
  background:rgba(14,19,28,.56);border-radius:8px;
  align-self:flex-start;
}
#kmenu .km-pause-stage .km-hint{align-self:center}

/* Portrait phone layout (< 700px) */
@media (max-width:699px){
  #kmenu .km-stage{
    padding:58px 14px 16px;
    justify-content:flex-end;align-items:stretch;
  }
  #kmenu .km-stage.km-title-stage{
    justify-content:flex-start;padding:7vh 14px 20px;
  }
  #kmenu .km-stage.km-pause-stage{
    justify-content:center;align-items:center;padding:20px 14px;
  }
  #kmenu .km-stage.km-enter{transform:translate3d(0,12px,0)}
  #kmenu .km-title-wrap{width:100%;max-width:100%}
  #kmenu .km-title-banner{width:100%;padding:22px 16px 20px}
  #kmenu .km-title-row{gap:8px;flex-wrap:wrap}
  #kmenu .km-title-badge{width:40px}
  #kmenu .km-title-name{font-size:36px;letter-spacing:1.5px}
  #kmenu.km-en .km-title-name{font-size:24px;letter-spacing:.2px}
  #kmenu .km-title-code{font-size:16px;padding-bottom:2px}
  #kmenu .km-title-sub{font-size:13px;letter-spacing:.6px;margin-top:8px}
  #kmenu .km-start-prompt{font-size:14px;padding:9px 14px;margin-top:14px}
  #kmenu .km-lang-pill{top:12px;right:14px}
  #kmenu .km-col{width:100%;max-height:calc(100dvh - 74px)}
  #kmenu .km-panel{max-height:calc(100dvh - 74px);padding:13px}
  #kmenu .km-pause-card{width:100%;max-width:380px}
  #kmenu .km-card{padding:12px 14px 12px 15px}
  #kmenu .km-card.km-focus,
  #kmenu .km-card.km-focus:hover{padding-left:12px}
  #kmenu .km-card-title{font-size:17px}
  #kmenu .km-card-sub{font-size:12px}
  #kmenu .km-seg-btn{font-size:12px;padding:8px 6px}
  #kmenu .km-drill-btn{font-size:12px;min-width:104px;padding:8px 6px}
  #kmenu .km-hint{width:100%;text-align:center;font-size:11.5px}
}

@media (prefers-reduced-motion:reduce){
  #kmenu .km-stage,#kmenu button{transition:none}
  #kmenu .km-start-prompt{animation:none}
}
`;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function roundTo(v, digits) {
  const m = 10 ** digits;
  return Math.round(v * m) / m;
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
  if (document.getElementById('km-style')) return;
  const style = document.createElement('style');
  style.id = 'km-style';
  style.textContent = CSS;
  document.head.appendChild(style);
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

function badgeSvg(cls) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 40 30');
  svg.setAttribute('aria-hidden', 'true');
  if (cls) svg.setAttribute('class', cls);
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', BADGE_PATH);
  svg.appendChild(path);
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
  // Grow the menu on large screens so it reads like a game menu, not a web form.
  // Panels divide their height limit by the same factor so they still fit.
  const fitScale = () => {
    const z = Math.min(1.35, Math.max(1, Math.min(innerWidth / 1500, innerHeight / 860)));
    root.style.zoom = z;
    root.style.setProperty('--km-z', z);
  };
  fitScale();
  window.addEventListener('resize', fitScale);

  let open = false;
  let screen = 'title';
  let settingsReturn = 'main';
  let license = 'C2';
  let singleExpanded = false;
  let drillIdx = 0;
  let focusIdx = 0;
  let mainFocusIdx = 0;
  let pauseFocusIdx = 0;
  let rows = [];
  let renderSeq = 0;
  let navSeq = 0;
  let curSettings = null;

  // Gamepad polling state
  let gpRaf = 0;
  let gpInitialized = false;
  let gpWasModal = false;
  let gpPrevA = false;
  let gpPrevB = false;
  let gpLastBtnTime = 0;
  let gpHeldDir = '';
  let gpNextDirTime = 0;
  const gpAxisRest = new Map();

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
      season: clamp(Math.round(Number.isFinite(raw.season) ? raw.season : 0), 0, 3),
      night: Boolean(raw.night),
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
    if (screen === 'yard' || screen === 'rally') {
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

  function renderTitle(stage) {
    stage.classList.add('km-title-stage');

    const wrap = el('div', 'km-title-wrap');
    const banner = el('div', 'km-title-banner');
    const row = el('div', 'km-title-row');
    row.append(
      badgeSvg('km-title-badge'),
      el('h1', 'km-title-name', tr('iKun驾校')),
      el('span', 'km-title-code', 'Kemu2')
    );
    banner.append(row, el('p', 'km-title-sub', tr('科目二模拟训练 · 四季拉力赛段')));

    const promptText = tr('按 Enter 或点击开始');
    const promptBtn = btn('km-start-prompt', promptText, promptText);
    const goMain = () => navigate('main', { focus: 0, animate: true });
    promptBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      goMain();
    });

    wrap.append(banner, promptBtn);
    stage.append(wrap);
    stage.addEventListener('click', goMain);

    addRow({ el: promptBtn, activate: goMain });
  }

  function buildLanguagePill() {
    const lang = getLang();
    const pill = el('div', 'km-lang-pill');
    pill.setAttribute('role', 'group');
    pill.setAttribute('aria-label', tr('切换语言'));

    const zhBtn = btn('km-lang-btn' + (lang === 'zh' ? ' km-active' : ''), tr('中文'), tr('中文'));
    zhBtn.setAttribute('aria-pressed', String(lang === 'zh'));
    zhBtn.addEventListener('click', () => switchLang('zh'));

    const enBtn = btn('km-lang-btn' + (lang === 'en' ? ' km-active' : ''), 'EN', tr('英文'));
    enBtn.setAttribute('aria-pressed', String(lang === 'en'));
    enBtn.addEventListener('click', () => switchLang('en'));

    pill.append(zhBtn, el('span', 'km-lang-sep', '|'), enBtn);
    return pill;
  }

  function renderMain(stage) {
    stage.append(buildLanguagePill());

    const col = el('div', 'km-col');

    const mini = el('div', 'km-mini-banner');
    mini.append(badgeSvg('km-mini-badge'), el('span', 'km-mini-text', tr('iKun驾校 · Kemu2')));
    col.append(mini);

    const nav = el('nav', 'km-card-list');
    nav.setAttribute('aria-label', tr('主菜单'));

    const cards = [
      {
        title: '科目二',
        sub: '倒车入库 · 侧方停车 · 曲线行驶 · 直角转弯 · 坡道起步',
        action: () => navigate('yard', { focus: 0, animate: true }),
      },
      {
        title: '拉力赛',
        sub: '8.2 公里 · 四季 · 四种路面',
        action: () => navigate('rally', { focus: 0, animate: true }),
      },
      {
        title: '新手教程',
        sub: '第一次开车？从这里开始',
        action: () => startGame({ kind: 'tutorial' }),
      },
      {
        title: '设置',
        sub: '悬挂 · 声音 · 场地 · 输入设备 · 语言',
        action: () => {
          settingsReturn = 'main';
          navigate('settings', { focus: 0, animate: true });
        },
      },
    ];

    for (const item of cards) {
      const titleText = tr(item.title);
      const subText = tr(item.sub);
      const card = btn('km-card', null, titleText);
      card.append(el('span', 'km-card-title', titleText), el('span', 'km-card-sub', subText));
      const idx = addRow({ el: card, activate: item.action });
      card.addEventListener('click', () => {
        setFocus(idx, { scroll: false });
        item.action();
      });
      nav.append(card);
    }

    col.append(nav, el('div', 'km-hint', tr('↑↓ 选择 · Enter 确认 · Esc 返回')));
    stage.append(col);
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
    if (chevron) b.append(el('span', 'km-row-chevron', chevron));
    const idx = addRow({ el: b, activate: onActivate });
    b.addEventListener('click', () => {
      setFocus(idx, { scroll: false });
      onActivate();
    });
    return b;
  }

  function renderYard(stage) {
    const col = el('div', 'km-col');
    const panel = el('div', 'km-panel');

    const head = el('div', 'km-panel-head');
    head.append(
      el('h2', 'km-panel-title', tr('科目二')),
      el('span', 'km-panel-kicker', 'Kemu2')
    );
    panel.append(head);

    panel.append(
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
    panel.append(singleBtn);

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
      panel.append(drillRow);
    }

    panel.append(
      buildActionRow('全场连练', '按考场路线依次完成全部项目', () =>
        startGame({ kind: 'yard', license, mode: 'full', item: 0 })
      )
    );
    panel.append(
      buildActionRow('模拟考试', '标准评分，80 分及格', () =>
        startGame({ kind: 'yard', license, mode: 'exam', item: 0 })
      )
    );
    panel.append(buildActionRow('返回', null, goBack, 'km-row-back', '‹'));

    col.append(panel, el('div', 'km-hint', tr('↑↓ 选择 · ←→ 调节 · Esc 返回')));
    stage.append(col);
  }

  function renderRally(stage) {
    const col = el('div', 'km-col');
    const panel = el('div', 'km-panel');

    const head = el('div', 'km-panel-head');
    head.append(
      el('h2', 'km-panel-title', tr('拉力赛')),
      el('span', 'km-panel-kicker', tr('8.2 公里 · 四季 · 四种路面'))
    );
    panel.append(head);

    const best = o.best?.();
    const bestBox = el(
      'div',
      'km-best-box' + (best ? '' : ' km-best-empty'),
      best ? tr('最佳成绩 {t}', { t: best }) : tr('还没有成绩')
    );
    panel.append(bestBox);

    panel.append(buildLicenseRow('C1 手动挡 · 序列挡'));
    panel.append(
      buildActionRow('开始比赛', null, () =>
        startGame({ kind: 'rally', license, demo: false })
      )
    );
    panel.append(
      buildActionRow('观看自动驾驶演示', null, () =>
        startGame({ kind: 'rally', license, demo: true })
      )
    );
    panel.append(buildActionRow('返回', null, goBack, 'km-row-back', '‹'));

    col.append(panel, el('div', 'km-hint', tr('↑↓ 选择 · ←→ 调节 · Esc 返回')));
    stage.append(col);
  }

  function renderSettings(stage) {
    curSettings = readSettings();
    const col = el('div', 'km-col');
    const panel = el('div', 'km-panel');

    const head = el('div', 'km-panel-head');
    head.append(el('h2', 'km-panel-title', tr('设置')));
    panel.append(head);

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
      panel.append(row);
    }

    // Section: Suspension
    panel.append(el('div', 'km-sec-title', tr('悬挂')));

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
      }
      if (springValEl) springValEl.textContent = formatSpring(s);

      if (dampInput) {
        dampInput.value = d.toFixed(2);
        dampInput.setAttribute('aria-valuenow', d.toFixed(2));
        dampInput.setAttribute('aria-valuetext', formatDamping(d));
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
      panel.append(row);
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
      panel.append(row);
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
      panel.append(row);
      syncSuspensionUI();
    }

    panel.append(
      el('p', 'km-note', tr('刚度越高车身侧倾和点头越小；阻尼越高回弹越快停止。'))
    );

    // Section: Audio
    panel.append(el('div', 'km-sec-title', tr('声音')));
    {
      const row = el('div', 'km-row');
      const top = el('div', 'km-row-top');
      top.append(el('span', 'km-row-label', tr('音量')));
      const volValEl = el('span', 'km-row-val', `${curSettings.volume}%`);
      top.append(volValEl);

      const volInput = document.createElement('input');
      volInput.type = 'range';
      volInput.min = '0';
      volInput.max = '100';
      volInput.step = '1';
      volInput.value = String(curSettings.volume);
      volInput.setAttribute('aria-label', tr('音量'));
      volInput.setAttribute('aria-valuemin', '0');
      volInput.setAttribute('aria-valuemax', '100');
      volInput.setAttribute('aria-valuenow', String(curSettings.volume));
      volInput.setAttribute('aria-valuetext', `${curSettings.volume}%`);

      const setVol = (v) => {
        const next = clamp(Math.round(v), 0, 100);
        if (next === curSettings.volume) return;
        applySettings({ volume: next });
        volInput.value = String(next);
        volInput.setAttribute('aria-valuenow', String(next));
        volInput.setAttribute('aria-valuetext', `${next}%`);
        volValEl.textContent = `${next}%`;
      };

      const rowIdx = addRow({
        el: row,
        focusEl: volInput,
        step: (dir) => setVol(curSettings.volume + dir * 5),
      });

      volInput.addEventListener('input', () => {
        setFocus(rowIdx, { scroll: false });
        setVol(parseInt(volInput.value, 10));
      });

      row.append(top, volInput);
      panel.append(row);
    }

    // Section: Venue / Track
    panel.append(el('div', 'km-sec-title', tr('场地')));

    // Season buttons
    {
      const row = el('div', 'km-row');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', tr('季节'));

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

      row.append(grid);
      panel.append(row);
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
      panel.append(row);
    }

    // Section: Controls
    panel.append(el('div', 'km-sec-title', tr('控制')));
    panel.append(
      buildActionRow('输入设备与标定…', null, () => o.openDialog?.('inputs'))
    );
    panel.append(
      buildActionRow('座椅与后视镜…', null, () => o.openDialog?.('views'))
    );

    // Back
    panel.append(buildActionRow('返回', null, goBack, 'km-row-back', '‹'));

    col.append(panel, el('div', 'km-hint', tr('↑↓ 选择 · ←→ 调节 · Esc 返回')));
    stage.append(col);
  }

  function renderPause(stage) {
    stage.classList.add('km-pause-stage');

    const card = el('div', 'km-panel km-pause-card');
    const head = el('div', 'km-panel-head');
    head.append(el('h2', 'km-panel-title', tr('已暂停')));
    card.append(head);

    card.append(buildActionRow('继续', null, doResume));
    card.append(buildActionRow('重新开始', null, doRestart));
    card.append(
      buildActionRow('设置', null, () => {
        settingsReturn = 'pause';
        navigate('settings', { focus: 0, animate: true });
      })
    );
    card.append(buildActionRow('返回主菜单', null, doToMenu));

    stage.append(card, el('div', 'km-hint', tr('↑↓ 选择 · Enter 确认 · Esc 继续')));
  }

  function render({ animate = false, preserveScroll = false } = {}) {
    renderSeq++;
    const prevPanel = preserveScroll ? root.querySelector('.km-panel') : null;
    const prevScrollTop = prevPanel ? prevPanel.scrollTop : 0;

    root.classList.toggle('km-en', getLang() === 'en');
    root.setAttribute('aria-label', tr('游戏菜单'));

    rows = [];
    const stage = el('div', 'km-stage' + (animate ? ' km-enter' : ''));

    if (screen === 'title') renderTitle(stage);
    else if (screen === 'main') renderMain(stage);
    else if (screen === 'yard') renderYard(stage);
    else if (screen === 'rally') renderRally(stage);
    else if (screen === 'settings') renderSettings(stage);
    else if (screen === 'pause') renderPause(stage);

    root.replaceChildren(stage);

    if (rows.length > 0) {
      focusIdx = clamp(focusIdx, 0, rows.length - 1);
      setFocus(focusIdx, { scroll: false });
    }

    if (preserveScroll && prevScrollTop > 0) {
      const nextPanel = root.querySelector('.km-panel');
      if (nextPanel) nextPanel.scrollTop = prevScrollTop;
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

    if (screen === 'title') {
      if (!e.repeat && (k === 'enter' || isSpace)) {
        navigate('main', { focus: 0, animate: true });
      }
      return;
    }

    if (screen === 'main' && k === 'l' && !e.repeat) {
      switchLang(getLang() === 'zh' ? 'en' : 'zh');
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
      return { dir: '', a: false, b: false };
    }

    let up = false;
    let down = false;
    let left = false;
    let right = false;
    let a = false;
    let b = false;

    for (const pad of pads) {
      if (!pad || !pad.connected) continue;
      const btns = pad.buttons || [];
      const pressed = (i) => Boolean(btns[i] && (btns[i].pressed || btns[i].value > 0.5));

      if (pressed(0)) a = true;
      if (pressed(1)) b = true;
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

    return { dir, a, b };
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
      gpHeldDir = state.dir;
      return;
    }

    if (!gpInitialized || gpWasModal) {
      gpInitialized = true;
      gpWasModal = false;
      gpPrevA = state.a;
      gpPrevB = state.b;
      gpHeldDir = state.dir;
      gpNextDirTime = ts + 220;
      return;
    }

    // Button 0 (A / Cross) activates
    if (state.a && !gpPrevA && ts - gpLastBtnTime >= 200) {
      gpLastBtnTime = ts;
      gpPrevA = state.a;
      gpPrevB = state.b;
      if (screen === 'title') {
        navigate('main', { focus: 0, animate: true });
      } else {
        rows[focusIdx]?.activate?.();
      }
      return;
    }

    // Button 1 (B / Circle) backs out
    if (state.b && !gpPrevB && ts - gpLastBtnTime >= 200) {
      gpLastBtnTime = ts;
      gpPrevA = state.a;
      gpPrevB = state.b;
      goBack();
      return;
    }

    gpPrevA = state.a;
    gpPrevB = state.b;

    // Directional input debounced to ~5 repeats/sec (200 ms)
    if (!state.dir) {
      gpHeldDir = '';
      gpNextDirTime = 0;
      return;
    }

    if (state.dir !== gpHeldDir || ts >= gpNextDirTime) {
      gpHeldDir = state.dir;
      gpNextDirTime = ts + 200;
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
