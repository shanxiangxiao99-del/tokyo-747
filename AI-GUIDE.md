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
| live.js | `Lv` | boats, helicopters, airliners, wakes |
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
| atc.js (atc.mp3, atc.json) | `Atc` | control tower: what it says and when, captions, cockpit tones |
| cars.js, street.js, rescue.js | `Cars`, `Str`, `Rs` | traffic, people and trees, fire engines |
| roof.js, ground.js, struct.js | `Rf`, `Gd`, `St` | roof details, craters, bridges and cranes |
| loads.js, trouble.js, rain.js | `Ld`, `Tb`, `Rn` | passengers and load, random failures, rain |
| test.js, stunt.js | `Ct`, `Sk` | crash test mode, race and tricks |
| main.js | `G.test` for debugging | modes, texts, cameras, input, loop |

## Coordinates
Metres. x east, y up, z south. Ground at `GY` = 4, sea at 0. The map is 32768 m wide, its corner at `HX` = -16884. Aircraft: x right, y up, nose toward -z.

## The airport (lax.js)
Axes of its own: a metres along 34, b to the right of it, a = 0 abeam the beginning of 34L, b = 0 between the long runways. `Ax.W(a, b)` gives [x, z], `Ax.L(x, z)` gives [a, b]. Everything paved or painted is a line of twelve numbers (`seg`, `arc`, `lane`), sorted into 32 m cells that one ground shader reads: add a taxiway or a word there, no mesh. Halls, piers, hotels and sheds go through `City.add`; steel and concrete parts through `box`/`bar` with a surface number (`smat`), one draw for all, broken by struct.js by group name.
- `Ax.jet(kind)` returns the shape of every other aircraft. Put better models there.
- `Ax.stand[0]` is the player's gate, `Ax.taxi.push/out/in` the ways to and from it, `Ax.at(way, s)` a point on them, `Ax.hold`, `Ax.exits`, `Ax.names` the rest; `Ax.tower` the controller's eye, `Ax.busy(i)` whether runway i is taken, `Ax.tug(x, z, h)` moves his tractor.
- `Ax.word` is the word beside the avenue.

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
