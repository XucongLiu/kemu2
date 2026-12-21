"""Turns recorded frames + telemetry into trailer footage with the game's own sound.

For every shot: telemetry -> engine/road mix (engine_mix.py) -> mp4 with that sound, for each
orientation that was recorded. Also renders the engine rev used on the cut into the rally.

  python -I trailer/tools/build_footage.py [shot ...]
"""
import json, os, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
TRAILER = HERE.parent
CAPTURE = TRAILER / 'capture'
WAV = CAPTURE / 'audio'
FOOTAGE = TRAILER / 'assets' / 'footage'
MIX = [sys.executable, '-I', str(HERE / 'engine_mix.py')]


def rev(path):
    """A throttle blip with the clutch in: idle, flat out to 6200 rpm, lift, settle."""
    frames = []
    for i in range(30):
        t = i / 30
        if t < .1: rpm, gas = 900, .15
        elif t < .33: rpm, gas = 900 + (6200 - 900) * (t - .1) / .23, 1
        elif t < .5: rpm, gas = 6200, 1
        else: rpm, gas = max(2600, 6200 - (t - .5) * 9000), 0
        frames.append({'rpm': rpm, 'gas': gas, 'kmh': 0, 'slip': 0, 'surface': 'asphalt', 'cabin': False, 'engine': True})
    tel = WAV / 'rev.json'
    tel.write_text(json.dumps(frames))
    subprocess.run(MIX + [str(tel), str(path), '--gain', '2.2'], check=True)


def main():
    WAV.mkdir(parents=True, exist_ok=True)
    (TRAILER / 'assets' / 'audio').mkdir(parents=True, exist_ok=True)
    if len(sys.argv) < 2:
        rev(TRAILER / 'assets' / 'audio' / 'rev.wav')
    # The sound comes from the landscape run; the portrait run replays the same inputs.
    # A shot recorded only for one orientation (yardtall) uses its own telemetry.
    only = set(sys.argv[1:])
    tels = {t.stem: t for t in (CAPTURE / 'portrait').glob('*.json')}
    tels.update({t.stem: t for t in (CAPTURE / 'landscape').glob('*.json')})
    built = 0
    if not tels or only - tels.keys():
        raise FileNotFoundError(f'Missing capture telemetry: {only - tels.keys()}')
    for shot, tel in sorted(tels.items()):
        if shot == 'finish' and not only:
            continue  # unused legacy alternate shot
        if only and shot not in only:
            continue
        wav = WAV / f'{shot}.wav'
        subprocess.run(MIX + [str(tel), str(wav)], check=True)
        for orient in ('landscape', 'portrait'):
            frames = CAPTURE / orient / shot
            if not (frames / '0000.jpg').exists():
                continue
            count = len(json.loads(tel.read_text()))
            for i in range(count):
                frame = frames / f'{i:04d}.jpg'
                if not frame.is_file() or frame.stat().st_size == 0:
                    raise RuntimeError(f'Missing frame {frame}')
            out = FOOTAGE / orient / f'{shot}.mp4'
            out.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', str(frames / '%04d.jpg'), '-i', str(wav),
                            '-c:v', 'libx264', '-frames:v', str(count), '-preset', 'fast', '-crf', '16', '-pix_fmt', 'yuv420p', '-g', '15',
                            '-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-shortest', '-movflags', '+faststart', str(out)], check=True)
            streams = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-of', 'json',
                '-show_entries', 'stream=codec_type,nb_frames', str(out)]))['streams']
            if {s['codec_type'] for s in streams} != {'video', 'audio'} or int(streams[0]['nb_frames']) != count:
                raise RuntimeError(f'Bad streams or frame count for {out}: {streams}')
            print(out.relative_to(TRAILER), count, 'frames + audio', flush=True)
            built += 1
    if not built:
        raise RuntimeError('No matching frame sets')
    print(f'Build complete: {built} verified clips', flush=True)


if __name__ == '__main__':
    main()
