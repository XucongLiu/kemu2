"""Offline copy of audio.js: renders the game's own engine/road mix from per-frame telemetry.

The capture recorder logs what audio.update() received on every video frame (rpm, gas, km/h,
tyre slip, surface, cabin view). This script plays the same clips from assets/audio with the
same layer weights, pitch map, filters and smoothing, so trailer footage carries the sound the
game would have made.

  python -I engine_mix.py telemetry.json out.wav [--fps 30]
"""
import json, subprocess, sys, numpy as np
from scipy.signal import lfilter

SR = 48000
AUDIO = __file__.replace('\\', '/').rsplit('/trailer/', 1)[0] + '/assets/audio/'
ENGINE = {'idle': 840, 'low': 1890, 'mid': 1870, 'high': 1980, 'coast': 1690, 'over': 1860}
ROAD = ['asphalt', 'wet', 'gravel', 'snow']


def decode(name):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', AUDIO + name + '.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def prepare(buf, loop=True):
    trim = min(1600, len(buf) >> 5)
    s = buf[trim:len(buf) - trim]
    F = int(SR * .18) if loop else 0
    d = s[:len(s) - F].copy()
    if F:
        a = np.arange(F) / F * np.pi / 2
        d[:F] = s[:F] * np.sin(a) + s[len(s) - F:] * np.cos(a)
    rms = np.sqrt(np.mean(d[::5] ** 2)) or .01
    return d, .12 / rms


def tri(x, a, b, c):
    return np.where((x <= a) | (x >= c), 0, np.where(x < b, (x - a) / (b - a), (c - x) / (c - b)))


def smooth(target, tau, fps):
    """setTargetAtTime on a control-rate signal: exponential approach with time constant tau."""
    out = np.empty_like(target)
    k = 1 - np.exp(-1 / (fps * tau))
    v = target[0]
    for i, t in enumerate(target):
        v += (t - v) * k
        out[i] = v
    return out


def play(buf, rate, start=0.0):
    """Variable-rate looped playback: integrate the rate into a read position."""
    pos = start + np.cumsum(rate)
    pos %= len(buf)
    i = pos.astype(np.int64)
    f = pos - i
    return buf[i] * (1 - f) + buf[(i + 1) % len(buf)] * f


def lowpass(x, cutoff, block=256):
    """Biquad low-pass (Q 0.707) with the cutoff updated every block, state carried across."""
    y = np.empty_like(x)
    zi = np.zeros(2)
    for s in range(0, len(x), block):
        f = min(cutoff[s], SR * .45)
        w = 2 * np.pi * f / SR
        alpha = np.sin(w) / (2 * .7071)
        c = np.cos(w)
        b = np.array([(1 - c) / 2, 1 - c, (1 - c) / 2])
        a = np.array([1 + alpha, -2 * c, 1 - alpha])
        y[s:s + block], zi = lfilter(b / a[0], a / a[0], x[s:s + block], zi=zi)
    return y


