"""Writes the trailer's HyperFrames files from one shot table.

index.html is the 16:9 cut, or the 9:16 cut with 'portrait'; both use the same overlay scenes in
compositions/, which lay themselves out with container queries, so one file serves both frames. Also subsets the
Chinese display font to the characters the trailer uses.

  python -I trailer/tools/compose.py [portrait]

Re-running overwrites hand edits to these files; change the tables here instead.
"""
import json, math, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FPS = 30
TOTAL = 33.5
MUSIC_IN = 6.4      # the music's drum drop (12.40 s in the file) lands on the cut at 6.0 s
FINAL_HIT = 29.68   # the music's last hit (36.08 s in the file): the car crosses the finish line
URL = 'xucongliu.github.io/kemu2'

# shot, start, end, trim into the clip, engine volume. Cuts sit on the music's bars (1.5 s).
SHOTS = [
    ('yard', 0.0, 4.6, 0.0, 0.8),
    ('springcab', 6.0, 9.0, 0.0, 0.4),
    ('spring', 9.0, 10.5, .3, 0.4),
    ('lake', 10.5, 13.5, .2, 0.4),
    ('rain', 13.5, 15.0, 1.8, 0.4),      # crosses into the autumn gravel at 3.23 s
    ('gravel', 15.0, 18.0, 0.0, 0.44),
    ('forest', 18.0, 19.5, .5, 0.4),
    ('snow', 19.5, 22.5, 0.0, 0.4),
    ('pass', 22.5, 24.0, .5, 0.4),
    ('hairpin', 24.0, 27.0, .2, 0.32),
    ('finale', 27.0, TOTAL, 1.95, 0.36),  # crosses the finish line at 4.63 s -> FINAL_HIT
]
ZONES = [  # scene id, start, end, banner colour, title, subtitle (the game's gate banners)
    ('zone-spring', 9.0, 10.5, '#4f7d2b', '春 · 花谷柏油', 'Spring · valley asphalt'),
    ('zone-summer', 10.5, 13.5, '#2c6f9c', '夏 · 湖畔雨路', 'Summer · rain by the lake'),
    ('zone-autumn', 15.0, 18.0, '#b55d1c', '秋 · 林间砂石', 'Autumn · forest gravel'),
    ('zone-winter', 19.5, 22.5, '#486c90', '冬 · 雪岭夜路', 'Winter · snowy pass at night'),
]
SCENES = [('yard', 0.0, 4.6), ('passed', 4.6, 6.0), ('go', 6.0, 8.7)] + [z[:3] for z in ZONES] + [
    ('map', 24.0, 27.0), ('end', FINAL_HIT, TOTAL)]

FONT = 'Noto Sans SC Kemu'
FACE = f"""@font-face {{ font-family: "{FONT}"; src: url("assets/fonts/noto-sans-sc-kemu.woff2") format("woff2"); font-weight: 100 900; }}"""
BADGE = 'M0 26L14 3l6 10-4 6-2-4-7 11zm12 0L27 1l13 25H24l-3-6h9l-3-6-8 12z'

# Shared look: the game's gate banners (flat colour, two 28% white rules, white bold type), its HUD
# panels (#121c29, 14 px radius, amber #ffb75c) and the exam slip (paper, ink, red seal).
BASE = f"""{FACE}
    #root {{ position: absolute; inset: 0; container-type: size; font-family: "{FONT}", Inter, sans-serif; color: #fff; }}
    .row {{ position: absolute; left: 0; right: 0; display: flex; justify-content: center; }}
    .banner {{ position: relative; padding: 26px 56px 24px; text-align: center; }}
    .banner::before, .banner::after {{ content: ""; position: absolute; left: 0; right: 0; height: 5px; background: rgba(255,255,255,.28); }}
    .banner::before {{ top: 9px; }} .banner::after {{ bottom: 9px; }}
    .zh {{ font-weight: 900; letter-spacing: .04em; line-height: 1.15; }}
    .en {{ font-family: Inter, sans-serif; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; line-height: 1.3; }}
    .panel {{ background: rgba(18,28,41,.94); border: 1px solid rgba(255,255,255,.09); border-radius: 14px; box-shadow: 0 10px 30px rgba(0,0,0,.35); }}
    .seal {{ border: 9px solid #d23a2a; border-radius: 10px; color: #d23a2a; padding: 10px 26px 12px; text-align: center; background: rgba(255,250,240,.06); }}
    .seal .score {{ font-weight: 900; font-size: 112px; line-height: 1; letter-spacing: -.02em; }}
    .seal .score span {{ font-size: 52px; margin-left: 6px; }}
    .seal .pass {{ font-weight: 900; font-size: 34px; letter-spacing: .3em; margin-top: 4px; }}"""


