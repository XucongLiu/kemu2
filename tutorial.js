const STYLE_ID = 'kt-style';
const SVG_NS = 'http://www.w3.org/2000/svg';

const COMPLETE_DELAY = 0.8;
const STEER_THRESHOLD = 0.4;
const STEER_MIN_KMH = 2;
const STEER_HOLD_SEC = 0.6;
const STOP_MAX_KMH = 0.5;
const MOVED_MIN_KMH = 0.5;
const START_MIN_KMH = 5;
const REVERSE_MIN_DIST = 2;
const EPS = 1e-9;

export const TUTORIAL_EN = {
  '新手教程': 'Beginner Tutorial',
  '第 {n} / 10 步': 'Step {n} / 10',
  '跳过教程': 'Skip Tutorial',
  '完成': 'Complete',
  '继续': 'Continue',
  '欢迎': 'Welcome',
  '左下角显示车速与挡位，右上角可切换视角和打开设置。准备好后，按 Enter 或点击「继续」开始练习。':
    'Speed and gear are at the bottom-left; camera and settings are at the top-right. Press Enter or click Continue when ready.',
  '开始练习': 'Start',
  '手柄：左摇杆转向 · RT 油门 · LT 刹车 · LB/RB 换挡 · A 手刹 · Y 视角':
    'Gamepad: Left stick steer · RT throttle · LT brake · LB/RB shift · A handbrake · Y camera',
  '切换视角': 'Switch Camera',
  '按 C 键可在驾驶室、跟车和俯视之间切换视角。再次按 C 可循环切回驾驶室视角。':
    'Press C to cycle between cabin, chase, and top-down views. Press C again to return to the cabin.',
  '手柄：按 Y 键切换视角': 'Gamepad: press Y to switch camera',
  '挂入 D 挡': 'Shift to Drive (D)',
  '自动挡换挡需先踩稳刹车：按住 S 键不放，再按 4 键挂入 D 挡（前进挡）。':
    'Hold the brake to shift: hold S, then press 4 to select D (Drive).',
  '按住刹车并挂 D 挡': 'Hold brake & shift to D',
  '手柄：按住 LT 刹车，按 RB 升挡至 D 挡':
    'Gamepad: hold LT to brake, press RB to shift up to D',
  '起步': 'Move Off',
  '松开刹车，轻按 W 键给油起步，平稳加速至 5 km/h 以上。':
    'Release the brake and press W gently to pull away past 5 km/h.',
  '轻踩油门': 'Gentle throttle',
  '手柄：松开 LT，轻按 RT 起步加速':
    'Gamepad: release LT, press RT gently to accelerate',
  '手刹已拉起，请先按空格松开手刹': 'Handbrake is on — press Space to release',
  '转向': 'Steering',
  '保持行驶状态，按 A 向左或按 D 向右打方向，持续转向片刻熟悉手感。':
    'While moving, steer left with A or right with D and hold briefly to feel the steering.',
  '左 / 右转向': 'Steer left / right',
  '手柄：左右推动左摇杆转向': 'Gamepad: push Left stick left or right to steer',
  '转向保持：{cur} / 0.6 秒（需车速 > 2 km/h）':
    'Steering held: {cur} / 0.6 s (above 2 km/h)',
  '刹车停车': 'Brake to a Stop',
  '按住 S 键平稳减速，直至车辆完全停稳。':
    'Hold S to brake smoothly until the car comes to a full stop.',
  '踩住刹车': 'Hold brake',
  '手柄：按住 LT 刹车直至停稳': 'Gamepad: hold LT until fully stopped',
  '请先轻踩 W 让车辆移动，再踩 S 停稳':
    'Move slightly with W first, then brake to a stop with S',
  '转向灯': 'Turn Signals',
  '按 Q 开启左转向灯，按 E 开启右转向灯；再按一次可关闭。':
    'Press Q for the left indicator or E for the right; press again to cancel.',
  '左转向灯': 'Left indicator',
  '右转向灯': 'Right indicator',
  '手柄：可按键盘 Q / E 或点击左下角转向灯按钮':
    'Gamepad: press Q / E or click the bottom-left indicator buttons',
  '倒车': 'Reverse',
  '按住 S 踩稳刹车，按 2 挂入 R 挡，再松开刹车轻按 W 缓慢倒车 2 米以上。':
    'Hold S and press 2 for R (Reverse), then release the brake and press W gently to reverse over 2 m.',
  '挂 R 挡': 'Shift to R',
  '轻踩倒车': 'Reverse gently',
  '手柄：按住 LT，按 LB 降挡至 R 挡，再松开 LT 轻按 RT 倒车':
    'Gamepad: hold LT, press LB down to R, then release LT and press RT gently',
  '当前挡位：{gear}（请先挂入 R 挡）': 'Current gear: {gear} (shift to R first)',
  '已倒车：{dist} / 2.0 米': 'Reversed: {dist} / 2.0 m',
  '驻车': 'Park',
  '按住 S 将车辆完全停稳，再按 1 挂入 P 挡完成驻车。':
    'Stop completely with S, then press 1 to shift into P (Park).',
  '停稳并挂 P 挡': 'Stop & shift to P',
  '手柄：按住 LT 停稳，按 LB 降挡至 P 挡（A 键可拉手刹）':
    'Gamepad: hold LT to stop, press LB down to P (A toggles handbrake)',
  '你已经掌握了基本操作！': "You've mastered the basics!",
  '快速进入科目二': 'Start Subject 2',
  '随时可在右上角「输入设置」中切换键盘、手柄或方向盘':
    'Switch between keyboard, gamepad, or wheel anytime in Input Settings (top-right)',
  '去练科目二': 'Practice Subject 2',
  '去跑拉力': 'Drive Rally',
  '返回菜单': 'Main Menu',
};

