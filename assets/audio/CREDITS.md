# Audio credits

| File | What it is | Source |
|---|---|---|
| start.mp3 | Engine start (crank, catch, settle) | ElevenLabs Sound Effects v3, generated for this game |
| idle.mp3 | Idle loop, ~840 rpm native | ElevenLabs Sound Effects v3 |
| low.mp3 / mid.mp3 / high.mp3 | On-throttle loops (light, medium, full load) | ElevenLabs Sound Effects v3 |
| coast.mp3 / over.mp3 | Off-throttle loops (engine braking, low and high rpm) | ElevenLabs Sound Effects v3 |
| asphalt.mp3 / wet.mp3 / gravel.mp3 / snow.mp3 | Tyre and road loops per surface | ElevenLabs Sound Effects v3 |
| stones.mp3 | Gravel pinging off the underbody (played as random grains) | ElevenLabs Sound Effects v3 |
| wind.mp3 | Wind rush at speed | ElevenLabs Sound Effects v3 |
| skid.mp3 | Tyre squeal, cut from "Chrysler LHS tire squeal 02" by audible-edge | [Freesound 71737](https://freesound.org/people/audible-edge/sounds/71737/), CC0 |
| music-menu.mp3 | Menu music, "Funked Up" by Joth (looped on its 8-beat phrases) | [OpenGameArt](https://opengameart.org/content/funked-up), CC0 |
| music-rally.mp3 / music-final.mp3 | Rally music, "Pure Raceway" and "Pure Raceway (Climax)" by MintoDog | [OpenGameArt](https://opengameart.org/content/pure-raceway), CC0 |

The ElevenLabs takes were generated with the project owner's ElevenLabs account (flow "Kemu2 Sedan").
Use of ElevenLabs output is governed by the account's ElevenLabs plan terms.

Native pitch of each engine loop was measured from its harmonic spacing; `audio.js` pitches every
layer by `rpm / nativeRpm` and crossfades them by rpm and throttle. After changing a file here, run
`npm run sounds` to re-pack `sounds.js`, then `npm run build`. The music is packed separately by
`tools/pack-music.py` into `music-*.js`, which the game loads only when a track is first needed.