def scene(sid, dur, style, body, script):
    return f"""<template>
  <style>
    {BASE}
{style}
  </style>
  <div id="root" data-composition-id="{sid}">
{body}
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
{script}
    window.__timelines["{sid}"] = tl;
  </script>
</template>
"""


def drop(sel, at, dist='-120%'):
    """A banner drops into place like a gate's banner: from above the frame, hard stop."""
    return f'    tl.fromTo("{sel}", {{ yPercent: {dist[:-1]} }}, {{ yPercent: 0, duration: 0.34, ease: "power3.out" }}, {at});'


def yard():
    style = """    #yard-row { top: 25%; }
    #yard-panel { padding: 22px 40px 20px; text-align: center; }
    #yard-zh { font-size: 60px; } #yard-en { font-size: 28px; color: #ffb75c; margin-top: 6px; }
    #seal-row { top: 46%; justify-content: flex-end; padding-right: 17%; }
    @container (orientation: portrait) {
      #yard-row { top: 13%; } #yard-zh { font-size: 64px; }
      #seal-row { top: 52%; justify-content: center; padding-right: 0; }
    }"""
    body = """    <div class="row" id="yard-row">
      <div id="yard-panel" class="clip panel" data-start="0.25" data-duration="4.35">
        <div class="zh" id="yard-zh">科目二 · 倒车入库</div>
        <div class="en" id="yard-en">China's driving test · reverse parking</div>
      </div>
    </div>
    <div class="row" id="seal-row">
      <div id="yard-seal" class="clip seal" data-start="3.0" data-duration="1.6">
        <div class="score">100<span>分</span></div>
        <div class="pass">合格 PASS</div>
      </div>
    </div>"""
    script = """    tl.fromTo("#yard-panel", { y: -26, clipPath: "inset(0 0 100% 0)" }, { y: 0, clipPath: "inset(0 0 0% 0)", duration: 0.36, ease: "power3.out" }, 0.25);
    tl.fromTo("#yard-seal", { scale: 2.6, rotation: -24, opacity: 0 }, { scale: 1, rotation: -9, opacity: 1, duration: 0.13, ease: "power4.in" }, 3.0);
    tl.fromTo("#yard-seal", { scale: 1.06 }, { scale: 1, duration: 0.14, ease: "power2.out", immediateRender: false }, 3.13);"""
    return scene('yard', 4.6, style, body, script)


def passed():
    style = """    #passed-paper { position: absolute; inset: 0; background: #f3efe6; color: #1b1f24; display: flex; flex-direction: column; justify-content: center; padding: 0 14%; }
    #passed-head { display: flex; justify-content: space-between; align-items: baseline; font-weight: 700; font-size: 30px; color: #4a4f57; }
    #passed-head .en { font-size: 28px; }
    .rule { height: 3px; background: #1b1f24; margin: 22px 0; }
    #passed-main { display: flex; align-items: center; justify-content: space-between; }
    #passed-zh { font-size: 210px; font-weight: 900; letter-spacing: .02em; line-height: 1; }
    #passed-en { font-family: Inter, sans-serif; font-weight: 900; font-size: 64px; margin-top: 18px; }
    #passed-seal { transform-origin: 50% 50%; }
    @container (orientation: portrait) {
      #passed-paper { padding: 0 8%; }
      #passed-head { flex-direction: column; gap: 6px; }
      #passed-main { flex-direction: column; align-items: flex-start; gap: 40px; }
      #passed-zh { font-size: 190px; }
    }"""
    body = """    <div id="passed-paper" class="clip" data-start="0" data-duration="1.4">
      <div id="passed-head"><span>科目二 · 成绩</span><span class="en">Test result</span></div>
      <div class="rule"></div>
      <div id="passed-main">
        <div>
          <div id="passed-zh">考过了。</div>
          <div id="passed-en">Passed.</div>
        </div>
        <div id="passed-seal" class="seal"><div class="score">100<span>分</span></div><div class="pass">合格 PASS</div></div>
      </div>
      <div class="rule"></div>
    </div>"""
    script = """    tl.fromTo("#passed-zh", { scale: 0.94, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.2, ease: "power3.out" }, 0.04);
    tl.fromTo("#passed-en", { x: -30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.22, ease: "power3.out" }, 0.18);
    tl.fromTo("#passed-seal", { rotation: -9 }, { rotation: -9, duration: 0.01 }, 0);"""
    return scene('passed', 1.4, style, body, script)