const CSS = `
#kt-card{
  position:fixed;
  top:var(--kt-top,calc(2.4vh + 56px));
  left:50%;
  width:min(520px,92vw);
  max-height:calc(100dvh - 135px);
  overflow-y:auto;
  z-index:15;
  box-sizing:border-box;
  padding:16px 20px;
  background:rgba(22,28,37,.93);
  border:1px solid #ffffff26;
  border-left:4px solid #ffb75c;
  border-radius:13px;
  box-shadow:0 6px 21px #10182329;
  color:#fff4de;
  font-family:"Microsoft YaHei UI","Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif;
  font-size:14px;
  line-height:1.55;
  pointer-events:auto;
  opacity:0;
  transform:translate(-50%,-10px);
  transition:opacity 200ms ease,transform 200ms ease;
}
#kt-card.kt-in{
  opacity:1;
  transform:translate(-50%,0);
}
#kt-card.kt-no-anim{
  transition:none;
}
#kt-card.kt-done{
  border-color:#ffb75c66;
  border-left-color:#ffb75c;
}
.kt-top{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:8px;
}
.kt-step{
  font-size:12px;
  font-weight:600;
  color:#c1c7d0;
  letter-spacing:.4px;
  font-variant-numeric:tabular-nums;
}
#kt-card .kt-skip{
  background:transparent;
  border:1px solid transparent;
  border-radius:6px;
  padding:2px 6px;
  margin:-2px -6px -2px 0;
  color:#c1c7d0;
  font-family:inherit;
  font-size:12px;
  font-weight:600;
  line-height:1.4;
  cursor:pointer;
  transition:background .15s,color .15s;
}
#kt-card .kt-skip:hover{
  background:#ffffff14;
  color:#fff4de;
  border-color:transparent;
}
#kt-card .kt-skip[hidden]{
  display:none;
}
.kt-bar{
  width:100%;
  height:4px;
  border-radius:999px;
  background:#ffffff1a;
  overflow:hidden;
  margin:8px 0 11px;
}
.kt-bar-fill{
  height:100%;
  width:0;
  border-radius:999px;
  background:#ffb75c;
  transition:width 220ms ease;
}
.kt-head{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  margin-bottom:6px;
}
.kt-title{
  margin:0;
  font-size:16px;
  font-weight:700;
  color:#ffb75c;
  line-height:1.3;
}
.kt-badge{
  display:inline-flex;
  align-items:center;
  gap:4px;
  padding:2px 9px;
  border-radius:999px;
  background:#ffb75c;
  color:#322116;
  font-size:12px;
  font-weight:700;
  line-height:1.4;
  white-space:nowrap;
  flex-shrink:0;
}
.kt-badge[hidden]{
  display:none;
}
.kt-badge-icon{
  width:13px;
  height:13px;
  display:block;
  flex-shrink:0;
}
.kt-body{
  margin:0;
  font-size:14px;
  color:#fff4de;
  line-height:1.6;
}
.kt-status{
  margin:7px 0 0;
  font-size:12px;
  font-weight:600;
  color:#ffb75c;
  line-height:1.45;
  font-variant-numeric:tabular-nums;
}
.kt-status[hidden]{
  display:none;
}
.kt-keys{
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  gap:6px 14px;
  margin-top:10px;
}
.kt-key-group{
  display:inline-flex;
  align-items:center;
  flex-wrap:wrap;
  gap:5px;
}
.kt-kbd{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  min-width:24px;
  background:#ffffff14;
  border:1px solid #ffffff33;
  border-radius:6px;
  padding:1px 7px;
  font:700 13px Arial,sans-serif;
  line-height:1.5;
  color:#fff4de;
}
.kt-key-sep{
  font-size:12px;
  font-weight:600;
  color:#c1c7d0;
}
.kt-key-label{
  font-size:12px;
  color:#c1c7d0;
  margin-left:2px;
}
.kt-pad{
  margin:8px 0 0;
  font-size:12px;
  color:#c1c7d0;
  line-height:1.5;
}
.kt-actions{
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  gap:8px;
  margin-top:12px;
}
.kt-actions[hidden]{
  display:none;
}
#kt-card .kt-btn{
  background:#ffffff0b;
  border:1px solid transparent;
  border-radius:8px;
  padding:9px 11px;
  font-family:inherit;
  font-size:13px;
  font-weight:600;
  line-height:1.2;
  color:#fff4de;
  cursor:pointer;
  transition:background .15s,border-color .15s;
}
#kt-card .kt-btn:hover{
  background:#ffffff21;
  border-color:#ffffff26;
}
#kt-card .kt-btn:disabled{
  opacity:.65;
  cursor:default;
}
#kt-card .kt-btn-primary{
  background:#ffb75c;
  color:#322116;
  border-color:transparent;
}
#kt-card .kt-btn-primary:hover{
  background:#ffc57a;
  color:#322116;
  border-color:transparent;
}
#kt-card .kt-btn-primary:disabled{
  background:#ffb75c;
  color:#322116;
}
@media(max-width:420px){
  #kt-card{
    padding:14px 16px;
  }
  .kt-title{
    font-size:15px;
  }
  .kt-body{
    font-size:13px;
  }
  #kt-card .kt-btn{
    padding:8px 10px;
  }
}
`;

