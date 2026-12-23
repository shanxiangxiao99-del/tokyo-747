# Guide for people and AIs who work on this game

Browser game: fly a 747 over a dense, Tokyo-like city; crash physics and destruction are the point. Player: desktop PC, strong GPU, 360 Hz / 4K. Interface language: Chinese first, English second. Talk to the owner in Chinese.

## Run
Static files, no build step. Serve `game/` over http (see README) and reload. `?q=1` or `?q=2` in the address forces graphics level High or Ultra, `?q=0` Low. F3 shows frame times.

## How it is put together
Classic scripts that share globals, loaded in the order given at the end of `index.html`. three.js 0.159 UMD (`THREE`). Order matters: a file may only use at load time what earlier files define.

| file | global | what |
|---|---|---|
| base.js | `G`, `V3`, `V4`, `clamp`, `mix`, `ss`, `RNG`, `COL` | shared state, sky, `G.glsl` (common shader code), `G.mat(vs, fs, opts)` |
| signs.js | `Sg` | words on shop signs (one canvas atlas) |
| city.js | `City` | city generator, facade and ground shaders, height map, `City.hit`, `City.top` |
| live.js | `Lv` | boats, wakes, light slots; calls `Ax.fly` and `Ft.step` |
| break.js | `Br` | breaks any model made of pieces: bonds, load paths, rigid lumps, single pieces (see below) |
| fleet.js | `Ft` | every other aircraft: models, liveries, sky traffic, helicopters, collisions (see below) |
| places.js | `Pl` | runways `Pl.RW`, landmarks, point lights |
| lax.js | `Ax` | the airport: land, ground shader, terminals, tower, life on the aprons, traffic, taxi routes (see below) |
| fx.js, env.js | `Fx` | HDR pipeline: scene, clouds, water, particles, bloom, grading |
| jet.js, wreck.js | `Jet`, `Wr` | the 747 model, and how it bends, tears and burns |
| shards.js, office.js | `Sh`, `Of` | loose debris, furniture |
| bldg.js | `Bd` | buildings that break: cells, slabs, walls, collapse |
| fluid.js, blast.js | `Fl`, `Bl` | gas simulation for fire, explosions |
| sim.js | `S` | flight model, 120 steps a second |
| pit.js, hud.js | `Pit`, `Hud` | cockpit, screen display |
| snd.js | `Snd` | sound, voice warnings |
| atc.js, lines.js (atc, talk, twh, twl, twy .mp3 + .json) | `Atc` | radio and cockpit talk: what is said and when, captions, cockpit tones (see below) |
| warn.js (vox, vox2 .mp3 + .json) | `Warn` | every alarm: ground proximity, TCAS, stall, overspeed, fire, configuration, the message list `D.msg` |
| cars.js, street.js, rescue.js | `Cars`, `Str`, `Rs` | traffic, people and trees, fire engines |
| roof.js, ground.js, struct.js | `Rf`, `Gd`, `St` | roof details, craters, bridges and cranes |
| loads.js, trouble.js, rain.js | `Ld`, `Tb`, `Rn` | passengers and load, random failures, rain |
| test.js, stunt.js | `Ct`, `Sk` | crash test mode, race and tricks |
| main.js | `G.test` for debugging | modes, texts, cameras, input, loop |

## Coordinates
Metres. x east, y up, z south. Ground at `GY` = 4, sea at 0. The map is 32768 m wide, its corner at `HX` = -16884. Aircraft: x right, y up, nose toward -z.

## The airport (lax.js)
Axes of its own: a metres along 34, b to the right of it, a = 0 abeam the beginning of 34L, b = 0 between the long runways. `Ax.W(a, b)` gives [x, z], `Ax.L(x, z)` gives [a, b]. Everything paved or painted is a line of twelve numbers (`seg`, `arc`, `lane`), sorted into 32 m cells that one ground shader reads: add a taxiway or a word there, no mesh. Halls, piers, hotels and sheds go through `City.add`; steel and concrete parts through `box`/`bar` with a surface number (`smat`), one draw for all, broken by struct.js by group name.
- Aircraft at the airport use the models of fleet.js. `Ax.jet(T)` gives nose, wheelbase and height of type T; `Ax.planes` are those at the gates, `Ax.P` the ten that taxi, take off and land.
- `Ax.stand[0]` is the player's gate, `Ax.taxi.push/out/in` the ways to and from it, `Ax.at(way, s)` a point on them, `Ax.hold`, `Ax.exits`, `Ax.names` the rest; `Ax.tower` the controller's eye, `Ax.busy(i)` whether runway i is taken, `Ax.tug(x, z, h)` moves his tractor.
- `Ax.word` is the word beside the avenue.