def go():
    style = """    #go-row { top: 23%; }
    #go-banner { background: #8f1d21; }
    #go-zh { font-size: 92px; } #go-en { font-size: 30px; margin-top: 4px; }
    @container (orientation: portrait) { #go-row { top: 24%; } #go-zh { font-size: 84px; } }"""
    body = """    <div class="row" id="go-row">
      <div id="go-banner" class="clip banner" data-start="0.05" data-duration="2.65">
        <div class="zh" id="go-zh">那就去跑拉力。</div>
        <div class="en" id="go-en">So go rally.</div>
      </div>
    </div>"""
    return scene('go', 2.7, style, body, drop('#go-banner', 0.05))


def zone(sid, start, end, colour, title, sub):
    style = f"""    #{sid}-row {{ top: 7%; }}
    #{sid}-banner {{ background: {colour}; }}
    #{sid}-zh {{ font-size: 70px; }} #{sid}-en {{ font-size: 28px; margin-top: 4px; }}
    @container (orientation: portrait) {{ #{sid}-row {{ top: 11%; }} }}"""
    body = f"""    <div class="row" id="{sid}-row">
      <div id="{sid}-banner" class="clip banner" data-start="0.04" data-duration="{end - start - .04:.2f}">
        <div class="zh" id="{sid}-zh">{title}</div>
        <div class="en" id="{sid}-en">{sub}</div>
      </div>
    </div>"""
    return scene(sid, end - start, style, body, drop(f'#{sid}-banner', 0.04))


def track_paths():
    data = json.loads((ROOT / 'tools' / 'track.json').read_text())
    pts, starts, L = data['pts'], data['zoneStarts'], data['length']
    xs, zs = [p[0] for p in pts], [p[1] for p in pts]
    pad = 40
    minx, minz, w, h = min(xs) - pad, min(zs) - pad, max(xs) - min(xs) + 2 * pad, max(zs) - min(zs) + 2 * pad
    paths = []
    for z in range(4):
        a, b = starts[z], starts[z + 1] if z < 3 else L
        seg = [p for p in pts if a <= p[2] <= b]
        if z == 3:
            seg.append(pts[0])  # close the loop at the start line
        d = 'M' + ' L'.join(f'{p[0] - minx:.1f} {p[1] - minz:.1f}' for p in seg)
        length = sum(math.hypot(seg[i + 1][0] - seg[i][0], seg[i + 1][1] - seg[i][1]) for i in range(len(seg) - 1))
        paths.append((d, length))
    start = (pts[0][0] - minx, pts[0][1] - minz)
    return f'0 0 {w:.0f} {h:.0f}', paths, start


