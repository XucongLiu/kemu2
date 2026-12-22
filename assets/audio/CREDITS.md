# Audio credits

| File | What it is | Source |
|---|---|---|
| start.mp3 | Engine start (crank, catch, settle) | ElevenLabs Sound Effects v3, generated for this game |
| idle.mp3 | Idle loop of the school car, ~840 rpm native | ElevenLabs Sound Effects v3 |
| engine-loops.js, `load_*` | Exhaust under full load, 2100–7150 rpm, cut from "DynoJet Scion FR-S" by dezoris | [Freesound 183654](https://freesound.org/people/dezoris/sounds/183654/), CC0 |
| engine-loops.js, `bite_*`, `lift_3850` | Engine block, cut from "Car Engine Contact Recording-Mini Cooper S 2019_Gunning_it" by TheLittleCrow | [Freesound 669622](https://freesound.org/people/TheLittleCrow/sounds/669622/), CC0 |
| engine-loops.js, `idle_733`, `lift_1950`, `lift_2750` | Rally idle and closed throttle, cut from "WRX - Exhaust sounds" by ulose2piranha | [Freesound 273334](https://freesound.org/people/ulose2piranha/sounds/273334/), CC0 |
| low.mp3 / mid.mp3 / high.mp3 / coast.mp3 / over.mp3 | Earlier engine loops, now used only by the trailer | ElevenLabs Sound Effects v3 |
| asphalt.mp3 / wet.mp3 / gravel.mp3 / snow.mp3 | Tyre and road loops per surface | ElevenLabs Sound Effects v3 |
| stones.mp3 | Gravel pinging off the underbody (played as random grains) | ElevenLabs Sound Effects v3 |
| wind.mp3 | Wind rush at speed | ElevenLabs Sound Effects v3 |
| skid.mp3 | Tyre squeal, cut from "Chrysler LHS tire squeal 02" by audible-edge | [Freesound 71737](https://freesound.org/people/audible-edge/sounds/71737/), CC0 |
| music-menu.mp3 | Menu music, "Funked Up" by Joth (looped on its 8-beat phrases) | [OpenGameArt](https://opengameart.org/content/funked-up), CC0 |
| music-rally.mp3 / music-final.mp3 | Rally music, "Pure Raceway" and "Pure Raceway (Climax)" by MintoDog | [OpenGameArt](https://opengameart.org/content/pure-raceway), CC0 |
| voice-dongbei.mp3 | Co-driver in north-eastern Chinese, 63 pieces (voice-dongbei.json) | ElevenLabs v4, library voice "HanBABA" |

The ElevenLabs takes were generated with the project owner's ElevenLabs account (flows "Kemu2 Sedan" and "Rally co-driver samples").
Use of ElevenLabs output is governed by the account's ElevenLabs plan terms.

`tools/pack-engine.py` follows the rpm through each recording and cuts loops of constant rpm; `audio.js`
crossfades the two nearest to the engine's rpm. Turbo, blow-off, exhaust bangs and gear whine are synthesized. After changing a file here, run
`npm run sounds` to re-pack `sounds.js`, then `npm run build`. The music is packed separately by
`tools/pack-music.py` into `music-*.js`, which the game loads only when a track is first needed. The co-driver's takes are cut by
`tools/cut-voice.py` and packed by `tools/pack-voice.cjs` into `voice-*.js`, loaded with the first stage.