def render(frames, fps=30, seed=3):
    rng = np.random.default_rng(seed)
    n = len(frames)
    col = lambda k: np.array([float(f[k]) for f in frames])
    rpm, gas, kmh, slip = np.maximum(0, col('rpm')), np.clip(col('gas'), 0, 1), col('kmh'), col('slip')
    cabin = np.array([bool(f['cabin']) for f in frames])
    surface = [f['surface'] for f in frames]
    N = int(round(n / fps * SR))
    tc = np.arange(n) / fps
    ts = np.arange(N) / SR
    up = lambda v: np.interp(ts, tc, v)

    on = {'idle': np.where(rpm < 850, 1, tri(rpm, 0, 850, 1700)), 'low': tri(rpm, 850, 1900, 3300),
          'mid': tri(rpm, 1900, 3300, 5000), 'high': np.where(rpm >= 5000, 1, tri(rpm, 3300, 5000, 1e5))}
    off = {'idle': on['idle'], 'coast': tri(rpm, 850, 1900, 4200), 'over': np.where(rpm >= 4200, 1, tri(rpm, 1900, 4200, 1e5))}
    load, lift = .25 + .75 * gas, 1 - gas
    engine = np.zeros(N)
    for k, native in ENGINE.items():
        buf, norm = prepare(decode(k))
        w = on['idle'] if k == 'idle' else on.get(k, 0) * load + off.get(k, 0) * lift
        w = np.sqrt(np.minimum(1, w)) * (1.1 if k in ('mid', 'high') else 1)
        rate = np.clip(np.where(rpm > 0, rpm, native) / native, .35, 3.6)
        g = up(smooth(w, .05, fps))
        r = up(smooth(rate, .03, fps))
        engine += play(buf, r, rng.random() * len(buf) * .8) * norm * g
    bus = .4 * (.8 + .45 * gas) * (.85 + .3 * np.minimum(1, rpm / 5000)) * np.where(cabin, .8, 1)
    cut = np.where(cabin, 1050 + gas * 700, np.minimum(12000, 2400 + rpm * .8 + gas * 2200))
    out = lowpass(engine * up(smooth(bus, .06, fps)), up(smooth(cut, .08, fps)))

    roll = np.minimum(1, (kmh / 30) ** 1.2) * (.6 + .4 * np.minimum(1, kmh / 90))
    road_rate = up(smooth(.75 + np.minimum(.6, kmh / 200), .1, fps))
    for k in ROAD:
        buf, norm = prepare(decode(k))
        g = np.array([roll[i] * (.32 if cabin[i] else .5) if surface[i] == k else 0 for i in range(n)])
        out += play(buf, road_rate, rng.random() * len(buf)) * norm * up(smooth(g, .12, fps))
    buf, norm = prepare(decode('wind'))
    out += play(buf, np.ones(N), 0) * norm * up(smooth(np.minimum(.6, (kmh / 130) ** 2) * np.where(cabin, .3, .8), .15, fps))

    sq = decode('skid')
    a, m, f = int(SR * .535), int(SR * .568), int(.048 * SR)
    sb = sq[a:a + m].copy()
    sb[:f] = sb[:f] * np.arange(f) / f + sq[a + m:a + m + f] * (1 - np.arange(f) / f)
    sgain = np.array([.79 * slip[i] * (1 if surface[i] == 'asphalt' else .45 if surface[i] == 'wet' else .2) for i in range(n)])
    out += play(sb, up(smooth(.83 + kmh / 3.6 * .04, .055, fps)), 0) * up(smooth(sgain, .049, fps))

    stones, snorm = prepare(decode('stones'), loop=False)
    for i in range(n):  # random gravel grains, like the per-frame dice roll in audio.js
        if surface[i] == 'gravel' and kmh[i] > 8 and rng.random() < kmh[i] / 2400 * 2:
            rate = .9 + rng.random() * .3
            start = int(rng.random() * (len(stones) - .45 * SR))
            dur = int((.18 + rng.random() * .25) * SR)
            grain = stones[start:start + int(dur * rate)]
            grain = np.interp(np.arange(0, len(grain), rate), np.arange(len(grain)), grain)
            at = int(tc[i] * SR)
            seg = grain[:max(0, N - at)] * snorm * (.35 + rng.random() * .6) * (1.2 if cabin[i] else .8)
            out[at:at + len(seg)] += seg
    return out


if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    fps = float(sys.argv[sys.argv.index('--fps') + 1]) if '--fps' in sys.argv else 30
    frames = json.load(open(src, encoding='utf-8'))
    gain = float(sys.argv[sys.argv.index('--gain') + 1]) if '--gain' in sys.argv else 2.5
    y = render(frames, fps)
    peak = np.max(np.abs(y)) or 1
    y = np.tanh(y * gain)  # fixed gain into a soft limiter, so shots keep their relative loudness
    pcm = (y * 32767).astype(np.int16)
    import wave
    with wave.open(dst, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    print(dst, f'{len(y) / SR:.2f} s, peak before limiter {peak:.3f}')
