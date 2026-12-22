"""Cuts recorded co-driver takes into named words and joins them into assets/audio/voice-<set>.mp3 + .json.

Usage: python tools/cut-voice.py <set> <group>=<take.mp3>[@seconds] ...
Each take reads the lines of one group (below) in order, with a pause after every line. @seconds skips a breath
or a laugh at the start of the take. Needs numpy and ffmpeg. Then run tools/pack-voice.cjs.
"""
import json, os, subprocess, sys
import numpy as np

SR = 24000
GRADES = [s + g for s in 'LR' for g in '123456h']
GROUPS = {
    'bends': GRADES,
    'links': ['i' + g for g in GRADES],
    'road': ['long', 'tightens', 'opens'] + ['d%d' % d for d in range(100, 501, 50)] + ['straight', 'go'],
    'drive': ['ready', 'jump', 'hit1', 'hit2', 'hit3', 'off1', 'off2', 'back1', 'back2', 'fast1', 'fast2'],
    'race': ['slow1', 'slow2', 'ahead', 'behind', 'near', 'gold', 'silver', 'bronze', 'none', 'record'],
}
# A co-driver's headset: thin, level and close.
RADIO = 'highpass=f=260,lowpass=f=5200,acompressor=threshold=-22dB:ratio=4:attack=4:release=90:makeup=2'


def load(path, *filters):
    cmd = ['ffmpeg', '-v', 'error', '-i', path, *filters, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).copy()


def loudness(x):
    hop = SR // 200
    n = len(x) // hop
    return 20 * np.log10(np.sqrt((x[:n * hop].reshape(n, hop) ** 2).mean(1)) + 1e-6)


def pieces(x, gap, depth):
    level = loudness(x)
    on = np.flatnonzero(level > np.percentile(level, 95) - depth)
    out, start, last = [], on[0], on[0]
    for i in on[1:]:
        if i - last > gap * 200:
            out.append((start, last)); start = i
        last = i
    out.append((start, last))
    return [(a / 200, (b + 1) / 200) for a, b in out if b - a >= 12]


def split(x, want):
    """The gap and depth that give exactly one piece per line."""
    for gap in (.12, .15, .18, .2, .22, .25, .3, .09):
        for depth in (34, 30, 38, 26, 42):
            got = pieces(x, gap, depth)
            if len(got) == want:
                return got
    raise SystemExit('cannot find %d lines' % want)


def main(name, *takes):
    words, parts, at = {}, [], .05
    parts.append(np.zeros(int(at * SR), np.float32))
    for take in takes:
        group, path = take.split('=', 1)
        path, _, skip = path.partition('@')
        skip = int(float(skip or 0) * SR)
        x = load(path, '-af', RADIO)[skip:]
        for word, (a, b) in zip(GROUPS[group], split(load(path)[skip:], len(GROUPS[group]))):
            y = x[max(0, int((a - .015) * SR)):int((b + .03) * SR)].copy()
            level = loudness(y)
            y *= 10 ** ((-15 - 10 * np.log10(np.mean(10 ** (level[level > level.max() - 20] / 10)))) / 20)
            y = np.tanh(y * 1.05) * .93  # rounds off the few peaks above full scale
            f = int(.006 * SR); ramp = np.linspace(0, 1, f)
            y[:f] *= ramp; y[-3 * f:] *= np.linspace(1, 0, 3 * f)
            words[word] = [round(at, 3), round(len(y) / SR, 3)]
            parts += [y, np.zeros(int(.16 * SR), np.float32)]
            at += (len(y) + int(.16 * SR)) / SR
    base = os.path.join(os.path.dirname(__file__), '..', 'assets', 'audio', 'voice-' + name)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '64k', base + '.mp3'],
                   input=np.concatenate(parts).astype(np.float32).tobytes(), check=True)
    with open(base + '.json', 'w', encoding='utf8', newline='\n') as f:
        json.dump(words, f)
    print(len(words), 'words', '%.1f s' % at, os.path.getsize(base + '.mp3') // 1024, 'KB')


main(*sys.argv[1:])
