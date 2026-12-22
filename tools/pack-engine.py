"""Cuts steady engine loops out of real recordings in which the rpm keeps changing.

Usage: python tools/pack-engine.py <folder with wrx.mp3 mini.mp3 frs.mp3> [preview.wav]
Needs numpy, scipy and ffmpeg. The recordings are listed in assets/audio/CREDITS.md.

1. Follow the firing frequency through the recording (harmonic sum + Viterbi path), then lock onto the
   exact phase of the firing order.
2. Resample each slice by engine phase, not by time, so its rpm is constant.
3. Average neighbouring engine cycles to split the engine from fan, room and tyre noise, and turn the
   noise down.
4. Loop a whole number of engine cycles, so the seam falls on the same firing stroke.

Every loop is named <bank>_<rpm>. The game crossfades neighbours, so no loop is pitched far.
"""
import base64, pathlib, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.ndimage import uniform_filter1d
from scipy.signal import stft, butter, sosfiltfilt

RATE, EXTRA, INSET = 44100, .16, .06
ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCE = pathlib.Path(sys.argv[1])

# recording: channel gains, search range of the tracker (Hz), and where needed a rough guide (s, Hz):
# the Subaru's uneven exhaust pulses make other orders louder than the firing order.
TAKES = {'frs': ((.5, .5), 60, 270, None), 'mini': ((.35, .65), 25, 240, None),
         'wrx': ((.5, .5), 20, 130, [(0, 24.4), (6.9, 24.4), (7.7, 52), (9.4, 32), (10.2, 90), (12, 40), (14.7, 25), (16.4, 112),
                                     (17.7, 72), (18.1, 95), (22, 28), (22.9, 97), (24.8, 94), (25.1, 114), (27.3, 52), (29.5, 26), (36, 26)])}
# bank, recording, centre rpm, start and end of the search window (s), loop seconds, noise kept
LOOPS = [
    ('load', 'frs', 2100, 4, 9, 1.1, .35), ('load', 'frs', 2700, 4, 10, 1.1, .4), ('load', 'frs', 3400, 6, 13, 1.1, .45),
    ('load', 'frs', 4200, 8, 16, 1.1, .5), ('load', 'frs', 5000, 10, 19, 1.1, .5), ('load', 'frs', 5800, 13, 21, 1.1, .5),
    ('load', 'frs', 6500, 16, 22.5, 1.1, .5), ('load', 'frs', 7150, 19, 22.9, 1.0, .5),
    ('bite', 'mini', 3650, 26, 30, 1.2, .6), ('bite', 'mini', 4600, 5.9, 7, .4, .7), ('bite', 'mini', 5230, 12.3, 13.6, .9, .7),
    ('bite', 'mini', 5950, 6.9, 7.72, .3, .7),
    ('lift', 'wrx', 1950, 26.2, 27.4, .5, .8), ('lift', 'wrx', 2750, 25.3, 26.5, .45, .8), ('lift', 'mini', 3850, 8.4, 11, .9, .6),
    ('idle', 'wrx', 733, 3.2, 4, 3.4, .9),
]


def load(name):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', SOURCE / f'{name}.mp3', '-f', 'f32le', '-ac', '2', '-ar', str(RATE), '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)
    return x @ np.array(TAKES[name][0])


def follow(x, lo, hi, guide):
    f, t, Z = stft(x, RATE, nperseg=8192, noverlap=8192 - 882, nfft=32768)
    keep = f < 1400
    F, P = f[keep], np.log(abs(Z[keep]) + 1e-7)
    W = np.clip(P - uniform_filter1d(P, 60, axis=0), -1.5, 3)
    cand = np.geomspace(lo, hi, 420)
    S = np.zeros((len(cand), W.shape[1]))
    for h, w in ((.5, .45), (1, 1), (1.5, .35), (2, .8), (3, .5), (4, .35)):
        i, u = np.divmod(np.interp(cand * h, F, np.arange(len(F))), 1)
        i = i.astype(int)
        S += w * (W[i] * (1 - u[:, None]) + W[np.minimum(i + 1, len(F) - 1)] * u[:, None])
    if guide:
        S -= 12 * np.maximum(0, abs(np.log(cand[:, None] / np.interp(t, *zip(*guide)))) - .13)
    T, n = S.shape[1], len(cand)
    cost, back = S[:, 0].copy(), np.zeros((T, n), int)
    for j in range(1, T):
        best, arg = np.full(n, -1e9), np.zeros(n, int)
        for d in range(-6, 7):
            s = np.roll(cost, d) - .09 * abs(d)
            if d > 0: s[:d] = -1e9
            if d < 0: s[d:] = -1e9
            q = s > best
            best[q], arg[q] = s[q], (np.arange(n) - d)[q]
        cost, back[j] = best + S[:, j], arg
    p = np.zeros(T, int)
    p[-1] = cost.argmax()
    for j in range(T - 1, 0, -1): p[j - 1] = back[j, p[j]]
    return t, cand[p]


