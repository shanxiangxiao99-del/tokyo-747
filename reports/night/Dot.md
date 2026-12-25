# Dot 夜间独立优化报告（进行中）

基线：main 24.39，`6911543675fadef390ff68943d7846e20da13eb7`。只使用 `night-dot` 分支，已将 24.39 合入自身分支，未改 main、未合并回 main。版本号及飞控、F-22 模型、语音、画质设置完全随 main；本分支不修改这些文件。

## 最值得保留的 5 项（按目前证据，不是整机性能结论）

1. **加载期地块/绿化查询索引**（green.js，`Gn.make` / `boxed`）：按小空间格索引追加式建筑数据，查询最终谓词不变；60075 次查询（1133 次追加）与旧实现逐项相同，6 对 Node 局部时间原样见 green.json。合入 24.39 后每对均较快。地块与树的输出顺序不改；完整游戏地图画面未检查。
2. **降低加载期土地掩码 RGBA 临时分配**（city.js，`readMask` / `City.load`）：分条读取相同红色通道，释放已用完的位图和画布 backing store。6144 方形测试的单次像素读取字节数从 150994944 到最大 6291456，逐字节一致；这是读取缓冲大小，不是实测浏览器总内存。实际浏览器截图/加载时间未检查。
3. **地形噪声纹理行复用**（base.js，`G.noise2`）：水平插值使用双精度相邻行复用，保持原运算顺序和 Float32 舍入。真实 three.js 0.159 HalfFloat 纹理 4194304 个字逐字节相同，5 对局部 CPU 时间见 noise.json。未改纹理大小、格式、过滤或 mipmap。
4. **运行期 City.near 静态中心索引**（city.js，`nearIds`）：最终使用按中心 x 排序的每组静态索引，二分缩小范围，按原 k 顺序返还候选；宽高仍实时读取，动态代理仍走原扫描。16000 次查询、各 226 次隐藏/恢复，输出顺序和值相同。前一版小格桶索引在 24.39 基线时间结果混合，改成排序版本后 5 对局部测试中 4 对较快，另 1 对较慢，原样见 city-near-sorted.json；全游戏耗时及破坏结果未检查。
5. **建筑实例打包减少数组分配**（city.js，`inst` / `City.build`）：预计算双精度排序高度、直接填充 Float32 实例数组并避免切片数组。91333 个实例、150 个 bin 的顺序、尺寸、位置、最大高度、计数逐字节相同，6 对局部 CPU 时间见 city-pack.json。画面及实际游戏加载未检查。

## 其余改动

- City.still 的包围盒扩大复用一个 Vec3，200000 个模拟实例的包围球中心、半径和数量一致，10 对局部时间见 still.json。
- 真实云浏览器里曾观察到 THREE 的 `computeBoundingSphere(): Computed radius is NaN` 警告，而 LAB 面板仍显示 0 个错误。检查代码确认 lab.js 在加载与预演之后才安装自己的错误记录器。在 diag.js 为该类异常保留顶点编号/调用位置，在 lab.js 导入既有启动错误。模拟测试见 startup-errors.json。只改善诊断，不掩盖 NaN、不改变显示或碰撞。尚未定位生成非法几何的实际对象和代码，没检查。

## 试过但未认定有效

- 24.39 下第一版 City.near 粗格索引的时间结果不一致；用排序中心索引替换，保留原始 city-near.json 作对照，不将第一版宣称为明确性能收益。
- 在云端运行公开 LAB 时，24.38 的一次基线标题到达 LAB DONE，之后 DOM 读取和原始 JSON 下载超时，不能验收性能。
- 再次打开时实际页面仍显示 24.38（后续公开 HTML 请求已显示 24.40），加载报错 `Rf is not defined`。固定 24.39 仓库的 roof.js 有定义、node --check 成功，公开 roof.js HTTP 200 且逐字节相同。不能归因到 24.39，未盲改。
- 24.39 的完整网页回归、真实场景的前后图、所有模式、长时运行、弯曲/断裂系统的整局逐位对照都没检查。不报帧数，未伪造原始 LAB 输出。

## 重跑局部测试