def map_scene():
    view, paths, start = track_paths()
    colours = ['#9fd36a', '#5fb3e6', '#f0a040', '#e8f2ff']
    total = sum(l for _, l in paths)
    lines = []
    t = 0.25
    script = ['    tl.fromTo("#map-panel", { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.3, ease: "power3.out" }, 0);']
    for i, ((d, l), c) in enumerate(zip(paths, colours)):
        lines.append(f'          <path id="map-z{i}" d="{d}" stroke="{c}" stroke-dasharray="{l:.0f}" stroke-dashoffset="{l:.0f}"/>')
        dur = 1.45 * l / total
        script.append(f'    tl.fromTo("#map-z{i}", {{ strokeDashoffset: {l:.0f} }}, {{ strokeDashoffset: 0, duration: {dur:.3f}, ease: "none" }}, {t:.3f});')
        t += dur
    script.append(f"""    const km = {{ v: 0 }};
    tl.fromTo(km, {{ v: 0 }}, {{ v: 8.19, duration: {t - .25:.3f}, ease: "none", onUpdate: () => {{ document.querySelector("#map-km-n").textContent = km.v.toFixed(2); }} }}, 0.25);
    tl.fromTo("#map-facts", {{ y: 24, opacity: 0 }}, {{ y: 0, opacity: 1, duration: 0.3, ease: "power3.out" }}, 0.3);""")
    style = """    #map-panel { position: absolute; left: 4%; top: 7%; width: 40%; height: 86%; padding: 30px 36px; display: flex; flex-direction: column; }
    #map-svg { flex: 1; width: 100%; min-height: 0; }
    #map-svg path { fill: none; stroke-width: 26; stroke-linecap: round; stroke-linejoin: round; }
    #map-km { font-family: Inter, sans-serif; font-weight: 900; font-size: 96px; line-height: 1; margin-top: 14px; font-variant-numeric: tabular-nums; }
    #map-km span { font-size: 40px; color: #ffb75c; margin-left: 10px; }
    #map-facts { white-space: nowrap; }
    #map-facts .zh { font-size: 40px; margin-top: 14px; }
    #map-facts .en { font-size: 28px; letter-spacing: .08em; color: #ffb75c; margin-top: 6px; }
    @container (orientation: portrait) { #map-panel { left: 6%; top: 10%; width: 88%; height: 66%; } #map-facts .zh { font-size: 46px; } }"""
    body = f"""    <div id="map-panel" class="clip panel" data-start="0" data-duration="3">
      <svg id="map-svg" viewBox="{view}" preserveAspectRatio="xMidYMid meet">
{chr(10).join(lines)}
        <circle cx="{start[0]:.1f}" cy="{start[1]:.1f}" r="30" fill="#ffffff"/>
      </svg>
      <div id="map-km"><b id="map-km-n">0.00</b><span>km</span></div>
      <div id="map-facts">
        <div class="zh">8.19 公里 · 四季 · 四种路面</div>
        <div class="en">8.19 km · 4 seasons · 4 surfaces</div>
      </div>
    </div>"""
    return scene('map', 3.0, style, body, '\n'.join(script))


def end():
    style = f"""    #end-block {{ position: absolute; left: 6%; bottom: 11%; display: flex; flex-direction: column; align-items: flex-start; gap: 18px; }}
    #end-banner {{ background: #8f1d21; text-align: left; padding: 30px 52px 28px; }}
    #end-title {{ display: flex; align-items: center; gap: 22px; font-size: 80px; }}
    #end-title svg {{ width: 84px; height: 63px; fill: #ffb75c; }}
    #end-sub {{ font-size: 36px; font-weight: 700; margin-top: 10px; }}
    #end-en {{ font-size: 28px; margin-top: 6px; }}
    #end-pill {{ padding: 18px 30px; display: flex; flex-direction: column; gap: 4px; }}
    #end-play {{ font-size: 32px; font-weight: 700; }}
    #end-url {{ font-family: Inter, sans-serif; font-weight: 700; font-size: 34px; color: #ffb75c; }}
    @container (orientation: portrait) {{
      #end-block {{ left: 6%; right: 6%; bottom: 20%; align-items: stretch; }}
      #end-title {{ font-size: 66px; }}
    }}"""
    body = f"""    <div id="end-block">
      <div id="end-banner" class="clip banner" data-start="0" data-duration="{TOTAL - FINAL_HIT:.2f}">
        <div class="zh" id="end-title"><svg viewBox="0 0 40 30"><path d="{BADGE}"/></svg>iKun驾校 · Kemu2</div>
        <div id="end-sub">科目二练车 + 四季拉力赛段</div>
        <div class="en" id="end-en">Driving-test practice + a four-season rally</div>
      </div>
      <div id="end-pill" class="clip panel" data-start="0.45" data-duration="{TOTAL - FINAL_HIT - .45:.2f}">
        <div id="end-play">浏览器直接玩 · Play free in your browser</div>
        <div id="end-url" data-var-text="url">{URL}</div>
      </div>
    </div>"""
    script = """    tl.fromTo("#end-banner", { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.3, ease: "power3.out" }, 0);
    tl.fromTo("#end-pill", { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: "power3.out" }, 0.45);"""
    return scene('end', TOTAL - FINAL_HIT, style, body, script)