const STEPS = [
  {
    title: '欢迎',
    body: '左下角显示车速与挡位，右上角可切换视角和打开设置。准备好后，按 Enter 或点击「继续」开始练习。',
    keys: [{ keys: ['Enter'], label: '开始练习' }],
    pad: '手柄：左摇杆转向 · RT 油门 · LT 刹车 · LB/RB 换挡 · A 手刹 · Y 视角',
    buttons: [{ label: '继续', primary: true, action: 'continue' }],
    init(st) {
      st.confirmed = false;
    },
    check(_snap, _dt, st) {
      return Boolean(st.confirmed);
    },
  },
  {
    title: '切换视角',
    body: '按 C 键可在驾驶室、跟车和俯视之间切换视角。再次按 C 可循环切回驾驶室视角。',
    keys: [{ keys: ['C'], label: '切换视角' }],
    pad: '手柄：按 Y 键切换视角',
    init(st, snap) {
      st.startMode = snap && snap.mode != null ? snap.mode : null;
    },
    check(snap, _dt, st) {
      if (st.startMode === null) {
        st.startMode = snap.mode;
        return false;
      }
      return snap.mode !== st.startMode;
    },
  },
  {
    title: '挂入 D 挡',
    body: '自动挡换挡需先踩稳刹车：按住 S 键不放，再按 4 键挂入 D 挡（前进挡）。',
    keys: [{ keys: ['S', '4'], sep: '+', label: '按住刹车并挂 D 挡' }],
    pad: '手柄：按住 LT 刹车，按 RB 升挡至 D 挡',
    check(snap) {
      return snap.gear === 'D';
    },
  },
  {
    title: '起步',
    body: '松开刹车，轻按 W 键给油起步，平稳加速至 5 km/h 以上。',
    keys: [{ keys: ['W'], label: '轻踩油门' }],
    pad: '手柄：松开 LT，轻按 RT 起步加速',
    check(snap) {
      return (Number(snap.kmh) || 0) > START_MIN_KMH;
    },
    status(snap) {
      if (snap && snap.handbrake) {
        return { zh: '手刹已拉起，请先按空格松开手刹' };
      }
      return null;
    },
  },
  {
    title: '转向',
    body: '保持行驶状态，按 A 向左或按 D 向右打方向，持续转向片刻熟悉手感。',
    keys: [{ keys: ['A', 'D'], sep: '/', label: '左 / 右转向' }],
    pad: '手柄：左右推动左摇杆转向',
    init(st) {
      st.steerTime = 0;
    },
    check(snap, dt, st) {
      const kmh = Number(snap.kmh) || 0;
      const steer = Number.isFinite(snap.steer) ? snap.steer : 0;
      if (Math.abs(steer) > STEER_THRESHOLD && kmh > STEER_MIN_KMH) {
        st.steerTime += dt;
      }
      return st.steerTime >= STEER_HOLD_SEC - EPS;
    },
    status(_snap, st) {
      const done = st.steerTime >= STEER_HOLD_SEC - EPS;
      const shown = done
        ? STEER_HOLD_SEC
        : Math.min(0.5, Math.floor((st.steerTime + 1e-6) * 10) / 10);
      return {
        zh: '转向保持：{cur} / 0.6 秒（需车速 > 2 km/h）',
        vars: { cur: shown.toFixed(1) },
      };
    },
  },
  {
    title: '刹车停车',
    body: '按住 S 键平稳减速，直至车辆完全停稳。',
    keys: [{ keys: ['S'], label: '踩住刹车' }],
    pad: '手柄：按住 LT 刹车直至停稳',
    check(snap, _dt, _st, ctx) {
      const kmh = Number(snap.kmh) || 0;
      return (ctx.movedPrev || ctx.movedCurr) && kmh < STOP_MAX_KMH;
    },
    status(_snap, _st, ctx) {
      if (!ctx.movedPrev && !ctx.movedCurr) {
        return { zh: '请先轻踩 W 让车辆移动，再踩 S 停稳' };
      }
      return null;
    },
  },
  {
    title: '转向灯',
    body: '按 Q 开启左转向灯，按 E 开启右转向灯；再按一次可关闭。',
    keys: [
      { keys: ['Q'], label: '左转向灯' },
      { keys: ['E'], label: '右转向灯' },
    ],
    pad: '手柄：可按键盘 Q / E 或点击左下角转向灯按钮',
    check(snap) {
      return (Number(snap.signal) || 0) !== 0;
    },
  },
  {
    title: '倒车',
    body: '按住 S 踩稳刹车，按 2 挂入 R 挡，再松开刹车轻按 W 缓慢倒车 2 米以上。',
    keys: [
      { keys: ['S', '2'], sep: '+', label: '挂 R 挡' },
      { keys: ['W'], label: '轻踩倒车' },
    ],
    pad: '手柄：按住 LT，按 LB 降挡至 R 挡，再松开 LT 轻按 RT 倒车',
    init(st) {
      st.reverseDist = 0;
    },
    check(snap, dt, st) {
      const v = Number.isFinite(snap.v) ? snap.v : 0;
      st.reverseDist += Math.max(0, -v) * dt;
      return snap.gear === 'R' && st.reverseDist > REVERSE_MIN_DIST;
    },
    status(snap, st) {
      if (snap && snap.handbrake) {
        return { zh: '手刹已拉起，请先按空格松开手刹' };
      }
      if (snap && snap.gear !== 'R') {
        return {
          zh: '当前挡位：{gear}（请先挂入 R 挡）',
          vars: { gear: snap.gear ?? 'P' },
        };
      }
      const done = st.reverseDist > REVERSE_MIN_DIST;
      const shown = done
        ? REVERSE_MIN_DIST
        : Math.min(1.9, Math.floor((st.reverseDist + 1e-6) * 10) / 10);
      return {
        zh: '已倒车：{dist} / 2.0 米',
        vars: { dist: shown.toFixed(1) },
      };
    },
  },
  {
    title: '驻车',
    body: '按住 S 将车辆完全停稳，再按 1 挂入 P 挡完成驻车。',
    keys: [{ keys: ['S', '1'], sep: '+', label: '停稳并挂 P 挡' }],
    pad: '手柄：按住 LT 停稳，按 LB 降挡至 P 挡（A 键可拉手刹）',
    check(snap) {
      return snap.gear === 'P' && (Number(snap.kmh) || 0) < STOP_MAX_KMH;
    },
  },
  {
    title: '完成',
    body: '你已经掌握了基本操作！',
    keys: [{ keys: ['Enter'], label: '快速进入科目二' }],
    pad: '随时可在右上角「输入设置」中切换键盘、手柄或方向盘',
    buttons: [
      { label: '去练科目二', primary: true, action: 'yard' },
      { label: '去跑拉力', action: 'rally' },
      { label: '返回菜单', action: 'menu' },
    ],
    check: null,
  },
];

function injectStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS;
  (document.head || document.documentElement).appendChild(style);
}

function createCheckIcon() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'kt-badge-icon');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M3.2 8.4L6.6 11.8L13 4.8');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '2.3');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(path);
  return svg;
}

function placeCard() {
  const head = document.querySelector('header');
  const r = head && head.getBoundingClientRect();
  if (r && r.height) document.documentElement.style.setProperty('--kt-top', Math.round(r.bottom + 10) + 'px');
}

export function createTutorial(o = {}) {
  window.addEventListener('resize', placeCard);
  let isActive = false;
  let stepIndex = 0;
  let completing = false;
  let completeTimer = 0;
  let stepState = {};
  let movedPrev = false;
  let movedCurr = false;
  let lastPaused = false;
  let lastSnap = null;
  let lastStatusText = null;
  let enterRaf = 0;

  let card = null;
  let stepEl = null;
  let skipBtn = null;
  let barFill = null;
  let titleEl = null;
  let badgeEl = null;
  let badgeTextEl = null;
  let bodyEl = null;
  let statusEl = null;
  let keysEl = null;
  let padEl = null;
  let actionsEl = null;

  function tr(zh, vars) {
    if (o && typeof o.tr === 'function') {
      return o.tr(zh, vars);
    }
    if (!vars) return zh;
    return String(zh).replace(/\{(\w+)\}/g, (_, k) =>
      Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : `{${k}}`
    );
  }

  function finish(next) {
    if (!isActive) return;
    stop();
    if (o && typeof o.finish === 'function') {
      o.finish(next);
    }
  }

  function cancelEnterRaf() {
    if (enterRaf && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(enterRaf);
    }
    enterRaf = 0;
  }

  function playEnter() {
    if (!card) return;
    cancelEnterRaf();
    card.classList.add('kt-no-anim');
    card.classList.remove('kt-in');
    void card.offsetWidth;
    card.classList.remove('kt-no-anim');
    if (typeof requestAnimationFrame === 'function') {
      enterRaf = requestAnimationFrame(() => {
        enterRaf = 0;
        if (card) card.classList.add('kt-in');
      });
    } else {
      card.classList.add('kt-in');
    }
  }

  function buildCard() {
    card = document.createElement('aside');
    card.id = 'kt-card';
    card.setAttribute('role', 'region');

    const top = document.createElement('div');
    top.className = 'kt-top';
    stepEl = document.createElement('span');
    stepEl.className = 'kt-step';
    skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'kt-skip';
    skipBtn.addEventListener('click', () => finish('menu'));
    top.append(stepEl, skipBtn);

    const bar = document.createElement('div');
    bar.className = 'kt-bar';
    barFill = document.createElement('div');
    barFill.className = 'kt-bar-fill';
    bar.appendChild(barFill);

    const head = document.createElement('div');
    head.className = 'kt-head';
    titleEl = document.createElement('h2');
    titleEl.className = 'kt-title';
    badgeEl = document.createElement('span');
    badgeEl.className = 'kt-badge';
    badgeEl.hidden = true;
    badgeTextEl = document.createElement('span');
    badgeEl.append(createCheckIcon(), badgeTextEl);
    head.append(titleEl, badgeEl);

    bodyEl = document.createElement('p');
    bodyEl.className = 'kt-body';

    statusEl = document.createElement('p');
    statusEl.className = 'kt-status';
    statusEl.hidden = true;

    keysEl = document.createElement('div');
    keysEl.className = 'kt-keys';

    padEl = document.createElement('p');
    padEl.className = 'kt-pad';

    actionsEl = document.createElement('div');
    actionsEl.className = 'kt-actions';
    actionsEl.hidden = true;

    card.append(top, bar, head, bodyEl, statusEl, keysEl, padEl, actionsEl);
    document.body.appendChild(card);
  }

  function handleAction(action, btn) {
    if (btn) btn.blur();
    if (action === 'continue') {
      confirmWelcome();
    } else {
      finish(action);
    }
  }

  function renderCard(animate) {
    if (!card) return;
    const step = STEPS[stepIndex];
    const isFinal = stepIndex === STEPS.length - 1;

    card.setAttribute('aria-label', tr('新手教程'));
    card.classList.toggle('kt-done', completing);

    stepEl.textContent = tr('第 {n} / 10 步', { n: stepIndex + 1 });
    skipBtn.textContent = tr('跳过教程');
    skipBtn.hidden = isFinal;

    barFill.style.width = `${((stepIndex + 1) / STEPS.length) * 100}%`;

    titleEl.textContent = tr(step.title);
    badgeTextEl.textContent = tr('完成');
    badgeEl.hidden = !completing;

    bodyEl.textContent = tr(step.body);

    keysEl.replaceChildren();
    for (const group of step.keys) {
      const wrap = document.createElement('span');
      wrap.className = 'kt-key-group';
      group.keys.forEach((keyName, idx) => {
        if (idx > 0 && group.sep) {
          const sep = document.createElement('span');
          sep.className = 'kt-key-sep';
          sep.textContent = group.sep;
          wrap.appendChild(sep);
        }
        const kbd = document.createElement('kbd');
        kbd.className = 'kt-kbd';
        kbd.textContent = keyName;
        wrap.appendChild(kbd);
      });
      if (group.label) {
        const label = document.createElement('span');
        label.className = 'kt-key-label';
        label.textContent = tr(group.label);
        wrap.appendChild(label);
      }
      keysEl.appendChild(wrap);
    }

    padEl.textContent = tr(step.pad);

    actionsEl.replaceChildren();
    if (step.buttons && step.buttons.length) {
      actionsEl.hidden = false;
      for (const spec of step.buttons) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = spec.primary ? 'kt-btn kt-btn-primary' : 'kt-btn';
        btn.textContent = tr(spec.label);
        btn.disabled = completing;
        btn.addEventListener('click', () => handleAction(spec.action, btn));
        actionsEl.appendChild(btn);
      }
    } else {
      actionsEl.hidden = true;
    }

    lastStatusText = null;
    updateStatus(lastSnap);

    if (animate) {
      playEnter();
    }
  }

  function updateStatus(snap) {
    if (!statusEl) return;
    const step = STEPS[stepIndex];
    const info =
      step && typeof step.status === 'function'
        ? step.status(snap, stepState, { movedPrev, movedCurr })
        : null;
    const text = info ? tr(info.zh, info.vars) : '';
    if (text === lastStatusText) return;
    lastStatusText = text;
    statusEl.textContent = text;
    statusEl.hidden = !text;
  }

  function beginComplete() {
    if (completing) return;
    completing = true;
    completeTimer = 0;
    if (!card) return;
    card.classList.add('kt-done');
    if (badgeEl) badgeEl.hidden = false;
    if (actionsEl) {
      for (const btn of actionsEl.querySelectorAll('button')) {
        btn.disabled = true;
      }
    }
  }

  function confirmWelcome() {
    if (!isActive || stepIndex !== 0 || completing) return;
    stepState.confirmed = true;
    if (!lastPaused) {
      beginComplete();
    }
  }

  function enterStep(index, snap, animate) {
    movedPrev = index === 0 ? false : movedCurr;
    movedCurr = false;
    stepIndex = index;
    completing = false;
    completeTimer = 0;
    stepState = {};
    const step = STEPS[stepIndex];
    if (step && typeof step.init === 'function') {
      step.init(stepState, snap);
    }
    renderCard(animate);
  }

  function onKeyDown(e) {
    if (!isActive || e.key !== 'Enter' || e.repeat) return;
    if (stepIndex !== 0 && stepIndex !== STEPS.length - 1) return;
    if (lastPaused) return;
    if (document.querySelector('dialog[open]')) return;
    const target = e.target;
    if (
      target &&
      typeof target.closest === 'function' &&
      target.closest('dialog, input, select, textarea')
    ) {
      return;
    }
    if (card && target && card.contains(target) && target.tagName === 'BUTTON') {
      if (!target.classList.contains('kt-btn-primary')) return;
    }
    e.preventDefault();
    if (stepIndex === 0) {
      confirmWelcome();
    } else if (stepIndex === STEPS.length - 1) {
      finish('yard');
    }
  }

  function onLangChange() {
    if (!isActive) return;
    renderCard(false);
  }

  function start() {
    stop();
    injectStyle();
    placeCard();
    isActive = true;
    lastPaused = false;
    lastSnap = null;
    movedPrev = false;
    movedCurr = false;
    lastStatusText = null;
    buildCard();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('langchange', onLangChange);
    enterStep(0, null, true);
  }

  function stop() {
    cancelEnterRaf();
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('langchange', onLangChange);
    if (card) {
      card.remove();
      card = null;
    }
    stepEl = null;
    skipBtn = null;
    barFill = null;
    titleEl = null;
    badgeEl = null;
    badgeTextEl = null;
    bodyEl = null;
    statusEl = null;
    keysEl = null;
    padEl = null;
    actionsEl = null;
    isActive = false;
    completing = false;
    completeTimer = 0;
    lastStatusText = null;
  }

  function tick(snap) {
    if (!isActive || !snap) return;
    lastSnap = snap;
    lastPaused = Boolean(snap.paused);
    if (lastPaused) return;

    const dt = Number.isFinite(snap.dt) && snap.dt > 0 ? snap.dt : 0;
    const kmh = Math.max(0, Number(snap.kmh) || 0);
    if (kmh >= MOVED_MIN_KMH) {
      movedCurr = true;
    }

    if (completing) {
      completeTimer += dt;
      if (completeTimer >= COMPLETE_DELAY - EPS && stepIndex + 1 < STEPS.length) {
        enterStep(stepIndex + 1, snap, true);
      }
      return;
    }

    const step = STEPS[stepIndex];
    if (!step || typeof step.check !== 'function') return;

    const passed = step.check(snap, dt, stepState, { movedPrev, movedCurr });
    updateStatus(snap);
    if (passed) {
      beginComplete();
    }
  }

  return {
    start,
    stop,
    tick,
    get active() {
      return isActive;
    },
  };
}
