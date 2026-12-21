# iKun驾校 · Kemu2 — 科目二驾驶模拟 & 四季拉力赛段

**English** · [中文](#中文说明)

A browser driving simulator built with three.js. It runs entirely offline from `index.html`, with no install and no server. It has two parts:

- **科目二 driving-test yard:** practise China's "Subject 2" parking and manoeuvring exam (reverse parking, parallel parking, S-curve, right-angle turn, hill start) with exam scoring, live mirrors and a first-person cabin.
- **Four-season rally stage (new):** an 8.2 km closed loop through four seasons and four surfaces: spring asphalt, rainy lakeside tarmac, autumn forest gravel, and a snowy mountain pass with hairpins. It has split times, a best time, checkpoints and a minimap.

**Play online:** https://xucongliu.github.io/kemu2/ (mirror: https://kemu2.vercel.app) — rally stage directly: [`?track=rally`](https://xucongliu.github.io/kemu2/?track=rally), autopilot demo: [`?track=rally&auto&cam=cine`](https://xucongliu.github.io/kemu2/?track=rally&auto&cam=cine)

**Trailer:** [16:9](docs/trailer/kemu2-trailer-16x9.mp4) · [9:16](docs/trailer/kemu2-trailer-9x16.mp4). It was made with HyperFrames from frames the game recorded itself (see [`trailer/`](trailer)).

![Autumn gravel on the rally stage](docs/screenshots/rally-zone2.png)

## Features
- Main menu with 科目二, Rally, Beginner tutorial and Settings, a pause menu, and a Chinese / English switch on the menu page.
- A ten-step beginner tutorial: camera, gears, moving off, steering, stopping, indicators, reversing and parking.
- Adjustable suspension: spring stiffness (1.0–3.5 Hz) and damping (0.20–1.00), with Comfort, Standard, Sport and Track presets.
- Cabin view with three real-time mirrors, a chase camera and a top-down view. Day/night with headlights.
- Single-track vehicle model on the rally stage with weight transfer, tyre slip and a friction circle. Grip changes per surface (asphalt 1.0, wet 0.74, gravel 0.62, snow 0.36). Includes a handbrake and a 5-speed auto or sequential box.
- Layered engine sound mixed by rpm and throttle from ElevenLabs takes made for this game, plus surface-specific tyre noise, gravel chips, wind and tyre squeal.
- Rain, snowfall and falling leaves. Tyre marks on tarmac.
- Keyboard, gamepad, or a Thrustmaster T598 wheel through a small local Python connector, with force feedback.

## Controls (keyboard)
| Key | Action |
|---|---|
| W / S | Throttle / brake |
| A / D | Steer |
| Space | Handbrake (held on the rally stage) |
| 1–4 (C2 auto) | P / R / N / D |
| C | Camera: cabin → chase → top-down |
| R | Yard: restart · Rally: back to the last checkpoint (+5 s) |
| Q / E | Indicators |
| Esc / H | Pause / minimal HUD |

Pick **拉力赛段 8 km** in the top-left selector to drive the rally stage.

## Run locally
Open `index.html` in Chrome or Edge. For development:
```bash
npm install
npm run build      # bundles main.js → sim.js
npm run sounds     # re-packs assets/audio/*.mp3 → sounds.js
node tests/audio-check.cjs
node tests/rally-physics.cjs
node tests/rally-check.cjs   # autopilot drives the full stage in simulated time
```
URL options: `?track=rally` opens the stage, `&auto` hands it to the autopilot, `&cam=cine` uses roadside cameras, and `&capture` steps the game only through `kemu.tick(dt)`, for frame-exact recording.

Trailer: `trailer/tools/record.cjs` records the shots, `build_footage.py` mixes each shot's engine sound offline, `compose.py [portrait]` writes the HyperFrames composition, then run `npx hyperframes render` in `trailer/`.
Steering-wheel connector (Windows only): `python -m pip install -r requirements.txt`, then run `Start-Wheel.cmd`.

## Credits
- Engine, road, wind and gravel sounds, and the trailer's music, were generated with ElevenLabs for this game. The tyre squeal is "Chrysler LHS tire squeal 02" by audible-edge (Freesound 71737, CC0). See [assets/audio/CREDITS.md](assets/audio/CREDITS.md).
- three.js (MIT), see THREE-LICENSE.txt.
- The car, yard, rally stage and scenery are original, procedurally built models.

This project is a practice aid. Exam rules and dimensions are approximations, not official scoring.

---

## 中文说明

基于 three.js 的网页驾驶模拟器。打开 `index.html` 即可离线运行，无需安装或服务器。包含两部分：

- **科目二训练场：** 倒车入库、侧方停车、曲线行驶、直角转弯、坡道定点停车与起步，带考试评分、实时后视镜和驾驶室视角。
- **四季拉力赛段（新增）：** 8.2 公里闭合赛道，依次穿过四季与四种路面：春 · 花谷柏油、夏 · 湖畔湿滑柏油、秋 · 林间砂石、冬 · 雪岭垭口发卡弯。带分段计时、最佳成绩、检查点和小地图。

**在线试玩：** https://xucongliu.github.io/kemu2/ （镜像：https://kemu2.vercel.app）（直接进入拉力赛段：[`?track=rally`](https://xucongliu.github.io/kemu2/?track=rally)；自动驾驶演示：[`?track=rally&auto&cam=cine`](https://xucongliu.github.io/kemu2/?track=rally&auto&cam=cine)）

**预告片：** [横屏 16:9](docs/trailer/kemu2-trailer-16x9.mp4) · [竖屏 9:16](docs/trailer/kemu2-trailer-9x16.mp4)。预告片画面由游戏逐帧录制，再用 HyperFrames 剪辑（见 [`trailer/`](trailer)）。

## 特色
- 主菜单：科目二、拉力赛、新手教程、设置；驾驶中 Esc 打开暂停菜单；主菜单可切换中文 / English。
- 新手教程十步：视角、挂挡、起步、转向、停车、转向灯、倒车、驻车。
- 悬挂可调：弹簧刚度（1.0–3.5 Hz）与阻尼（0.20–1.00），预设舒适、标准、运动、赛道。
- 驾驶室视角配三面实时后视镜，另有跟车与俯视视角，支持昼夜切换与车灯。
- 拉力赛段采用单轨车辆模型，模拟载荷转移、轮胎侧偏与摩擦圆。各路面抓地不同（柏油 1.0、湿地 0.74、砂石 0.62、积雪 0.36），带手刹，以及 5 挡自动或序列式变速箱。
- 发动机声由为本游戏生成的 ElevenLabs 素材按转速和油门分层混音。另有各路面胎噪、碎石打底盘声、风噪与轮胎尖叫。
- 降雨、飘雪、落叶，柏油路面上留胎印。
- 支持键盘、手柄，以及经本机 Python 连接器接入的图马思特 T598 方向盘（含力反馈）。

## 键盘操作
| 按键 | 功能 |
|---|---|
| W / S | 油门 / 制动 |
| A / D | 转向 |
| 空格 | 手刹（拉力赛段为按住生效） |
| 1–4（C2 自动挡） | P / R / N / D |
| C | 切换视角：驾驶室 → 跟车 → 俯视 |
| R | 训练场：重练 · 拉力：回到上一检查点（罚时 5 秒） |
| Q / E | 转向灯 |
| Esc / H | 暂停 / 精简界面 |

左上角选择 **拉力赛段 8 km** 进入拉力赛道。完整说明见 [使用说明.md](使用说明.md)。

## 本地开发
用 Chrome 或 Edge 打开 `index.html`。修改源码后运行 `npm install`、`npm run build`。修改音频后运行 `npm run sounds`。

## 致谢
- 发动机、路面、风声与碎石音效，以及预告片配乐，由 ElevenLabs 为本游戏生成。轮胎尖叫取自 audible-edge 的 Freesound 71737（CC0）。
- three.js（MIT 许可）。
- 车辆、训练场、拉力赛段与场景均为原创程序化模型。

本项目仅作练习辅助，考试规则与尺寸为近似值，不代表正式评判标准。
