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
| land.js, sights.js | `Lm`, `Vs` | landmarks made of pieces, and where they stand (`Vs.P0`) |
| burst.js | `Bu` | what flies out of anything of `Br`: chunks of its own material, rods and pipes in torn edges |
| guests.js | `Gu` | dummies inside the landmarks: sit, walk, duck, run, are thrown out |
| fleet.js | `Ft` | every other aircraft: models, liveries, sky traffic, helicopters, collisions (see below) |
| mall.js | `Ml` | the shopping mall: plan, shops, car parks, what flies out of it (see below). Before places.js; `Ml.place()` after `Vs.place()` |
| places.js | `Pl` | runways `Pl.RW`, landmarks, point lights |
| apt.js | `Ax` | the machine for all airports: ground shader, taxiways, terminals in pieces, life on the aprons, traffic, taxi routes (see below) |
| hnd.js, lax.js, yyz.js | | the plan of each airport: what stands where. lax.js also has the ocean beach, yyz.js the elevated trains, the flag and the heaps of snow |
| fx.js, env.js | `Fx` | HDR pipeline: scene, clouds, water, particles, bloom, grading |
| hard.js | `Hd` | builder for metal parts (struts, pipes, looms, plates), their one material `Hd.mat()`, and `Hd.Rig`: many rigid parts in one draw |
| gear.js | `Gr` | landing gear, doors, bays, belly fairing. `Gr.seq(gear)` is the order of retraction, `Gr.pose` moves it, `Gr.cut` the openings in the skin |
| skin.js | `Jx` | joints, rivets and hatches in the paint (`Jx.F`), probes and aerials, slotted flaps, spoiler wells, engine fan and core |
| guts.js | `Gi` | structure, wiring, ducts and freight inside hull and wings, torn edges, hanging wires |
| loose.js | `Lo` | mixed small wreckage flown by the graphics card: `Lo.mix(set, p, v, n, spread)`, `Lo.crumble(plate)` |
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
| wild.js | `Wd` | extreme weather of the GTA mode: `Wd.go('snow')`, `Wd.go('')`, `Wd.reset()` |
| news.js | `Nw` | news ticker and front page: `Nw.ev(kind, data)`, `Nw.open()` |
| main.js | `G.test` for debugging | modes, texts, cameras, input, loop |

## Coordinates
Metres. x east, y up, z south. Ground at `GY` = 4, sea at 0. The map is 32768 m wide, its corner at `HX` = -16884. Aircraft: x right, y up, nose toward -z.

## The airports (apt.js, hnd.js, lax.js, yyz.js)
`Ax.all` = [Haneda, Los Angeles, Toronto]. `Ax` shows the active one, the nearest to the player (`Ax.tend`, with hysteresis; `Ax.use(i)` by hand, `Ax.rw('34R')` by runway); `Pl.RW` are its runways, `Ax.rws` those of all. In `r.a` begins the end in use.
- From afar an airport is its ground, its largest boxes in one mesh, its facade buildings and its lamps: always there. Within 14 km `A.fine()` builds the rest in slices of a few ms per frame; beyond 16.5 km `A.free()` lets it go. Only one is ever complete.
- Axes of its own: a along its heading, b to the right. `Ax.W(a, b)` gives [x, z], `Ax.L(x, z)` gives [a, b]. Everything paved or painted is a line of twelve numbers (`seg`, `arc`, `lane`), sorted into 32 m cells that one ground shader reads.
- Taxiways are lines with a name (`tw`, `tl`); `weld` makes curves, stopping lines and a net of them, `route` finds the way in it. Traffic, `Ax.taxi.push/out/in`, `Ax.hold`, `Ax.exits` come from there.
- Terminals are rows of bays (`Ax.bay`), one kit of break.js each, shared by all airports. Their panes are clear: pieces from number `clear` on are drawn last with a look of their own; corners with little sky (`ao` under 0.6) count as inside and are lit by lamps.
- A bay with `bend: r` is bent round a centre r metres in front of its middle: a row of them (30 / r radians each) is a crescent or a ring without gaps. `arch: 1` arches instead of trusses, `sky: 2` one long window in the roof, roof `arc`.
- `plan.snow` 0 to 1: snow on the grass and beside the pavement. `disc(a, b, r, 5 | 6 | 7)` orange fluid, green fluid, old snow. `K.maple(a, b, size, colour)`. `K.lost(group, h)`: has a steel group lost a piece? (for things of your own that hang on it)
- Steel and concrete parts: `box`/`bar` with a surface number, a mesh per `part`, broken by struct.js by group name. `St.drop(mesh)` takes them out again.
- `Ax.P` moving aircraft, `Ax.planes` those at the gates, `Ax.stand[0]` the player's gate, `Ax.at(way, s)`, `Ax.tower`, `Ax.busy(i)`, `Ax.tug(x, z, h)`. fleet.js keeps `p.r` as a number in `Pl.RW`; `Ft.swap` clears that up when the active airport changes.
- `Ax.ready()` once behind the loading picture, after `Br.init`. The line of the beach stands in three places: lax.js (`xc`), fx.js (`sea`), tokyo.json (outline of the land).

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
5. White warehouses: replace with petrol stations, schools, parks
6. Smaller display in flight; Esc should lead to the main menu
7. Radio talk and taxiing at the new airport (routes are in `Ax.taxi`)

## Before you hand over a change
Load the page, start "自由飞行", crash into a tower, press P (pause), P again, restart with R. The console must stay clean and the picture must never turn black. Say in one line what changed and in which file.

## Landmarks (land.js) and how they break
- `Lm.K[k].build()` returns `pieces`; each has `p, n, c` (triangles, normals, linear colours), `kind` (material, list `KD` in break.js), and may have `k` (material number per corner, set with `mesh.as(n)`: 7 glass one sees through, 13 carpet, 15 plaster, 16 lamp, 17 milky glass, 18 band of light in changing colours, 19 concrete) and `deco` (corners from here on are drawn but bear nothing: furniture fixed to its floor).
- `build()` also fills `Lm.K[k].people`: [x, y of the floor, z, way they look, what they do, metres they walk]. Furniture names its own seats with `who(...)`, visitors stand in the table `MORE`. Whoever finds no floor is left out by guests.js.
- `emit`: [x, y, z, r, g, b, size, kind of light (9), phase].
- An aircraft: `Br.hit` where it strikes, then `Br.bore` lets the blow run on through the building. `give` lets the part above settle and lean, `bend` opens it across, `peel` drops its skin, `Bu.torn` leaves rods in the edge.

## The mall (mall.js)
- Three landmarks of break.js side by side (`mallw`, `mallc`, `malle`), centre `Ml.S`, half size of the site `Ml.U`, `Ml.V`. `City.bare(x, z, margin)` keeps houses, trees and people off the site.
- `unit()` is one shop, `spine()` a length of the arcade, `store()` a department store, `back()` the house fronts towards the car park. `roof()` lays irregular plates, so that nothing square falls. Names of shops are in `SHOP` and `FOOD`, all invented.
- Kits with `span` (metres of a bay) lose only what stands within 20 m of a blow. `spill` is called by `Bu.chips` for every piece that goes to chunks: `LOOT` says what it gives off, `GOODS` how that looks (kinds of shards.js). `burst` runs when the hull of the player strikes: `Ml.burst` sends the wings through, the glass out and the roofs up.
- `Ml.cars` are the parked cars. Near the camera cars.js draws them, `Cars.region` turns the nearest into real ones (`Ml.round`, `Ml.take`), `Cars.reset` gives them back.
