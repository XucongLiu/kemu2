# Kemu2 trailer: spec

GOAL: a viewer who knows 科目二 laughs at the turn from parking practice to a flat-out rally, and wants to try the stage in their browser.
OUTPUT: HyperFrames. 1920×1080 and 1080×1920, both at 30 fps. `tools/compose.py [portrait]` writes `index.html` for either frame.
TIME: 33.5 s × 30 = 1005 frames. The music is 160 bpm: 0.375 s a beat and 1.5 s a bar. Its drop sits on the 6.0 s cut (the file is trimmed to start at 6.4 s), so every cut after that lands on a bar. The final hit at 29.68 s is when the car crosses the finish line.
LOOK: the game's own materials and nothing else.
- Gate banner: a flat colour field with two white rules at 28 % opacity, 5 px thick, 9 px inside the top and bottom edges. Type is white. Colours: START/FINISH #c03914, Blossom Ridge #bf4e73, Sailboat Coast #2c6f9c, Redrock Canyon #b84816, Frostpeak Pass #486c90.
- HUD panel: rgba(18,28,41,.94), 14 px radius, a 1 px border of white at 9 %, and the amber accent #ff955d.
- Exam slip: paper #f3efe6, ink #1b1f24, a red seal #d23a2a with a 9 px border, rotated −9°.
- Type: Chinese is Noto Sans SC at 900 (a subset in assets/fonts). English is Inter 700, uppercase, with 0.14 em tracking. Reading text is at least 28 px.
OBJECTS: the cabin with its mirrors and the parking bay lines; the 100分 seal; biome titles; the minimap loop in the four zone colours; the START · FINISH gate.
MOTION:
- Banners drop in: yPercent −120 → 0 over 0.34 s, power3.out.
- Panels slide 26–60 px over 0.3–0.36 s, power3.out.
- The seal hits in 0.13 s on power4.in (scale 2.6 → 1, rotation −24° → −9°), then settles from 1.06 in 0.14 s.
- The map draws at a constant rate over 1.45 s. Cuts are hard.
SHOTS (trailer seconds, trim into the clip in brackets):
- 0–4.6 yard: the cabin reversing, with the mirrors showing the bay. In 9:16 it is a front view of the car backing in. "科目二 · 倒车入库" from 0.25 s; the seal lands at 3.0 s. Sound: idle in reverse.
- 4.6–6.0 exam slip: "考过了。Passed." with the seal. Sound: the game's engine start at 4.62 s and a rev at 5.2 s.
- 6.0–10.5 switches from cockpit to chase on Blossom Ridge as the music drops.
- 10.5–13.5 cuts to a roadside view of Sailboat Coast.
- 13.5–15.0 follows the car in rain on Midnight Skyway.
- 15.0–18.0 cuts to Redrock Canyon gravel.
- 18.0–19.5 passes a roadside camera in Sunken Grove.
- 19.5–22.5 follows the car on Frostpeak Pass.
- 22.5–24.0 switches to Singing Dunes.
- 24.0–27.0 looks down over Crimson Valley. The panel draws its 6.35 km circuit and announces eight maps and four road surfaces.
- 27.0–33.5 tracks the car from the finish. The crossing lands at 29.68 s and the end card shows iKun and the play URL.

See REVIEW.md for validation and rebuild instructions.
