# Trailer review

Renders: `renders/kemu2-trailer-16x9.mp4` and `renders/kemu2-trailer-9x16.mp4`. Each is 33.5 s at 30 fps, about 50 MB, with an audio peak of −1.0 dBFS. Web copies at CRF 25 are in `docs/trailer/`, about 12–13 MB each.

`hyperframes check` passes with no errors or warnings in either frame. Snapshots were taken at 1.5, 3.6, 5.3, 7.2, 9.8, 12, 14.9, 16.5, 20.5, 25.2, 26.8, 30.6 and 33.25 s. Frames from the render were also checked at 2, 6.5, 15, 25.7, 26.5 and 31 s.

Fixed during review:
- Both index.html and portrait.html were roots, which could double the audio. There is now one root, and `compose.py portrait` switches it to 9:16.
- English lines at 22–26 px were raised to at least 28 px for phones.
- The result-slip header was too long to read in 1.4 s and was shortened.
- The map facts appeared only 1.2 s before the cut and now appear at 0.3 s.
- The 16:9 map panel covered the car. It was narrowed to 40 % with a no-wrap facts line, because "四种路面" had wrapped.
- The audio peaked at +0.5 dBFS. The music and engine levels were lowered by about 2 dB.

Known and accepted:
- In 9:16 the yard opens on the chase view (yardtall). The portrait cabin crop lost both mirrors, and the mirrors are what makes reverse parking readable.
- The finale camera's line-of-sight check reported a branch in view. The frames show the car and gate clear.
- The cut to gravel at 15.0 s lands just before the autumn gate in the rain shot, so the season change is seen across the cut rather than inside the shot.