def root(tall):
    w, h = (1080, 1920) if tall else (1920, 1080)
    folder = 'portrait' if tall else 'landscape'
    cid = 'trailer-tall' if tall else 'trailer'
    media = []
    z = 1
    for shot, a, b, trim, vol in SHOTS:
        src = 'yardtall' if tall and shot == 'yard' else shot
        media.append(f'''      <video id="v-{shot}" class="clip shot" src="assets/footage/{folder}/{src}.mp4" data-start="{a}" data-duration="{b - a:.2f}" data-media-start="{trim}" data-track-index="0" data-volume="{vol}" playsinline data-has-audio="true" style="z-index: {z}"></video>''')
        z += 1
    hosts = []
    for sid, a, b in SCENES:
        hosts.append(f'''      <div id="{sid}" data-composition-id="{sid}" data-composition-src="compositions/{sid}.html" data-start="{a}" data-duration="{b - a:.2f}" data-track-index="1" data-track-kind="graphics" data-width="{w}" data-height="{h}" style="z-index: 50"></div>''')
    return f"""<!doctype html>
<html lang="zh-CN" data-composition-variables='[{{"id":"url","type":"string","label":"Play URL","default":"{URL}"}}]'>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={w}, height={h}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ margin: 0; width: {w}px; height: {h}px; overflow: hidden; background: #121c29; }}
      #root {{ position: relative; width: 100%; height: 100%; }}
      .shot {{ position: absolute; left: 0; top: 0; width: {w}px; height: {h}px; object-fit: cover; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="{cid}" data-start="0" data-duration="{TOTAL}" data-width="{w}" data-height="{h}" data-fps="{FPS}">
      <!-- Footage: the game recorded frame by frame; each clip carries the game's own engine and road sound. -->
{chr(10).join(media)}
      <!-- Overlays: the game's gate banners and HUD panels, the exam slip. -->
{chr(10).join(hosts)}
      <!-- Sound: ElevenLabs music bed (its drop on the 6.0 s cut), the game's engine start and a rev on the game's own layers. -->
      <audio id="music" class="clip" src="assets/audio/music.mp3" data-start="0" data-duration="{TOTAL}" data-media-start="{MUSIC_IN}" data-track-index="2" data-volume="0.68" data-fade-out="1.2"></audio>
      <audio id="ignition" class="clip" src="assets/audio/start.mp3" data-start="4.62" data-duration="1.4" data-track-index="3" data-volume="0.75" data-fade-out="0.3"></audio>
      <audio id="rev" class="clip" src="assets/audio/rev.wav" data-start="5.2" data-duration="0.95" data-track-index="4" data-volume="0.65"></audio>
    </div>
    <script>
      window.__timelines = window.__timelines || {{}};
      window.__timelines["{cid}"] = gsap.timeline({{ paused: true }});
    </script>
  </body>
</html>
"""


def font():
    text = ''.join(z[4] for z in ZONES) + '科目二倒车入库分合格场地驾驶技能考试过了。那就去跑拉力iKun驾校练车四季赛段浏览器直接玩公里种路面·+'
    text += '0123456789.:/ ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz\'-'
    out = ROOT / 'assets' / 'fonts' / 'noto-sans-sc-kemu.woff2'
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([sys.executable, '-m', 'fontTools.subset', 'C:/Windows/Fonts/NotoSansSC-VF.ttf', f'--text={text}',
                    '--flavor=woff2', f'--output-file={out}', '--layout-features=*'], check=True)
    print(out.relative_to(ROOT), out.stat().st_size, 'bytes')


def main():
    comp = ROOT / 'compositions'
    comp.mkdir(exist_ok=True)
    files = {'yard': yard(), 'passed': passed(), 'go': go(), 'map': map_scene(), 'end': end()}
    for zdef in ZONES:
        files[zdef[0]] = zone(*zdef)
    for name, html in files.items():
        (comp / f'{name}.html').write_text(html, encoding='utf-8')
    # One root per project: index.html is the 16:9 cut unless 'portrait' is asked for (render_all.py).
    tall = 'portrait' in sys.argv[1:]
    (ROOT / 'index.html').write_text(root(tall), encoding='utf-8')
    (ROOT / 'portrait.html').unlink(missing_ok=True)
    font()
    print('wrote', len(files), 'scenes and index.html', '(9:16)' if tall else '(16:9)')


if __name__ == '__main__':
    main()