```sh
git worktree add --detach /tmp/night-base-2439 6911543675fadef390ff68943d7846e20da13eb7
export NIGHT_BASE=/tmp/night-base-2439 NIGHT_DOT="$PWD"
for t in green noise mask city-pack city-near startup-errors still; do
  node "reports/night/night-dot-tests/$t.cjs"
done
```

其中 mask、startup-errors 是局部替身验证；其它脚本提取游戏真实函数或表达式，使用确定性合成输入。所有 game/*.js 的 node --check 已通过；原始输出如下（不是 LAB 数据，也不是整机帧率）。各项 raw JSON 同时保存在 night-dot-tests/。

### green

```json
{"queries":60075,"appends":1133,"matched":46448,"oldMs":[499.33264299999996,471.504046,492.1586580000003,506.5337020000002,466.0456370000006,518.8468699999994],"newMs":[179.7588790000002,181.43960900000002,177.02709000000004,179.08936100000028,153.78662599999916,197.71269100000063],"pass":true}
```

### noise

```json
{"words":4194304,"bytewiseEqual":true,"oldMs":[247.81642499999998,209.98826299999996,190.93109600000003,181.15641400000004,208.04829699999982],"newMs":[144.59608400000002,165.09376499999996,161.65137300000015,127.60258099999987,114.62922200000003],"pairs":5,"pass":true}
```

### mask

```json
{"pixels":38326036,"results":[{"size":1,"oldReadbackBytes":4,"maxStripBytes":4,"calls":1},{"size":255,"oldReadbackBytes":260100,"maxStripBytes":260100,"calls":1},{"size":256,"oldReadbackBytes":262144,"maxStripBytes":262144,"calls":1},{"size":257,"oldReadbackBytes":264196,"maxStripBytes":263168,"calls":2},{"size":617,"oldReadbackBytes":1522756,"maxStripBytes":631808,"calls":3},{"size":6144,"oldReadbackBytes":150994944,"maxStripBytes":6291456,"calls":24}],"bytewiseEqual":true,"pass":true}
```

### city-pack

```json
{"instances":91333,"bins":150,"oldMs":[103.982147,96.59398800000008,100.96786999999995,85.2239699999999,83.75244800000019,95.62723800000003],"newMs":[73.26407399999994,70.79377599999998,56.141043999999965,67.562002,58.835121999999956,65.48021199999994],"bytewiseEqual":true,"pass":true}
```

### city-near

```json
{"queries":16000,"hides":226,"restores":226,"oldMs":[678.798673,217.7441859999999,231.06751399999985,343.6933210000002,312.6217789999996],"newMs":[395.72155499999985,288.47958800000015,288.7624219999998,266.7662730000002,323.3151590000002],"orderAndValuesEqual":true,"pass":true}
```

### city-near-sorted

```json
{"queries":16000,"hides":226,"restores":226,"oldMs":[452.726001,262.9037410000001,298.0637459999998,179.50266800000009,222.75739599999997],"newMs":[546.003571,200.52412099999992,128.40839200000028,125.25450000000001,147.10188300000027],"orderAndValuesEqual":true,"pass":true}
```

### still

```json
{"instances":200000,"oldMs":[153.42117099999996,67.49303699999996,49.241713000000004,61.60194299999989,50.034521999999924,55.50702799999999,73.52777600000013,56.41347300000007,33.63342299999999,52.52488000000017],"newMs":[75.22505699999999,43.88593299999991,65.39869900000008,30.250923000000057,52.41557499999999,38.46689300000003,42.661519,36.386486000000104,44.76737900000012,28.64296800000011],"identical":true,"pass":true}
```

### startup-errors

```json
{"geometryDiagnostic":"e: geometry NaN unknown caller BufferGeometry vertices 2 first invalid 1 | THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. [object Object]","ordinaryWarning":"w: a regular warning","startupImported":[{"tMs":0,"phase":"startup","gameSeconds":2.5,"error":"e: startup geometry NaN","count":3},{"tMs":0,"phase":"startup","gameSeconds":4,"error":"w: another warning","count":1}],"pass":true}
```
