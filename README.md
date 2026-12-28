# iKun驾校 · Kemu2 — 科目二、科目三与八条拉力赛道

**English** · [中文](#中文说明)

A browser driving simulator built with three.js. It runs entirely offline from `index.html`, with no install and no server. Choose a mode from the main menu.

- **科目二 driving-test yard:** practise China's "Subject 2" parking and manoeuvring exam (reverse parking, parallel parking, S-curve, right-angle turn, hill start) with exam scoring, live mirrors and a first-person cabin.
- **[科目三 road test](https://kemu2.vercel.app/?track=road)** starts with a walkaround and three lighting questions. Then drive 3.3–3.5 km in the coastal city, yield at crossings, turn, overtake, park and exit. Keyboard and mouse, a standard gamepad, or touch on a phone.
- **Rally** offers eight independent circuits of 5.52–6.42 km. Each has four timing sectors, checkpoints, a minimap and its own local record. Autopilot times are excluded.

**Play online:** https://xucongliu.github.io/kemu2/ (mirror: https://kemu2.vercel.app) — rally stage directly: [`?track=rally`](https://xucongliu.github.io/kemu2/?track=rally), autopilot demo: [`?track=rally&auto&cam=cine`](https://xucongliu.github.io/kemu2/?track=rally&auto&cam=cine)

**Trailer:** [16:9](docs/trailer/kemu2-trailer-16x9.mp4) · [9:16](docs/trailer/kemu2-trailer-9x16.mp4). It was made with HyperFrames from frames the game recorded itself (see [`trailer/`](trailer)).

| Map | Surface | Map | Surface |
|---|---|---|---|
| [Redrock Canyon](https://kemu2.vercel.app/?track=rally&biome=0) | Gravel | [Frostpeak Pass](https://kemu2.vercel.app/?track=rally&biome=4) | Snow |
| [Singing Dunes](https://kemu2.vercel.app/?track=rally&biome=1) | Gravel | [Midnight Skyway](https://kemu2.vercel.app/?track=rally&biome=5) | Wet |
| [Sunken Grove](https://kemu2.vercel.app/?track=rally&biome=2) | Wet | [Sailboat Coast](https://kemu2.vercel.app/?track=rally&biome=6) | Asphalt |
| [Crimson Valley](https://kemu2.vercel.app/?track=rally&biome=3) | Asphalt | [Blossom Ridge](https://kemu2.vercel.app/?track=rally&biome=7) | Asphalt |

## Features
- Main menu with 科目二, 科目三, Rally, Beginner tutorial and Settings, a pause menu, and a Chinese / English switch on the menu page.
- Teaching mode for 科目二, in single drills and the full course: a prompt says what to do now and shows the key for it, the next step counts down in metres, a see-through car drives the right line ahead of you, and coloured lanes on the ground show where the front and rear wheels should roll. The plan is made again from where the car really is. It is off in the mock exam.
- Steering slider in the 科目二 yard: drag a handle along an arc and the wheel turns with it, −540° to +540°, with the angle in figures. It holds any angle for the S-curve and centers when released. Shift makes the drag four times finer (C2; in C1 Shift is the clutch) and each notch of the mouse wheel adds 5°. In teaching mode a mark shows the angle to reach. It can be switched off in Settings.
- Real door mirrors in the 科目二 yard (computer): housings on the doors with a live picture. For the reverse bay, creep back and turn to full lock when the lower edge of the left mirror meets the white control line. This holds at the default seat position; moving the seat moves the point, as in a real car. Z / X look left and right.
- Creep-speed slider in the yard (computer, bottom left): the speed the car rolls at in gear with the clutch up and no gas, 1–6 km/h, 4.6 by default. For the bay 1.5–2.5 km/h works well. Double-click to reset.
- The current task and every lost point are shown high in the middle of the view in the yard.
- Wheel paths: an option that draws where all four wheels will roll as they are steered now, in the yard and in the road test.
- A ten-step beginner tutorial: camera, gears, moving off, steering, stopping, indicators, reversing and parking.
- Adjustable suspension: spring stiffness (1.0–3.5 Hz) and damping (0.20–1.00), with Comfort, Standard, Sport and Track presets.
- Cabin view with three real-time mirrors, a chase camera and a top-down view. Day/night with headlights.
- A 300 hp four-wheel-drive rally car (0–100 km/h in about 4 s) on a single-track vehicle model with weight transfer, tyre slip and a friction circle. Grip changes per surface (asphalt 1.0, wet 0.74, gravel 0.62, snow 0.36). Includes a handbrake and a 5-speed auto or sequential box.
- A co-driver calls every bend in Chinese or English, timed from your speed and the grip, with an icon card on screen. The notes are read off the road itself. In Chinese the calls are spoken in 东北话 (north-eastern dialect), with remarks when you crash, go off or lose time to your ghost. In English the calls are on screen only for now.
- 3-2-1 start with a jump-start penalty, bronze, silver and gold times on every stage, and a ghost of your best run with a live gap.
- Engine sound from loops cut out of real recordings at 16 engine speeds and blended by rpm and throttle. The rally car adds turbo whistle, blow-off, exhaust bangs and gear whine. Plus surface-specific tyre noise, gravel chips, wind and tyre squeal.
- Music in the menu and on rally stages, with a faster version for the last sector and its own volume slider. CC0 tracks by Joth and MintoDog ([credits](assets/audio/CREDITS.md)). The yard and the road test stay quiet, like the real exam.
- Rain, snowfall and falling leaves. Tyre marks on tarmac.
- Phone mode, chosen automatically on phones and tablets: gears along the top, analog pedals bottom left (clutch, brake and gas in C1; brake and gas in C2), an analog steering slider bottom right. Swipe the view to look around.
- Keyboard, gamepad, or a Thrustmaster T598 wheel through a small local Python connector, with force feedback.

## On a phone
Open the same link. The page reads the browser's User-Agent and switches to phone mode; `?mobile` and `?desktop` force one or the other. The game always runs in landscape and turns itself if the phone's rotation is locked.
- Press higher on a pedal to push harder. A thumb on the line between clutch and brake presses both.
- The steering slider covers the full 540° each way and centers when released. In the 科目二 yard it is an arc with the wheel and its angle.
- In 科目三, aim the center dot at a part and tap **Use**, or tap the part itself. Tap a mirror to glance at it.
- Slower phones lose a little sharpness to keep the frame rate up.

## Controls (keyboard)
| Key | Action |
|---|---|
| W / S | Throttle / brake |
| A / D | Steer (or drag the steering slider in 科目二) |
| Z / X | Look at the left / right door mirror |
| Space | Handbrake (held on the rally stage) |
| 1–4 (C2 auto) | P / R / N / D |
| C | Camera: cabin → chase → orbit → top-down |
| R | Yard: restart · Rally: back to the last checkpoint (+5 s) |
| Q / E | Indicators |
| T / L | Teaching mode (科目二 practice) / wheel paths |
| Esc / H | Pause / minimal HUD |

### Road test controls

Use F or gamepad X at each inspection point. Drag to look or use the right stick. Aim at a control or cycle with Tab / Shift+Tab or D-pad up/down. Click, press F or press X to operate the highlighted part. Confirm a lighting answer with Enter / B. Use the same key to center the view while driving.

| Action | Keyboard | Standard controller |
|---|---|---|
| Check left / center / right | Z / V / X | D-pad left / R3 / D-pad right |
| Indicators | Q / E | Hold D-pad left or right, then X |
| Ignition / horn | I / J | Focus switch and press X / Back |
| Lights / high beam / hazards | U / Y / G | Focus control and press X |
| Manual clutch / shift | Shift + 1–5, 0 neutral, B reverse | Hold L3 and use LB / RB |
| Adjust seat or mirrors | Arrows and Esc | D-pad and B |

Both tests show the reason for each deduction and the remaining score. Settings lets you move this alert to the lower right. Road assessment follows the supplied practice guide. The game uses simulated check-in, head direction as a proxy for observation, scripted traffic and a training speed profile for C2. A score of 90 passes. You can finish a run after failing.

### Yard scoring

The reverse bay starts in the half of the road farther from the bay, centered on the dashed white control line with both front wheels already across. The full course mirrors that position.

- **Reverse bay** deducts 100 for crossing a boundary with the body, exceeding 210 s, reversing early before both front wheels cross, exiting the wrong way, or abandoning a reverse without parking. A stop over 2 s costs 5 each time, with exceptions for parking inside and waiting beyond the control line.
- **Parallel parking** deducts 10 each time the wheels touch a lane edge or the moving body touches an end or the back of the space. Leaving without the left indicator costs 10. An unsuccessful park followed by pulling forward, or exceeding 90 s, costs 100. A stop over 2 s costs 5 each time after reversing begins, with an exception for parking inside.
- **S-curve** deducts 100 for wheels on a line or a stop over 2 s. In C1, driving in first gear for over 0.5 s after the front axle enters costs 5. Use second gear or higher.
- **Right-angle turn** deducts 100 for wheels on a line, 10 for a missing or wrong indicator, and 10 for leaving it on at the exit. A stop over 2 s costs 5 each time.
- **Hill stop and start** applies in C1 only. Stay within 15 cm of the gold line and 30 cm of the inner right edge. Missing the stop target by over 15 cm costs 10, and over 50 cm costs 100. A right-edge gap over 30 cm costs 10, and over 50 cm costs 100. Moving off without setting the handbrake costs 10. Rolling back over 10 cm costs 5, and over 30 cm costs 100. Taking over 30 s to move off or putting a wheel on a boundary costs 100.

The mock exam ends below 80 points. Repeatable faults can be counted again after 0.3 s clear.

## Run locally
Open `index.html` in Chrome or Edge. For development:
```bash
npm install
npm run build      # bundles main.js → sim.js
npm run sounds     # re-packs assets/audio/*.mp3 → sounds.js
node tests/audio-check.cjs
node tests/rally-physics.cjs
node tests/rally-check.cjs   # eight complete simulated laps
node tests/rules-check.mjs   # yard scoring boundaries, including mirrored layouts
node tests/lesson-check.mjs  # simulated learners follow every lesson, judged by the game's own rules
node tests/lesson-page.cjs   # the same in the real page, including the full course
node tests/steer-arc.cjs     # the steering slider, driven with a real mouse
node tests/mirror-check.cjs  # parks by the edge of the door mirror; creep speeds; the panel's place
node tests/road-judge.mjs   # C1/C2 route and violation cases
node tests/road-check.cjs
node tests/controls-check.cjs
node tests/menu-check.cjs
```
The browser tests use Chrome and playwright-core. Install the latter with `npm install --no-save playwright-core` if needed. `?track=rally&biome=0` opens the first circuit, `&auto` hands it to the autopilot, `&cam=cine` uses roadside cameras, and `&capture` steps the game only through `kemu.tick(dt)`, for frame-exact recording.

Trailer: `trailer/tools/record.cjs` records the shots, `build_footage.py` mixes each shot's engine sound offline, `compose.py [portrait]` writes the HyperFrames composition, then run `npx hyperframes render` in `trailer/`.
Steering-wheel connector (Windows only): `python -m pip install -r requirements.txt`, then run `Start-Wheel.cmd`.

## Credits
- The engine loops are cut from CC0 Freesound recordings by dezoris, TheLittleCrow and ulose2piranha. Engine start, the school car's idle, road, wind and gravel sounds, and the trailer's sound and music, were generated with ElevenLabs for this game. The tyre squeal is "Chrysler LHS tire squeal 02" by audible-edge (Freesound 71737, CC0). See [assets/audio/CREDITS.md](assets/audio/CREDITS.md).
- three.js (MIT), see THREE-LICENSE.txt.
- The car, yard, rally stage and scenery are original, procedurally built models.

This project is a practice aid. Exam rules and dimensions are approximations, not official scoring.

---

## 中文说明

基于 three.js 的网页驾驶模拟器。打开 `index.html` 即可离线运行，无需安装或服务器。

- **科目二训练场：** 倒车入库、侧方停车、曲线行驶、直角转弯、坡道定点停车与起步，带考试评分、实时后视镜和驾驶室视角。
- **科目三** 从绕车检查和模拟灯光开始，在沿海城区完成约 3.4 公里路考。支持键鼠、标准手柄和手机触屏，90 分合格。
- **拉力赛** 有八张独立地图。赤岩峡谷、鸣沙之海、水没森林、红枫谷、霜峰垭口、午夜高架、帆影海岸、樱花岭分别计时。

**在线试玩：** https://xucongliu.github.io/kemu2/ （镜像：https://kemu2.vercel.app）（直接进入拉力赛段：[`?track=rally`](https://xucongliu.github.io/kemu2/?track=rally)；自动驾驶演示：[`?track=rally&auto&cam=cine`](https://xucongliu.github.io/kemu2/?track=rally&auto&cam=cine)）

**预告片：** [横屏 16:9](docs/trailer/kemu2-trailer-16x9.mp4) · [竖屏 9:16](docs/trailer/kemu2-trailer-9x16.mp4)。预告片画面由游戏逐帧录制，再用 HyperFrames 剪辑（见 [`trailer/`](trailer)）。

### 科目二评分

倒车入库从离库位较远的半幅车道起步。车身中心对准白色虚线，两前轮已越线。全场连练使用镜像起点。

- **倒车入库**：车身压线、超过 210 秒、两前轮未越线就倒车、驶错方向、倒库不入，各扣 100 分。中途停车超过 2 秒，每次扣 5 分，库内停稳和越线后等待换倒挡除外。
- **侧方停车**：车轮压车道边线、行驶中车身碰库位两端或后边线，每次扣 10 分。出库未开左灯扣 10 分，停车后车身出线又向前驶出或超过 90 秒扣 100 分。开始倒车后中途停车超过 2 秒每次扣 5 分，库内停稳除外。
- **曲线行驶**：车轮压线或停车超过 2 秒扣 100 分。C1 前轴入弯后用 1 挡行驶超过 0.5 秒扣 5 分，应使用 2 挡或更高挡位。
- **直角转弯**：车轮压线扣 100 分，转弯时未开灯、开错灯或出弯后未关灯各扣 10 分。中途停车超过 2 秒每次扣 5 分。
- **坡道定点停车和起步**：仅 C1 考。车头偏离黄线超过 15 厘米扣 10 分，超过 50 厘米扣 100 分；车身距右侧边线内缘超过 30 厘米扣 10 分，超过 50 厘米扣 100 分。未拉手刹就起步扣 10 分，后溜超过 10 厘米扣 5 分，超过 30 厘米扣 100 分。起步超过 30 秒或车轮压线扣 100 分。

模拟考试低于 80 分即结束。按次扣分的项目，离开违规状态满 0.3 秒后可再次扣分。

## 特色
- 菜单与拉力赛有背景音乐，最后一个分段换成更快的版本，音乐与车辆音量可分别调节。曲目为 Joth 与 MintoDog 的 CC0 作品。科目二、科目三不放音乐，与真实考试一致。
- 主菜单：科目二、科目三、拉力赛、新手教程、设置；驾驶中 Esc 打开暂停菜单；主菜单可切换中文 / English。
- 手机模式：手机或平板打开同一网址自动进入。挡位在上方，左下是可控深浅的踏板（C1 离合、刹车、油门；C2 刹车、油门），右下滑动方向盘，滑动画面转头。`?mobile` / `?desktop` 可强制切换。
- 科目二教学模式：单项练习和全场连练可用。大字提示现在该做什么和对应按键，下一步按米数倒计时；半透明影子车在前面示范，地面彩色车道标出前后轮应走的路线，并按车辆实际位置随时重新规划。模拟考试中不显示。
- 科目二方向盘滑块：沿弧线左右拖动，方向盘同步转动，范围 −540° 到 +540°，并显示角度。可停在任意角度过 S 弯，松开自动回正。按住 Shift 拖动更精细（仅 C2，C1 中 Shift 是离合），拖动时滚轮每格 5°。教学模式下用标记指出目标角度。可在设置中关闭。
- 科目二真实车门后视镜（电脑版）：左右车门外装有实体后视镜，镜面实时成像。倒车入库时，左后视镜下沿与白色控制线对齐，即可打满方向。对应默认座椅位置，调整座椅后对齐点会变，和真车一样。按 Z / X 看左镜 / 右镜。
- 科目二怠速车速滑块（电脑版，左下角）：设定挂挡后不踩油门、离合抬起时的车速，1–6 km/h，默认 4.6。倒车入库建议 1.5–2.5 km/h，双击恢复默认。
- 科目二的当前任务和扣分原因显示在画面中间偏上。
- 车轮轨迹：按现在的方向画出四个车轮将要走的路线，科目二和科目三都可用。
- 新手教程十步：视角、挂挡、起步、转向、停车、转向灯、倒车、驻车。
- 悬挂可调：弹簧刚度（1.0–3.5 Hz）与阻尼（0.20–1.00），预设舒适、标准、运动、赛道。
- 驾驶室视角配三面实时后视镜，另有跟车与俯视视角，支持昼夜切换与车灯。
- 拉力赛车约 300 马力、四轮驱动，0–100 km/h 约 4 秒。采用单轨车辆模型，模拟载荷转移、轮胎侧偏与摩擦圆。各路面抓地不同（柏油 1.0、湿地 0.74、砂石 0.62、积雪 0.36），带手刹，以及 5 挡自动或序列式变速箱。
- 领航员用中文或英文播报每个弯道，按车速和抓地力提前提醒，画面上同步显示路书图标。路书直接由赛道曲率生成。中文语音为东北话，撞车、冲出赛道、落后幽灵车时还会念叨几句。英文语音尚未录制，仅显示图标和文字。
- 3-2-1 倒计时起步（抢跑罚 5 秒），每个赛段设金、银、铜牌成绩，并可与自己最佳成绩的幽灵车比赛，实时显示差距。
- 发动机声取自真实汽车录音，截成 16 段不同转速的循环，按转速和油门混合。拉力赛车另有涡轮哨音、泄压阀、排气回火和齿轮啸叫。还有各路面胎噪、碎石打底盘声、风噪与轮胎尖叫。
- 降雨、飘雪、落叶，柏油路面上留胎印。
- 支持键盘、手柄，以及经本机 Python 连接器接入的图马思特 T598 方向盘（含力反馈）。

## 键盘操作
| 按键 | 功能 |
|---|---|
| W / S | 油门 / 制动 |
| A / D | 转向（科目二也可拖动方向盘滑块） |
| Z / X | 看左 / 右车门后视镜 |
| 空格 | 手刹（拉力赛段为按住生效） |
| 1–4（C2 自动挡） | P / R / N / D |
| C | 切换视角：驾驶室 → 追车 → 环绕 → 俯视 |
| R | 训练场：重练 · 拉力：回到上一检查点（罚时 5 秒） |
| Q / E | 转向灯 |
| T / L | 教学模式（科目二练习） / 车轮轨迹 |
| Esc / H | 暂停 / 精简界面 |

科目三按 F 确认绕车检查。鼠标拖动环视，点击高亮部件，也可按 Tab 切换后按 F 操作。手柄右杆环视，十字键上下选择，X 操作。完整说明见 [使用说明.md](使用说明.md)。

## 本地开发

- `node tests/rules-check.mjs` 检查科目二各项扣分阈值及镜像场地。
- `node tests/lesson-check.mjs` 检查模拟学员跟随教学后的得分。

用 Chrome 或 Edge 打开 `index.html`。修改源码后运行 `npm install`、`npm run build`。修改音频后运行 `npm run sounds`。

## 致谢
- 发动机循环取自 dezoris、TheLittleCrow 与 ulose2piranha 的 Freesound CC0 录音。启动声、教练车怠速、路面、风声与碎石音效，以及预告片的音效与配乐，由 ElevenLabs 为本游戏生成。轮胎尖叫取自 audible-edge 的 Freesound 71737（CC0）。
- three.js（MIT 许可）。
- 车辆、训练场、拉力赛段与场景均为原创程序化模型。

本项目仅作练习辅助，考试规则与尺寸为近似值，不代表正式评判标准。