def lock(x, t, fr):
    """Firing phase (in firings) at every sample."""
    phase = np.cumsum(np.interp(np.arange(len(x)) / RATE, t, uniform_filter1d(fr, 5))) / RATE
    low = butter(2, 5, fs=RATE, output='sos')
    fix = 0
    for h in (1, 2):  # refine on the firing order, then on its double
        z = x * np.exp(-2j * np.pi * h * (phase + fix))
        z = sosfiltfilt(low, z.real) + 1j * sosfiltfilt(low, z.imag)
        fix = fix + np.unwrap(np.angle(z)) / (2 * np.pi * h)
    return phase + fix


takes = {}
for name, (_, lo, hi, guide) in TAKES.items():
    x = load(name)
    t, fr = follow(x, lo, hi, guide)
    takes[name] = (x, t, fr, lock(x, t, fr))

bank, report = {}, []
for kind, take, rpm, t0, t1, seconds, noise in LOOPS:
    x, t, fr, phase = takes[take]
    f = rpm / 30  # four cylinders fire twice per turn
    window = (t >= t0) & (t <= t1)
    centre = t[window][np.argmin(abs(fr[window] - f))]
    cycles = round(seconds * f / 4)  # one cycle = two turns = four firings
    fade, extra = max(1, round(.09 * f / 4)), int(np.ceil(EXTRA * f / 4))
    side = 2
    per = round(4 * RATE / f)  # samples per engine cycle at the native rpm
    total = fade + cycles + 2 * side
    mid = np.interp(centre, np.arange(len(x)) / RATE, phase)
    first = np.floor((mid - total * 2) / 4) * 4
    at = np.interp(first + np.arange(total * per) * 4 / per, phase, np.arange(len(x)))
    y = np.interp(at, np.arange(len(x)), x)
    used = (at[0] / RATE, at[-1] / RATE)
    span = np.interp(used, t, fr) * 30
    cyc = y.reshape(total, per)
    clean = sum(cyc[side + k:total - side + k] for k in range(-side, side + 1)) / (2 * side + 1)
    y = (clean + noise * (cyc[side:total - side] - clean)).ravel()
    ratio = 10 * np.log10(np.mean(clean ** 2) / np.mean((cyc[side:total - side] - clean) ** 2))
    a, n = fade * per, cycles * per
    k = np.linspace(0, 1, a)
    loop = y[a:a + n].copy()
    loop[-a:] = loop[-a:] * (1 - k) + y[:a] * k  # ease into what comes before the loop start
    loop -= loop.mean()
    loop = sosfiltfilt(butter(2, 28, 'high', fs=RATE, output='sos'), np.tile(loop, 3))[n:2 * n]
    loop *= .12 / np.sqrt(np.mean(loop ** 2))
    out = np.tile(loop, int(np.ceil(1 + extra * per / n)))[:n + extra * per]
    exact = 120 / (per / RATE)  # rpm after rounding to whole samples
    bank[f'{kind}_{rpm}'] = (out, INSET, INSET + n / RATE, exact)
    report.append(f'{kind}_{rpm:<5} {take:5} {used[0]:6.2f}-{used[1]:5.2f} s  {span[0]:5.0f}->{span[1]:5.0f} rpm  {n / RATE:4.2f} s  engine/noise {ratio:5.1f} dB  peak {abs(out).max():.2f}')
print('\n'.join(report))

lines, size = [], 0
for name, (y, start, end, rpm) in bank.items():
    y = y * min(1, .95 / abs(y).max())
    mp3 = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ac', '1', '-ar', str(RATE), '-i', '-', '-b:a', '96k', '-f', 'mp3', '-'],
                         input=y.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    size += len(mp3)
    lines.append(f" {name}:[{rpm:.2f},{start:.5f},{end:.5f},'{base64.b64encode(mp3).decode()}'],\n")
(ROOT / 'engine-loops.js').write_text(
    '// Generated by tools/pack-engine.py from CC0 recordings (assets/audio/CREDITS.md).\n'
    '// name: [native rpm, loop start s, loop end s, mp3]\nexport const loops={\n' + ''.join(lines) + '}\n', encoding='utf-8', newline='\n')
print('engine-loops.js', len(bank), 'loops,', size, 'bytes of mp3')
if len(sys.argv) > 2:
    wavfile.write(sys.argv[2], RATE, np.concatenate([np.tile(y[:round((e - s) * RATE)], max(1, round(1.2 / (e - s)))) for y, s, e, _ in bank.values()]).astype(np.float32))
