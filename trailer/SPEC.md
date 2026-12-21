# Kemu2 trailer: spec

GOAL: a viewer who knows 科目二 laughs at the turn from parking practice to a flat-out rally, and wants to try the stage in their browser.
OUTPUT: HyperFrames. 1920×1080 and 1080×1920, both at 30 fps. `tools/compose.py [portrait]` writes `index.html` for either frame.
TIME: 33.5 s × 30 = 1005 frames. The music is 160 bpm: 0.375 s a beat and 1.5 s a bar. Its drop sits on the 6.0 s cut (the file is trimmed to start at 6.4 s), so every cut after that lands on a bar. The final hit at 29.68 s is when the car crosses the finish line.
LOOK: the game's own materials and nothing else.
- Gate banner: a flat colour field with two white rules at 28 % opacity, 5 px thick, 9 px inside the top and bottom edges. Type is white. Colours: START/FINISH #8f1d21, spring #4f7d2b, summer #2c6f9c, autumn #b55d1c, winter #486c90.
- HUD panel: rgba(18,28,41,.94), 14 px radius, a 1 px border of white at 9 %, and the amber accent #ffb75c.
- Exam slip: paper #f3efe6, ink #1b1f24, a red seal #d23a2a with a 9 px border, rotated −9°.
- Type: Chinese is Noto Sans SC at 900 (a subset in assets/fonts). English is Inter 700, uppercase, with 0.14 em tracking. Reading text is at least 28 px.
OBJECTS: the cabin with its mirrors and the parking bay lines; the 100分 seal; the season gates; the minimap loop in the four zone colours; the START · FINISH gate.
MOTION:
- Banners drop in: yPercent −120 → 0 over 0.34 s, power3.out.
- Panels slide 26–60 px over 0.3–0.36 s, power3.out.
- The seal hits in 0.13 s on power4.in (scale 2.6 → 1, rotation −24° → −9°), then settles from 1.06 in 0.14 s.
- The map draws at a constant rate over 1.45 s. Cuts are hard.
SHOTS (trailer seconds, trim into the clip in brackets):
- 0–4.6 yard: the cabin reversing, with the mirrors showing the bay. In 9:16 it is a front view of the car backing in. "科目二 · 倒车入库" from 0.25 s; the seal lands at 3.0 s. Sound: idle in reverse.
- 4.6–6.0 exam slip: "考过了。Passed." with the seal. Sound: the game's engine start at 4.62 s and a rev at 5.2 s.
- 6.0–9.0 cabin at 80–100 km/h on spring asphalt, with the red banner "那就去跑拉力。So go rally." The music drops here.
- 9.0–10.5 spring chase.
- 10.5–13.5 lakeside roadside camera in rain (0.2).
- 13.5–15.0 rain chase through the autumn gate (1.8).
- 15.0–18.0 gravel chase.
- 18.0–19.5 forest roadside camera (0.5).
- 19.5–22.5 snow at night with headlights.
- 22.5–24.0 snowy pass roadside camera (0.5).
- 24.0–27.0 high camera over a hairpin. The map panel draws the 8.19 km loop, the counter runs 0 → 8.19 and "8.19 公里 · 四季 · 四种路面" appears.
- 27.0–33.5 roadside camera at the finish (1.95): the car passes and crosses the finish line at 29.68 s, then the end banner "iKun驾校 · Kemu2" and the play-URL pill.
- Season banners: one per zone, each on that zone's first shot.
BANNED: dark voids, glow, gradients, fading everything in, corner-docked logo, dimmed footage under titles, a voice-over, anything the game itself does not show.
QA: check frames 1.5, 3.6, 5.3, 7.2, 9.8, 12, 14.9, 16.5, 20.5, 25.2, 26.8, 30.6 and 33.25 in both frames. Captions must not cover the car. Banners must sit in the sky band. The end block must not hide the car once it has passed the finish line.
