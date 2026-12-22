// Phone and tablet mode. index.html reads the browser tag (User-Agent) before anything loads and
// leaves the answer in window.K2; ?mobile and ?desktop override it.
export const touch=!!globalThis.K2?.touch

// Prompts that name a key, reworded for the on-screen controls: original -> [Chinese, English].
const WORDS={
 '按 Enter 或点击开始':['点击开始','Tap to start'],
 '悬挂 · 声音 · 提示 · 场地 · 输入设备 · 语言':['悬挂 · 声音 · 提示 · 场地 · 语言','Suspension · Sound · Alerts · Track · Language'],
 '仅支持键鼠或标准手柄。绕车检查后，操作驾驶室内高亮的部件。90 分合格。':['先绕车检查。滑动画面，把中心准星对准高亮的部件，再点「操作」。90 分合格。','Inspect the car first. Swipe to aim the center dot at the highlighted part, then tap Use. 90 to pass.'],
 '已暂停 · Esc 或选项键继续':['已暂停','Paused'],
 '按住 Shift 踩离合换挡':['踩下离合再换挡','Press the clutch to shift'],
 '踩住制动 S 再换挡':['踩住刹车再换挡','Hold the brake to shift'],
 '发动机熄火，踩离合按 I 点火':['发动机熄火，点「点火」重新启动','Engine stalled. Tap Start'],
 '已熄火 · 踩离合按 I':['已熄火 · 点「点火」启动','Stalled · Tap Start'],
 '已离开训练区域，请按 R 重练':['已离开训练区域，点左上角重练','Out of bounds. Tap restart, top left'],
 '已偏离赛道 · 按 R 回到检查点':['已偏离赛道 · 点左上角回检查点','Off track · Tap reset, top left'],
 '完赛 · {time}  ·  {detail}  ·  按 R 重跑':['完赛 · {time}  ·  {detail}','Finished · {time}  ·  {detail}'],
 '本次未通过 · 按 R 重新考试':['本次未通过','Exam failed'],
 '全场完成 · {score} 分 · 按 R 再练':['全场完成 · {score} 分','Full course complete · {score} pts'],
 '按住空格可以先给油 · 绿灯起步':['按住手刹可以先给油 · 绿灯起步','Hold the handbrake to rev · Go on green'],
 '踩住 S 制动，按 2 倒挡或 4 前进挡':['踩住刹车，再点上方 R 挡或 D 挡','Hold the brake, then tap R or D above'],
 // Tutorial
 '左下角显示车速与挡位，右上角可切换视角和打开设置。准备好后，按 Enter 或点击「继续」开始练习。':['左手踩踏板，右手滑动方向盘，挡位在上方。踏板按得越靠上，踩得越深。滑动画面可以转头看。','Pedals on the left, steering on the right, gears on top. Press higher on a pedal to push harder. Swipe the view to look around.'],
 '按 C 键可在驾驶室、跟车和俯视之间切换视角。再次按 C 可循环切回驾驶室视角。':['点左上角的相机按钮，切换驾驶室、跟车和俯视。','Tap the camera button at the top left to change the view.'],
 '自动挡换挡需先踩稳刹车：按住 S 键不放，再按 4 键挂入 D 挡（前进挡）。':['踩住刹车不放，再点上方的 D 挡（前进挡）。','Hold the brake, then tap D (drive) at the top.'],
 '松开刹车，轻按 W 键给油起步，平稳加速至 5 km/h 以上。':['松开刹车，轻踩油门起步，加速到 5 km/h 以上。','Release the brake and press the gas lightly. Reach 5 km/h.'],
 '保持行驶状态，按 A 向左或按 D 向右打方向，持续转向片刻熟悉手感。':['保持行驶，左右滑动右下角的方向盘。松手自动回正。','Keep moving and slide the steering control at the bottom right. It centers when released.'],
 '按住 S 键平稳减速，直至车辆完全停稳。':['踩住刹车平稳减速，直到完全停稳。','Press the brake until the car stops completely.'],
 '按 Q 开启左转向灯，按 E 开启右转向灯；再按一次可关闭。':['点下方的左右箭头打转向灯，再点一次关闭。','Tap the arrows at the bottom for the indicators. Tap again to cancel.'],
 '按住 S 踩稳刹车，按 2 挂入 R 挡，再松开刹车轻按 W 缓慢倒车 2 米以上。':['踩住刹车，点 R 挡，再松开刹车，轻踩油门倒车 2 米以上。','Hold the brake, tap R, then release and reverse gently for 2 m.'],
 '按住 S 将车辆完全停稳，再按 1 挂入 P 挡完成驻车。':['踩住刹车停稳，再点 P 挡。','Stop with the brake, then tap P.'],
 '手刹已拉起，请先按空格松开手刹':['手刹已拉起，先点「手刹」松开','The handbrake is on. Tap it to release'],
 '请先轻踩 W 让车辆移动，再踩 S 停稳':['先轻踩油门让车移动，再踩刹车停稳','Move the car with the gas first, then brake']
}
export const alias=touch?Object.fromEntries(Object.entries(WORDS).map(([k,v])=>[k,v[0]])):null
export const TOUCH_EN=Object.fromEntries(Object.values(WORDS))

// The road test builds its prompts as it goes, so key names are swapped in the finished text.
const SWAPS=[
 [/　F \/ X 确认/,' · 点「确认」'],[/ +· +F \/ X to check/,' · Tap Check'],
 [/　Enter \/ B 提交/,' · 完成后提交'],[/ · Enter \/ B to submit/,' · then Submit'],
 ['按住 Shift 踩离合，挂 1 挡','踩下离合，挂 1 挡'],['Hold Shift for clutch and select 1','Press the clutch and select 1'],
 ['踩刹车 S，按 4 挂 D 挡','踩住刹车，挂 D 挡'],['Hold S to brake and select D with 4','Hold the brake and select D'],
 [' · Z 或方向键左',' · 点左侧镜面'],[' · Z or D-pad left',' · Tap the left mirror'],
 [/(左后方观察) · Z$/,'$1 · 点左侧镜面'],[/(on the left) · Z$/,'$1 · Tap the left mirror'],
 [/(内后视镜) · V$/,'$1 · 点中间镜面'],[/(center mirror) · V$/,'$1 · Tap it']
]
const TAIL=/ · (I|Q|E|J|Z|X|V|空格|Space|F \/ X)$/
export const touchText=s=>touch&&s?SWAPS.reduce((t,[a,b])=>t.replace(a,b),s).replace(TAIL,''):s
