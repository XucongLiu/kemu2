# iKun驾校 trailer build

The horizontal and vertical cuts run for 1,005 frames each at 30 fps (33.5 s). The compressed H.264 and AAC files in `docs/trailer` are 1920 × 1080 and 1080 × 1920. They decode end to end. Measured audio peaks are −1.1 and −1.5 dBFS, respectively.

## What changed

- The previous log stopped at `yardtall.mp4`, the last alphabetic shot. All 24 legacy files had the expected frame counts and audio. There was no traceback to identify the original exit status. The new build checks each frame set and output stream and reports its verified total. The unused alternate finish shot is excluded.
- This cut uses the current iKun car, all eight rally circuits, a map sampled from Crimson Valley, updated distance, the new end card and the Vercel URL.
- The recorder solves the launch distance against actual vehicle motion. Both final shots passed terrain, obstacle and scenery visibility checks at 5.5 m lateral offset and 2.4 m height. Both crossed the line at source frame 139. The edit places this at 29.68 s.
- HyperFrames check passed for both orientations. Validation used geometry, timings, DOM and stream data. Frame appearance still needs human review.

## Rebuild on Windows

Run the following from the project root. Install Chrome, playwright-core, FFmpeg and FFprobe, the Noto Sans SC variable font, and Python 3.12 with NumPy, SciPy, fontTools and Brotli. Use the same game build throughout.

~~~powershell
npm run build
node trailer/tools/record.cjs landscape
node trailer/tools/record.cjs portrait
py -3.12 -I trailer/tools/build_footage.py
Set-Location trailer
foreach ($aspect in '16x9','9x16') {
  if ($aspect -eq '9x16') { py -3.12 -I tools/compose.py portrait }
  else { py -3.12 -I tools/compose.py }
  npx --yes hyperframes@0.10.58 check --json
  if ($LASTEXITCODE -ne 0) { throw 'Preflight failed' }
  npx --yes hyperframes@0.10.58 render --quality looks --fps 30 --workers 4 --strict -o "renders/kemu2-trailer-$aspect.mp4"
  if ($LASTEXITCODE -ne 0) { throw 'Render failed' }
  ffmpeg -y -i "renders/kemu2-trailer-$aspect.mp4" -c:v libx264 -preset fast -crf 24 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart "../docs/trailer/kemu2-trailer-$aspect.mp4"
  if ($LASTEXITCODE -ne 0) { throw 'Compression failed' }
}
py -3.12 -I tools/compose.py
~~~