## Other aircraft (fleet.js) and what breaks (break.js)
- Types are in `Ft.T` (wide, narrow, jumbo, biz, prop, then helicopters), liveries are painted in the shader. Near and far model of a type are one instanced draw each, for flying, taxiing and parked ones alike.
- One traffic: `Ft.L` is the sky (arrivals, departures, cruising, circling), `Ax.P` the ground and the runways. `Ft.call(p)` sends an arrival for the free slot p, about 10 km out `Ax.take(p, f)` takes it over with type and livery; after take-off or a go-around `Ft.take(p)` takes it back. A runway belongs to one aircraft at a time, and so does the last 11 km before it. In the air they keep 300 m of height between them (`room`).
- Struck: `Ft.plane` (player), `Ft.smash(b, T, where, speed, part, how hard)` for anything else. The whole model goes, the same in pieces takes its place. Pieces of a type are built when something comes near, one slice per frame. `Ax.out` takes a struck one off the taxiways, `Ax.back` and `Ax.mend` bring it back.
- `Br.kit(pieces, o)` works out once what touches what, `Br.add(kit, {...})` puts one into the world, `Br.hit`, `Br.tear`, `Br.cut`, `Br.free` hurt it, `Br.step` moves it, `Br.reset` makes all whole again. The head of break.js has the details.

## Talk and alarms (atc.js, warn.js)
- A new line: add it to `tools/voice/lines.txt` (it explains its columns), then `python3 tools/voice/voice.py say`, `pack`, `check`, `js`. Shared tower lines are spoken by three voices, one an airport, so they must not name a place. Use the key in `watch` in atc.js, usually with `rem(subject, pause, [variants], [answers])` or `duo`.
- The airport is `Ax.code` ('HND' or nothing, 'LAX', 'YYZ'), read in `Atc.reset`; runways come from `Pl.RW`.
- Other files report what only they know with `Atc.ev('push' | 'taxi' | 'tower' | 'hold' | 'lineup' | 'ready' | 'clearLanding' | 'handover' | 'welcome' | 'togate' | 'gate' | 'ramp' | 'bird')`. Open doors: `Warn.open.L1 = 1`.
- One voice at a time. `PR` in warn.js is the order of the real warning computer; the radio waits for alarms and breaks off when one starts.
- `node tools/voice/test.js` tries every alarm without a browser (each case shows how to provoke it); `node tools/voice/test.js talk` prints what is said on a few flights.

## Rules that keep it alive
- **Windows compiles shaders through Direct3D.** Start loops in fragment shaders at the uniform `uZ` (always 0), or the compiler unrolls them and the page hangs or the GPU process restarts. At most 16 textures in one shader.
- Never divide by the time step: `dt` is 0 while the game is paused. One NaN position made the whole screen black once.
- New materials must exist before `Fx.warm` runs, or the first use stutters.
- No allocation in per-frame loops. Use instancing. Watch F3 during a crash.
- Emission is divided by `G.expo`, because exposure changes with the time of day.
- Water is shaded in the composite pass (`sea()` in fx.js), not as a mesh.

## Style the owner wants
Realism first, readable at a glance, no Lego look. Fine debris rather than big blocks. Little smoke. Slow motion only when the player asks (T). The camera never cuts by itself. No race rings outside the race. Losses in US dollars. No blood or gore: people limp, get dusty, sit down; inside buildings and the cabin there are crash-test dummies. No recreation of real attacks.

## Known problems, wanted next
1. Office floors visible through the glass; broken panes with cracks and shards instead of dark blotches
2. Collapses: buildings should buckle, tear and crumble while they fall, not tip over as one box; finer debris
3. Wakes of boats move wrongly when the camera turns
4. Cars and helicopters need better models, also from 100 m away
5. White warehouses: replace with petrol stations, schools, parks, a big mall
6. Smaller display in flight; Esc should lead to the main menu
7. Radio talk and taxiing at the new airport (routes are in `Ax.taxi`); better 747 model with wiring and torn metal
8. Extreme weather: snow, typhoon, tsunami, earthquake

## Before you hand over a change
Load the page, start "自由飞行", crash into a tower, press P (pause), P again, restart with R. The console must stay clean and the picture must never turn black. Say in one line what changed and in which file.
