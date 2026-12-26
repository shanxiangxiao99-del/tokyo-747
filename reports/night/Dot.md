# Dot 夜间独立优化报告（进行中）

基线：main 24.39，`6911543675fadef390ff68943d7846e20da13eb7`。只使用 `night-dot` 分支，已将任务单最新 main 24.42（799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d）合入自身分支，仍以任务单指定的 24.39 比较，未改 main、未合并回 main。版本号、飞控、F-22 模型、语音与画质设置数值/默认值完全随 main；不改飞控或模型文件，只修复画质设置页面的资源处理。

## 最值得保留的 5 项（按目前证据，不是整机性能结论）

1. **消除首次 HUD 地图生成的重复像素组合**（hud.js，`mk`）：RTX 4080 实测捕获 247.1 ms 的停顿，其中 Hud.map self 205.8 ms。复用两轴精确采样索引及原来四样本颜色的 Uint8Clamped RGBA 组合，不改变 2048² 分辨率、颜色或后续渲染。4 个合成掩码共 67108864 个 RGBA 字节逐位相同，真实掩码尺寸 6144；五对局部 CPU 测试均较快，修改后真实 4080 首次 Hud.map self 实测 23.6 ms（上一轮 205.8 ms、不同负载及计时设置，非严格 A/B）。原始输出见 hud-map.json。
2. **海岸掩码生成热点：噪声种子直接索引及局部贡献候选格**（shore.js，n2/off）：实机此前定位掩码变形约 9.6 秒；两项优化不改变采样、首个缓存未命中值、六轮位移、海岸形状或缓存释放。独立采样及完整 6144² 合成生成均与 24.39 和前版逐位一致，最新合成完整生成 3 对均快于 04:00 前版（原始输出见 shore-full-synthetic.json）。这是两项独立提交的累计效果，并非 RTX 4080 完整加载实测；真实地图与画面未检查。后续独立缓冲复用减少 37748736 字节新分配，完整合成六对五快一慢，原样见 shore-buffer-repurpose*.json。
3. **天气切换时跳过将被覆盖的天空积分、复用固定采样系数**（base.js，`G.sky.compute`）：雨雪、阴天等 12 个真实预设的天空 RGB 原本在完整积分后被重新赋值，跳过无用的 32 次采样；晴天保留全部采样，仅复用双精度不变量。16 个真实天气预设的 786432 个 half-float 纹理字逐位相同，日光/环境光/侧光数组逐项严格相同；5 对局部测试中阴天组和晴天组均较快，原始输出见 sky-lid.json。后续再将仅随仰角变化的闭合云层颜色按行复用（不改变环境光累加顺序）；16 个实际预设仍逐位一致，12 个阴天/雨雪预设的五对新旧测试均更快，四个晴天预设五对四快一慢，原始输出 sky-row.json。实际画面、帧率及玩法未检查。
4. **加载期地块/绿化查询索引**（green.js，`Gn.make` / `boxed`）：按小空间格索引追加式建筑数据，查询最终谓词不变；60075 次查询（1133 次追加）与旧实现逐项相同，6 对 Node 局部时间原样见 green.json。合入 24.39 后每对均较快。地块与树的输出顺序不改；完整游戏地图画面未检查。
5. **街区装饰模型合批直接写最终缓冲**（town.js，merge）：近/远景的原有筛选、几何、颜色、法线、UV、标记和包围盒/球全部保留，免去五组临时普通数组与二次转换。实际调用 48 种街区装饰变体的近/远网格共 96 个模型，1734624 个实际顶点；连同合成输入共 85073760 字节逐位相同，所有包围体一致。五对实际模型局部 CPU 计时均更快，六对合成计时也均更快。测试使用真实几何生成及 atlas 坐标，Canvas 绘制替身；后续 RTX 4080 实测 Tw.make 255.90000000223517 → 170 ms，两版均一次调用，完整加载未证实改善，画面和帧率没检查。原始输出见 town-merge.json。

## 后续测试记录

下午 9:38 PST：固定当前候选 `badff625f5e3191c16df9aae48e002c323f16999` 与指定基线 `6911543675fadef390ff68943d7846e20da13eb7`，两份 game/ 工作树干净，Node v24.24.0，完整 43 项通用加载、资源、渲染、CPU/Canvas 回归全部通过：`passed=43, failed=0, pass=true`，退出 0。原始 61432 字节 [完整记录](night-dot-tests/night-dot-full-2138.txt)。首次浅克隆缺少历史比较提交，初轮 19 通过、24 失败，明确是历史 Git 对象缺失（git show 报错），不能记为游戏退化；补齐历史再完整执行。新增 runner 启动前历史检查，同一浅克隆实测退出 2 并提示 `git fetch --unshallow origin night-dot`，不再耗时制造 24 条误报。完整历史下原 runner 实际 43/43 成功，新增检查只改变测试入口、不修改 game/；真实整体加载及 FPS、显存、视觉没检查。Windows 团队同步也已修复真实 raw GitHub 503 的读取中断（仅 team-hub 独立脚本）：[原始证据](https://github.com/shanxiangxiao99-del/tokyo-747/blob/c4770d7d345b995f25e844279645f721c51601d7/team/inbox/HUB-RESILIENCE-Dot-771fda3.md)。

下午 9:06 PST：Kevin 再次确认电脑使用权限；**同一资源失败取消机制实际 Windows Chrome 验证成功**。自编独立 localhost 合成 HTTP 页面只发送不完整 JSON 与分段 1×1 PNG，原生 Fetch/AbortController/createImageBitmap，首次与重载后两轮原始输出完全一致 `pass=true`。旧版实际 HTTP 响应正常结束、位图解码/释放 1/1；新版响应在未结束前断开 `ended=false,closedEarly=true`、真实 `AbortError`，解码/释放 0/0；两者最初错误仍为 SyntaxError。测试后关闭自有标签及临时服务。同期设备采样原样 `NVIDIA GeForce RTX 4080, 16376, 7338, 99, 7, 63.46`；只是整机占用，未启动GPU场景。原样 [第一次](night-dot-tests/browser-startup-io-cancel-2106-first.json)、[第二次](night-dot-tests/browser-startup-io-cancel-2106-reload.json)，[复现服务器](night-dot-tests/browser-startup-io-cancel.cjs)。不代表完整游戏资源/画质/FPS、实际启动总耗时；只验证通用失败取消机制。正式资源不变。


下午 9:04 PST：**启动资源的 HTTP 错误状态与未完成请求取消**（game/city.js，City.load 的两条通用资源 IO，未修改地图、资源内容、几何、物理、画质）。原版未检查 HTTP 成功状态，任一必要请求失败后另一请求还会继续下载/解码；候选版检查 `response.ok`，两条独立请求共用此轮专用 AbortController，首次失败取消未完成下载，已经开始的异步解码仍沿用原来的结果关闭保障。4个合成用例：正常数据/请求次数/读取完全一致；两种带可解析正文的非成功状态原版误接收，新版分别拒绝并报 `tokyo.json 503`、`mask.png 404`；延迟 Blob 场景原版 decode/close=1/1，新版0/0，保留原始 JSON 错误。另在云端 Node v24.24.0，自建仅127.0.0.1端口的 HTTP 合成 fixture，用实际 fetch/AbortController，不运行游戏：故意发送不完整 JSON 及未结束的另一响应，原版 `closedWithoutEnd=false,closedEarly=false,decoded=1,disposed=1`，新版 `closedWithoutEnd=true,closedEarly=true,decoded=0,disposed=0`，两轮一致且原始错误内容一致。既有7项地图资源清理测试仍通过，正常1024字节掩码逐字节相同。原样 [native](night-dot-tests/startup-io-cancel-native.json)、[mock](night-dot-tests/startup-io-cancel.json)、[既有故障回归](night-dot-tests/map-resource-failure-2104.json)、[复现](night-dot-tests/startup-io-cancel.cjs)。测试只截取必要 IO；模拟 decoder 不代表真实游戏图像解码耗时。成功路径完整启动总耗时、真实显存/FPS/实际加载失败频率没检查；无正常加载加速结论。


下午 8:36 PST：**新资源重试修复后的完整通用渲染/资源 CPU 回归全部通过**。实际候选 `803213d4c2b22e1d27bc6f7d89d61f4dd0ff3be5` 对固定 24.39 `6911543675fadef390ff68943d7846e20da13eb7`；两份 game/ 目录无改动，Node `v24.24.0`；原样结果 `"passed":42,"failed":0,"pass":true`，进程 exit=0。[完整原始日志](night-dot-tests/night-dot-full-2036.txt) 60502 字节。仅通用 CPU/Canvas 及模拟资源回归，不运行正式游戏；真实加载、GPU 显存、FPS、视觉验收没检查。


下午 8:33 PST：**修复通用 JSON 资源加载失败后永久缓存拒绝的 Promise**（game/human.js 6–32 行，仅资源读取/错误路径，未碰模型、几何、物理或正式画质）。实际源码 Hm.load 将 Promise 缓存到 Hm.P，原版请求拒绝后缓存不清，随后重试仍返回原异常；HTTP 非成功状态也没有检查。候选版检查 HTTP ok，只清除同一失败请求的缓存，保留任意替代请求，正常并发仍复用同一个 Promise。三个真实资源打包文件的原始解码字节 `1621976`、`670036`、`751010` 和头部字段完全一致，各仅一次 fetch（SHA 见原始 JSON）。5 组故障（网络拒绝、HTTP 503 内携可解码内容、JSON 失败、无效 base64、短头部）：原版 4 组再次请求仍失败，HTTP 503 则误接收；候选初次全拒绝、没有缓存或发布半成品，之后有效重试 5/5 成功，每次 `calls=2`、`retryBytes=37`；非 HTTP 原始错误内容保持，替代 Promise 保留。测试仅截取实际加载器及解码数据，不运行任何模型/游戏，未改变正常输入；真实网络故障触发、完整加载/显存/FPS 没检查。原样 [asset-pack-retry.json](night-dot-tests/asset-pack-retry.json)、[独立回归](night-dot-tests/asset-pack-retry.cjs)，并纳入一键回归清单。


下午 7:45 PST：**实际 Chrome 原生启动网络时间轴可用**。使用已有 startup-network-observer.js 原样，在独立 localhost 临时页捕获普通 CSS、JS、JSON 三个合成真实请求；首开与重新加载均 supported=true、dropped=0、nativeDropped=0、allExpected=true、noQuery=true；真实 timeOrigin 分别 1798256730550.1、1798256734908，证明重载不是同一时钟。CSS/JS transferBytes 首开 333/318，重载 0/0；no-store JSON 两次均 313。浏览器重载时 CSS/JS 的记录区间 start=end=8.5，不能把这个计时当游戏启动时间或单独判断缓存命中；关键路径还需相同导航下启动 CPU 观察器。首次还记录 favicon 404 的资源区间（未修改探针定义），重载 foreign=1，未记录外部 URL。实际 GPU 同期采样 `NVIDIA GeForce RTX 4080, 16376, 7271, 99, 7, 63.08`，本轮只做轻量网络观测，无游戏或 GPU 性能试验。原样 [首开 JSON](night-dot-tests/browser-startup-network-1945-first.json)、[重载 JSON](night-dot-tests/browser-startup-network-1945-reload.json)，[独立服务器](night-dot-tests/browser-startup-network-fixture.cjs)。浏览器标签与临时服务均已结束；实际完整加载阶段、网络关键路径、显存、FPS 没检查。没有修改正式代码。


下午 7:32 PST：Kevin 再次明确授权本机使用。**真实 Chrome 两独立标签的存储隔离**（独立 loopback 页面，不接触正式站点或个人数据）。A 初次 session/shared=null/null，播种后 A/A；独立 B 无 opener，初次 session=null/shared="A"，B 写入后 B/B；B 清理后 null/null；A 重新加载后 session="A"/shared=null。最终 A 清理后 null/null，两页及临时服务均关闭。确认旧共享 localStorage 会被另一个同源独立页读/清除，而同标签 sessionStorage 在本次重载中保留且对另一页隔离，支持此前两个未确认标记/页面心跳修复的存储基础。[独立测试页](night-dot-tests/tab-storage-browser-fixture.html)、[页面原样输出](night-dot-tests/tab-storage-browser-1932.txt)。仅有一般浏览器存储机制的实测，没运行完整游戏；复制标签、带 opener 的新窗口、浏览器崩溃后恢复、真实 GPU 争用、长期内存及 FPS 没检查。现有正式资源及画质不变。


下午 7:28 PST 后 Kevin 明确允许使用实机，完成**真实 Windows Chrome WebGL2 独立上下文恢复**测试。只运行 [af52e74 独立 8×8 Canvas fixture](night-dot-tests/webgl-context-restore-fixture.html)，使用 WEBGL_lose_context 对本页上下文触发两轮恢复，不是 GPU 设备重置、不运行正式游戏或改变设置。初始与两轮重建的像素均原样 [7,41,107,255]，两个旧 texture/framebuffer handle 均无效，两个重建的 framebuffer 均 complete=true/error=0/same=true；finalError=0、pass=true、errors=[]。[页面原样 JSON](night-dot-tests/webgl-context-recovery-1928.json)。实机采样开页前 `NVIDIA GeForce RTX 4080, 16376, 7254, 99, 7, 63.03`；关闭本页与本地服务之后 `NVIDIA GeForce RTX 4080, 16376, 7310, 99, 7, 63.08`。整机有竞争，这两个瞬时显存值不能归因于本页。这验证浏览器实际恢复后需要重建资源，和游戏当前主动重载策略的静态核对相符，但**不证明整个游戏已可无重载恢复，更不证明真实显存释放、整机启动加速或 FPS**；均没检查。没有修改游戏，不接触其他标签。


下午 7:03 PST：**区分切换画质的整页重载和同页资源重建（源码核对，未改代码）**。night-dot af52e74：game/main.js 3944–3972 的档位切换通过 350ms 后 location.replace 导航到新文档，而 game/gfx.js 55–69 的分辨率滑块走同页 Gx.size。后者在 main.js 773–784 调用 Fx.size，fx.js 1076–1122 会先释放旧渲染目标并重建，而且将 first 设为 true；即使物理像素尺寸相同，也不应在缺少视觉证据时跳过这个历史状态重置。菜单与暂停面板实际仅 gx/gx2 两个固定容器（main.js 3955–3966），现有 panel Map 不会因正常重复开关增加不同容器键。故未来测试将同一文档调整分辨率的资源计数与换档后全新文档的启动/整机内存分开，不把不同 renderer.info 或 performance.timeOrigin 的数直接相减来断定泄漏。
- 同时核对上下文恢复诊断：base.js 86–100 仅 tk-try1/2 使用 sessionStorage，已确认的 tk-lost 仍同源共享。main.js 567–588 将它作为恢复次数，4921 的正常运行路径又会清零；并行标签确实共享此计数，因此单页的重试上限和系统级故障记录需分别观测，不能把一次共享计数增长解释成该页自身发生相同次数。它可能是刻意的设备级防护，暂不改变。真实多标签 context loss/restore、实际旧 GPU 资源释放及显存增长均没检查。
- 本轮实际设备采样原样：`NVIDIA GeForce RTX 4080, 16376, 7261, 99, 7, 63.36`。显卡仍高负载，为避免干扰其他实验，未打开自有实机测试页；不把本轮源码核对写作实测改善，也没有修改正式资源、画质或历史帧逻辑。


下午 6:37 PST：**下一次实际 WebGL 恢复的隔离复现页已准备**。[webgl-context-restore-fixture.html](night-dot-tests/webgl-context-restore-fixture.html) 仅一个 8×8 自己的 WebGL2 canvas，手动开始时通过浏览器标准 WEBGL_lose_context 做两次自己 context 的丢失/恢复，不重启设备和其他窗口；旧 texture 及 framebuffer 句柄必须失效，全新资源重新上传同一组 4 字节并读回相同像素，逐次记录错误、恢复事件和超时。仅用 Node vm.Script 检查 HTML 中唯一脚本语法通过，原样 [JSON](night-dot-tests/webgl-context-restore-fixture-syntax.json)：browserExecuted=false,gameExecuted=false。云浏览器数据 URL 被明确拒绝（只允许 HTTP/HTTPS），此前 loopback 不通，未继续绕过或重复，实际浏览器恢复尚未执行；若用户机器空闲才用已授权临时 127.0.0.1 服务打开本页并读结果。此页仅可复现通用上下文生命周期，不是游戏内恢复、显存或 FPS 结论。正式代码不变。


下午 6:34 PST：**启动时间线证据完整性强化**。两份诊断快照均记录 performance.timeOrigin 与 capturedAt，停止观测后 capturedAt 冻结；合并摘要拒绝缺少/不同 timeOrigin 或超出任一采样结束时间的窗口，避免把两次重载误拼成一个时间线。timeOrigin 一致只是必要条件，仍需确认为同一导航。原生 PerformanceObserver callback 可报告 droppedEntriesCount，按 [W3C Performance Timeline](https://www.w3.org/TR/performance-timeline/) 的缓冲累计计数记录最近一次可见值（并非回调增量；API 缺失是 null，不等于零），与本地容量丢弃分开；不能保证浏览器之后没有再丢记录。三项独立 Node fixture 均 pass=true，含重复报告 nativeDropped=3 不重复相加、停止后时间仍30、不同/缺失原点拒绝、超出采样范围拒绝、既有历史派生数字保持一致。原样 [network](night-dot-tests/startup-network-observer-test-1836.json)、[startup](night-dot-tests/startup-observer-test-1836.json)、[summary](night-dot-tests/startup-timeline-summary-test-1836.json)。正式代码未改，实际浏览器支持各字段与新实机数据：没检查。下午 6:32 用户要求核查本机占用，RTX 4080 仍 99%、7248 MiB；WDDM 驱动未列出进程，Chrome 有仍在运行的实验室标签，未关闭任何其他人的页面，转云端。


18:26 PST：**完整启动分阶段的重叠时间口径**。新增离线 [时间线摘要工具](night-dot-tests/startup-timeline-summary.cjs)，把同一次导航的 startup-observer 与 startup-network-observer 原始记录按指定进度区间裁剪，合并嵌套入口和重叠资源区间，单列相互重叠与既未覆盖时间；长任务独立记录，绝不把未覆盖时间认定为 GPU 等待/空闲。缺失探针/丢弃计数保留；需要同一次页面的时间原点。独立 fixture 通过，第一段 wall=10、入口并集=7、资源并集=7、重叠=4、未覆盖=0、longTask 并集=6；第二段 wall=10、入口并集=3、资源并集=0、未覆盖=7。真实已归档的 03:37–03:42 第二对 4080 启动时间戳另做原样减法（不是新实测）：3%→12% 11623.699999999255→11405.900000002235 ms；66%→70% 10457.199999999255→10213.5 ms；86%→93% 12777.699999999255→13268.39999999851 ms；完整 ready 47967.599999997765→48848.900000002235 ms。早两段下降但晚段增加，整体仍未证明提速。原本的日志只有到 93% 的截断完整 phase pair，不补写未记录时间点，不将单对差值当因果。[原始 fixture 及历史派生结果](night-dot-tests/startup-timeline-summary-test.json) pass=true，[测试](night-dot-tests/startup-timeline-summary-test.cjs)。正式代码未改，最新真实浏览器同轴采样、显存与 FPS：没检查。


18:04 PST：**WebGL 恢复不能只等待 restored 事件：现有 CPU 源数据释放策略核对**。针对已确认的 24.42 / night-dot 81cca19 实际源码：surfaces.js 111–181 在材质数组上传后将 image.data 清空，原始 RGBA 数组高档 16777216、极致 67108864 字节；town.js 1333–1341 上传后丢弃静态 BufferAttribute.array（预先计算包围体）；kit.js 438、1361 在未要求保留时缩小纹理来源 Canvas 至 1×1。它们都是明确的原始 CPU 数据释放协议，不是泄漏。仓库 Three.js 实际 REVISION=159，库有 webglcontextrestored 字符串，但应用源码没有该事件处理；main.js 564–584 则明确设置 gone 并按既有规则整页重载。若直接改成恢复事件后继续画，旧 GPU 上传资源已失效且至少上述源数据已被主动释放；必须先有完整重新创建协议，不能仅解开 gone，也不能为此盲目保留全套大数组。保留现有重载设计，优先在独立通用 WebGL 测试页证明 context loss/recovery 前后资源重建和像素一致性，再有证据才讨论应用级恢复；不改正式代码。[实际源码位置和名义 CPU 字节账](night-dot-tests/context-source-audit-1800.json)，不是实测内存/显存或运行测试。18:00 本机 RTX 4080 采样 NVIDIA GeForce RTX 4080, 16376, 7237, 99, 7, 63.36；继续让出显卡。云端 chromium --version 返回可执行文件不存在，未重复尝试此前失败的 localhost 浏览器。实际 context lost/recovery、完整启动与长期内存：没检查。



17:41 PST：**最新候选累计云端 CPU/资源回归 41/41**，failed=0,pass=true。扩大统一 runner，新增 startup-network-observer 独立 fixture，保留 GPU 等待/准备场景异常恢复及其他 原有测试。测试候选 HEAD 2ec2c4d14d020f09e73c973ac8823b31b53d2b3d，明确对照固定 24.39（6911543675fadef390ff68943d7846e20da13eb7），两边 game/ clean；Node v24.24.0，native Canvas 路径也执行。不是当前 main 24.42 对照、不是实际游戏或 FPS；全套不执行 gameplay。完整 [原样测试输出](night-dot-tests/night-dot-full-1739.txt)。


17:37 PST：**完整加载的早期资源等待记录补充**。最新 index.html 有 101 个外部普通 script、0 defer/async；未发现 preload。此事实不足以证明串行网络，浏览器可能预先拉取，不能直接加 defer 或 preload 改初始化。现有 startup-observer 在 main 之前安装，只提取已存 ResourceTiming；新增独立临时页 head 诊断器提前 buffered 监听 resource，不发请求、不改生产页，与现有同步入口/async 观测使用同一 time origin；记录 fetchStart、requestStart、responseStart、responseEnd、DNS、连接、TTFB、下载、有界丢弃、navigation milestones、同源 path（丢弃 query 与跨域），缺失时明确 null。独立 Node 模拟：2 个资源入列、1 丢弃、1 跨域不收集、TTFB=5/download=1、零 transfer 不判缓存命中、stop 清监听、API 不可用时安全回退，pass=true。[诊断器](night-dot-tests/startup-network-observer.js)，[测试](night-dot-tests/startup-network-observer-test.cjs)，[原始结果](night-dot-tests/startup-network-observer-test.json)。实际设备单次检查 NVIDIA GeForce RTX 4080, 16376, 7270, 99, 7, 62.11；遵守协调，未打开任何实机页面或添加 GPU 负担，转云端。待 GPU 空闲且取得合适测试条件才进行实际浏览器 head 插桩验证；资源等待间隔不等价于完整关键路径或 FPS。正式代码未变，真实加载/网络缓存收益、GPU/显存：没检查。


17:33 PST：**真实 Windows Chrome Three.js r159 共享 BufferAttribute 释放反例**。独立、64×64 抽象三角形，固定官方 NPM 包 0.159.0（jsDelivr 分发，运行 THREE.REVISION=159）；普通两几何体分别使用独立 attribute 或共享同一 attribute。先都 render，再只显示 B 取 framebuffer；移除 A、dispose A 后重新画 B，记录原生 WebGL createBuffer/deleteBuffer/bufferData 调用及全像素比较。首次及重载两轮输出完全一致。独立属性：初始 create=2/delete=0/upload=2/bytes=72，释放后 delete=1；重画 B 不重新上传，err=0/equal=true。共享属性：初始 create=1/delete=0/upload=1/bytes=36；仅释放 A 后 delete=1；重画 B 后 create=2/upload=2/bytes=72，err=1282/equal=false（原先存在非黑色像素）。这证明通用 r159 实际渲染共享属性被一方提前释放可触发额外上传及绘制问题，dispose 事件或 geometry 数量本身不足以证实安全。不能据此宣称 Astra/Duet 卸载全部对象的具体补丁发生同样错误，必须审核共享资源是否真正无其他使用者。记录上传字节累计量，不是实时显存；不报 FPS、不改正式代码。原样 [首次](night-dot-tests/shared-geometry-1733-first.json) / [重载](night-dot-tests/shared-geometry-1733-reload.json)、[复现服务](night-dot-tests/shared-geometry-browser.cjs)。实际游戏共享关系、整组释放、上下文恢复、完整加载与显存：没检查。关闭自己测试页，停止服务。


17:29 PST：**Astra 第四轮资源回滚审查（通用合成测试）**。用户转发 ae70478 核心 try/wear/catch/off/throw，未提供完整最新补丁；以下使用独立合成资源、已读 off 清理顺序，非实际 Three/WebGL。注入消费者连续三次失败，正常 cleanup 时每次 live=0、queued=0、其他对象队列=1、empty=true，下一次成功 live=2、queued=4；普通回滚及队列隔离在此 fixture 成立。注入首次几何资源清理抛异常，首次残留 live=2/queued=4，重试后 live=4/queued=8；注入第二资源清理异常，首次残留 live=1/queued=4，重试 live=3/queued=8。两个清理异常都遮蔽了原始 consumer failure，且未重置模型引用；其他对象队列保持1。建议通用资源事务清理时隔离逐个释放的异常，并保证队列、可见引用等清理最终执行；不要将可能失败的清理路径当成功，保存原始错误和清理错误。仍需实际源码和真实 WebGL 验证共享资源、上下文恢复及已上传缓冲。仅合成反例，不证明实际游戏监听器会抛出或真实显存泄漏。无正式代码改动。[脚本](night-dot-tests/astra04-rollback-review.cjs)、[原始 JSON](night-dot-tests/astra04-rollback-review.json)。


17:17 PST：**Astra 06 独立通用缓存恢复二审**。限定审查用户提供的 2789f2a 实际代码，未执行对方脚本/攻击或飞行功能。逐条复核 05 反例并只用独立合成数据状态机执行 06：期望64字节，0/31/32/47/48/63/65 全部不发布任何视图（bad=1,busy=0），替换有效数据后7/7 恢复；旧异步读取返回期间替换状态对象、先完成新读取，旧对象 on=0,busy=0,bad=0、新对象 on=1,firstValue=2313。原反例确认修复。新的边界：通用 consumer 模拟在获取资源后抛异常，第一次 owned=1,on=0,bad=1，重试成功但 owned=2，表明读取成功后资源发布阶段仍需自己的事务式清理；非实际 WebGL 泄漏证明。静态看到 wear 在 on=1 前已写 geometry 并入队。长度完全相同但内容替换可被接受（firstValue=771），长度检查不是完整性校验；内部不可变 Blob 状态下不必盲目引入哈希，只有确有外部/持久缓存损坏风险才加。实际浏览器内存压力、真实上下文恢复、实际显存、完整加载、FPS：没检查。[原始 JSON](night-dot-tests/astra06-data-lifecycle.json)，[通用合成复现](night-dot-tests/astra06-data-lifecycle.cjs)。无正式代码改动。


17:03 PST：**Windows Chrome 原生 WebGL2 诊断器验证**。仅自己的 128×128 清屏页，真实 WebGL2 context，实际浏览器方法包装/恢复并对比两次（首次与重载）；两次 missing=[]、nativeError=0、restored=true、返回值42/7；每轮测试调用 compile=1,render=1,fences=3,polls=1,deletes=3，分别正确记录首次已观察 signal、未观察即删除、停止时尚未观察。原样首次 fence elapsedMs 245.59999999962747，重载 10.599999999627471，均为第一次轮询便已 signaled。**10ms 定时轮询首次未及时观测，而 GPU 何时完成未知**；观测间隔包含提交、队列和调度，不能当 GPU 执行时间；单次甚至抽象清屏也出现接近 0.25 秒的间隔，不能归因于游戏。实际渲染线程/合成/显示时间仍需另行同轴数据。原生 context lost、完整应用、GPU 独占、显存、实际 FPS：没检查。两个原样浏览器 JSON [第一轮](night-dot-tests/webgl-observer-1703-first.json)、[第二轮](night-dot-tests/webgl-observer-1703-reload.json)；[复现服务](night-dot-tests/webgl-observer-browser.cjs)。已关闭自己的测试页并停止临时服务，正式代码不变。


17:00 PST：**Astra 05 交叉审核（通用 Blob 数据恢复）**。收到实际 ZIP，静态检查 f1bc1b6.diff 及原测试 bring.cjs；仅运行独立合成 Uint8Array/Blob 复现，不运行对方脚本或游戏。原测试覆盖读取抛异常但没有覆盖读取返回长度错误。期望 64 字节时，32/47/48/63 字节候选先写第一部分视图后 RangeError；即使替换为正确数据，第二次因首字段已存在而跳过读取，4/4 仍未恢复（bad: 2）。0/31 字节未留下首字段，正确数据重试成功；64 字节正常输入两版一致；65/128 字节候选保留了超过预期的底层缓冲，基线固定 64 字节。基线短读取本身也不正确：静默零填充，并非可靠校验。建议在通用数据解码层验证长度并在全部视图成功创建后一次性发布状态；区分异常退出和已完成，加入截断、过长、有效重试和失效事务测试。此为合成异常输入反例，不证明实际内部 Blob 会截断；不改正式代码。几何资源释放补丁仅静态审查：原 1200 轮 mock 只验证事件，不验证共享属性的实际 WebGL 缓冲所有权；需要独立抽象 WebGL 测试。真实场景、浏览器长帧、显存、实际 FPS：没检查。[原始 JSON](night-dot-tests/astra-blob-review.json)，[独立通用复现](night-dot-tests/astra-blob-review.cjs)。


16:32 PST：**真实 Windows Chrome Web Worker 启动与传输开销**。仅本地独立合成数据页，每次生成 2097152 个 Uint32（8MiB），交替顺序六对冷 Worker 与直接计算、六对热 Worker transfer 与 structured clone，12/12 比较完全一致；Worker 全数 terminate，Blob URL 释放，测试页关闭，服务停止。直接计算原样 ms：3.900000000372529、3.800000000745058、4.2999999998137355、4、3.3999999994412065、3.300000000745058；冷 Worker（构造到消息到达，不含 terminate）原样 ms：349.3999999994412、33.09999999962747、74、52.5、11.900000000372529、7.199999999254942，6/6 较慢；热 transfer 5/6 短于 clone，但不是每次都快。 [完整原样 JSON](night-dot-tests/browser-worker-1632.json)；[可重复本地服务](night-dot-tests/browser-worker-eval.cjs)。证据仅为小计算及传输，不能外推完整加载。真实独立任务重叠、实际游戏资源迁移、完整加载收益、内存收益、GPU/FPS：没检查。暂不因冷任务使用 Worker，不改正式架构。

16:13 PST：**真实 Chrome IndexedDB 实测（独立合成字节）**。终于通过自有仅 localhost 的临时 Node 服务，在 Kevin 的 Windows Chrome 实际运行浏览器存储 API；初始隔离环境连接超时，经明确只开放本地测试服务后成功，不动其他窗口、不传输私人数据。两次创建不同测试数据库，16MiB 和 64MiB，分别冷写一次和热读五次，每字节核对全部相同，两次数据库清理均 true，已关闭自己的测试页和服务。数据库打开 355.5 / 49.39999999944121 ms；64 MiB 两次冷写 85.30000000074506 / 84.80000000074506 ms，热读第一组 44.69999999925494、37.90000000037253、52.39999999944121、55、36.69999999925494，第二组 40.89999999944121、56.90000000037253、36.700000000186265、90.90000000037253、59.5。[完整原样 JSON](night-dot-tests/browser-idb-1613.json) 和 [可重复本地测试服务](night-dot-tests/browser-idb-eval.cjs)。与之前 Node 生成成本不同设备/运行环境，不做直接收益结论；单次冷开库的变化本身足以抵消小功能节省，若以后多个纯生成数据共享开库并真正有净收益才能考虑，无生产缓存。实际游戏数据、版本更新失效、配额压力、冷启动/完整加载、GPU、FPS：没检查。用户电脑同时有其他测试，数据不当独占性能基准。


16:04 PST：**GPU 等待独立观测工具**（仅临时测试页，不改正式渲染代码）。前面的 100% 进度条仍显示显卡准备 69% 的实机现象提示应区分提交和等待；[gpu-wait-observer.js](night-dot-tests/gpu-wait-observer.js) 只包装原有 renderer.compile/render、现有 WebGL fenceSync/getSyncParameter/deleteSync，记录调用内 wall time、从已有 fence 返回到首次看到 SIGNALED 的时长，以及取消/丢失/停止原因；不发起额外 GL 命令或查询、不改变顺序、不记录游戏内容。临时开发页加载于 Fx 定义和 main 之间，DOT_GPU_WAIT.snapshot()/stop()，与其他插桩分别运行。合成 mock 注入 270 ms 的观测间隔、40 ms 未观察到信号便删除、1 ms contextlost，分类正确，原调用计数 compile=1,render=2,fence=3,polls=2,delete=2；有界缓冲丢弃6条、5个未完记录，停止未完记录归为 observation-stopped 并恢复方法；缺少/不可写 API 和重复 init 检查通过。[原样 JSON](night-dot-tests/gpu-wait-observer-test.json)。**fence 观测 wall 不是 GPU execution**，包含之前 GPU 队列、主线程和轮询调度，不能把间隔减 JS 当作显卡时间；真机应结合当前标签状态、Long Animation Frame 和 OS GPU trace 对时。实际浏览器可用性、插桩开销、GPU trace、真实停顿和 FPS 均没检查。没有正式代码变更。


16:00 PST：**显卡准备失败后的临时场景状态恢复**（功能健壮性，不是加速）。Fx.warm 的第二轮准备将场景中的对象/父组临时隐藏或打开、缩小 drawRange、临时变更 material/frustumCulled/count/instanceCount；先前若设置目标、进度回调、fence、遍历或记录中途抛错，外层虽清理准备专用资源，但部分状态未还原。此次在同一块内加对应 try/finally，正常调用顺序与旧版一致，失败才补还原全场景原始可见性。测试实际 Three.js 普通几何和 mock renderer，不运行游戏：normal / draw-caught 两种原样 draw trace、统计和最终状态相同；traverse、target、pen、log、fence、progress、know 七种错误均保留原异常，oldRestored=false→newRestored=true，临时 target 释放 1、端口关闭 2。 [原样新 fixture](night-dot-tests/warm-scene-state.json)，[旧资源清理测试复测](night-dot-tests/warm-resource-recheck-1600.json) 通过。真正 GPU contextlost 时原代码故意等待重载的路径不变；未验证浏览器/驱动异常恢复或着色器编译时间、正式画面、加载/FPS。改动独立可撤回；不调整 shader、TAA/MSAA、游戏内容与飞控。

15:36 PST：完整累计 CPU 回归 38/38，failed=0，pass=true；测试提交 a7990286e071a5a069747222c3c468667c897ea1，固定 24.39 基线，两边 game/ 干净（测试器核对版本与工作树）。[原始完整输出](night-dot-tests/night-dot-full-1530.txt)，包含两种跨标签诊断、独立计数和 60 次 resize 检查。此非真实 GPU、完整游戏或 FPS 结果。


15:30 PST：**多标签的显卡准备记录也隔离**（接 14:30 心跳修复，不改变渲染算法）。在 base.js 的 G.save/G.load 只将 tk-try1 和 tk-try2 两个未确认的准备标记改为同标签 sessionStorage；确认后的 tk-bad2、其他所有用户设置和既有恢复规则保持。原来同源的 A 正在准备，B/C 新开可先后读走同一未确认标记，旧逻辑把它当作同一标签重复失败加入 BAD，未来可能误跳过绘制准备；另标签关闭也会清掉别人的记录。用现有 base/fx 通用 bookkeeping 片段及不对应任何实际程序的 opaque generic-marker 合成复现：旧 B 首次 [], C 第二次 ["generic-marker"]、confirmed="generic-marker"；新 B/C 均 []、confirmed=null，另标签清空时 markerPreserved false→true；同标签重复确实仍 ["generic-marker"]，之后独立标签仍读到已确认记录；普通设置仍共享，旧未确认历史不移植，Storage 禁用不借用共享标记。[原样 JSON](night-dot-tests/tab-warm-marker-isolation.json)。变化仅是误归因防护，不声称 GPU 停顿已修好或画面提升；不能消除已有 BAD 记录，也不改真正 contextlost 的处理。复制标签/opener、浏览器关闭恢复的 sessionStorage 行为、实际 GPU 多标签、真实画面/FPS：没检查。该提交可单独撤回。正式 TAA/MSAA、飞行及内容不变。


15:00 PST：**缓存成本评估，不改架构**。实际公开 main 四个静态资源 HEAD 均 200、cache-control=max-age=600、有 ETag/Last-Modified；tokyo.json 166495、mask.png 143488，Surfaces.load 的 25 个本地 JPEG 总 9867539 字节（16 个 mat JPEG 为 4966544 字节），已有普通 HTTP 缓存，不应直接把所有资源重复放 IndexedDB。[公开响应和资源大小原样](night-dot-tests/public-asset-cache-1500.txt)。实际 mats() 16 张 JPEG 通过 native Canvas 生成 512/1024 的纹理；测试 Node 未压缩文件与 zlib deflate level=1 缓存候选，不是真 IndexedDB。512 生成 16777216 字节、压缩后11268850，1024 为67108864→41928972；压缩耗时 423.3722630000001 / 1540.9683169999998 ms。两规格各 5 次新生成、暖文件读及解压全部逐位相同，且元数据相同；未压缩暖读 10/10 较快，而压缩读+解压 0/10 较快（含验证前读取/解压；生成与读轮流）。极致首对生成150.76606700000048、暖 raw 49.43505000000005、压缩恢复422.6676289999996 ms；极致五次生成 100.46160600000076 到 150.76606700000048 ms 的局部规模远小于实际整机启动的秒级阶段，缓存一个64 MiB 的大数组需要额外配额、同时内存、写时/失效及正确回退，正常原始 JPEG 已小得多。资产内容、大小档、生成源/Three版本等键纳入候选，变更必失效；截断压缩拒绝，raw 长度检查。临时文件已清理。[全部原样 JSON](night-dot-tests/material-cache-evaluation.json)。结论：目前不采用压缩持久缓存，未压缩只值得在真实浏览器独立测量后考虑；未验证 IndexedDB 配额、交易延迟、GC、实际 HTTP 命中、整机加载、GPU 上传或 FPS。没有正式代码改动。


14:43 PST：**渲染资源生命周期新增两项验证，不动正式渲染代码**。直接提取 24.39 基线及当前 Fx.size，使用真实仓库 Three.js 的 WebGLRenderTarget / DepthTexture CPU 端对象（mock renderer，不实际分配 GPU 资源）模拟 60 次连续尺寸变化，包括最小尺寸、相同尺寸、不同分辨率和既有配置；保留 TAA/MSAA 参数，不修改算法。两版原样：created=718, disposed=703, depthCreated=60, depthDisposed=59, materialFactories=4, pipelineFactories=3；最后存活 15 个 target、1 个 depth，与当前配置对应，每次旧 target 均发出 dispose，所有目标描述和 uniform 引用一致。证明普通 resize 源码路径不会仅因重复调用而留下未 dispose 的可达 target；不证明 driver 已释放显存、也不验证异常构造路径。[原始 JSON](night-dot-tests/render-target-lifecycle.json)。另新增 [renderer-resource-observer.js](night-dot-tests/renderer-resource-observer.js)，临时开发页只挂 Fx.init，以手动 mark 记录同一时钟下 geometry/texture/program 计数、画布尺寸、可用 JS heap，以及 context lost/restored 事件；不渲染、不自动重载、不改变配置、不保留旧 renderer，不按这些计数估算 VRAM。mock 记录 2 次 init，纹理计数 null,30,30,35,35,35,40,40；16 条有界记录、丢弃 16 条、原函数返回值和异常保持，旧/新事件监听移除并支持重复安装。[原始 JSON](night-dot-tests/renderer-resource-observer-test.json)。今后实机需在稳定菜单、设置打开关闭、非攻击性视觉场景重启及空闲后逐点标记，对照独立 GPU 计数。完整游戏重复重启、实际 WebGL context、GC/显存、真实加载/FPS：没检查。


14:30 PST：**多标签共用 localStorage 导致误报“网页整个死掉”**（功能修复，故意改变诊断行为，不改视觉/物理）。实机多方并行测试时，两次打开新页均见旧黑匣子提示而本页最后正常进入菜单；单凭提示不能证明别的页真的崩溃。代码 game/main.js 的 pen()/black()/pagehide()/bye() 原先读写同源共享 tk-cur，打开第二独立标签会把第一标签仍在写的心跳误报为死掉，并将 tk-lost 置 1；任一标签正常关闭又能清掉另一个标签的心跳。现仅 tk-cur 改为同标签 sessionStorage，读取/写入失败安全跳过、不回退共享心跳；同一标签异常重载的现有版本/短加载过滤和通知逻辑保持，正常关闭和热替换清本标签记录。未更改显卡恢复、其他共享设置、tk-try2、TAA/MSAA、飞控或模型。用真实源代码片段和两独立模拟存储复现：[原始 JSON](night-dot-tests/tab-heartbeat-isolation.json)：旧独立新标签 falseDead=1, lost="1"，新 falseDead=0, lost=null；旧另标签 pagehide 后 notePreserved=false，新 true。同标签异常重载 dead=1，正常 pagehide/热替换/短加载/旧版本/Storage 禁用均 dead=0；禁用时共享历史记录不动。此为功能正确性，不是 CPU/整机加载/显存/FPS 优化。风险：sessionStorage 在浏览器整个关闭、崩溃后恢复、复制 tab 或带 opener 的新窗口有不同恢复行为，跨标签历史心跳不再作为死亡证据；真实新旧双标签及浏览器崩溃恢复、并行 tk-try2 等独立问题：没检查。若对新标签也必须保留异常历史，需要独立会话标识和存活检测另做验证，不应把任一同源标签的心跳判成新页的事故。撤回该单一提交即可。

14:24 PST：第二次实机检查重点为显存竞争及设置面板实测（不重复单纯加载）。用户允许三个 AI 同时使用。4080 整机采样按实际原样：开页前 16376, 5585, 99, 12, 52.46；加载 86% 时 16376, 6080, 82, 9, 50.70；菜单准备好并打开/关闭画质细调后 16376, 7646, 73, 7, 52.03；关闭自己标签后 16376, 5544, 83, 6, 56.47（列依次是总显存 MiB、已用 MiB、GPU%、显存控制器利用率%、温度）。特别注意实际截图显示进度条 100% 时仍在显卡准备 69%，不能把进度条满当作完整完成，后来才确认菜单渲染；画质细调打开有 11 项滑块，关闭恢复菜单，没改数值，仍极致。 [原始记录](night-dot-tests/real-gpu-contention-1424.txt)；这些是整机瞬时数据，三方同时检查，不能把显存差值归至本页或证明无泄漏，真实独占加载/FPS/单页显存：没检查。此次为公开 main 的功能观察，不是 night-dot 新旧对照。

14:20 PST：用户重新开放 Windows 电脑并允许与 Cloud 各自开测试窗口。独立 Chrome 打开公开 main 24.42 极致画质静态菜单，加载进度实际由 66% → 98% → 100%，主画布 2034×1156，菜单已到达；最后控制台出现 `THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN`（原样日志截断），未追查模型。页面还显示历史黑匣子提示（不是本次确认的失败）。[原始观察](night-dot-tests/real-menu-check-1420.txt)。可能同时有其他测试/程序，未做隔离、未计精确整机时间，GPU/FPS/显存/停顿归因和 night-dot 对照：没检查。测试结束仅关闭自己的标签页。

14:06 PST：累计完整 CPU 回归跑完：34/34，failed=0，pass=true；被测分支提交 1742118f6fb2b9c037c23bd38d52c88d8e63dca5，固定 24.39 基线 6911543675fadef390ff68943d7846e20da13eb7，两边 game/ 未改动。原样 [完整输出](night-dot-tests/night-dot-full-1400.txt)。属于离线、Canvas、mock 生命周期和逐位检查，不是实机整机性能。



14:00 PST 补充：**运行间隔观测（独立诊断，不改正式代码）**。Kevin 转来的 Duet 实测作为参考（不是 Dot 实测）：普通运行也出现 0.25–0.33 秒停顿，JS 3–76 ms；保存、反射、拍照、阴影并没有足够证据解释，其他程序、窗口状态、显存占用均是混杂因素。这不证明 GPU 或 GC。为后续干净的浏览器检查提供 [runtime-gap-observer.js](night-dot-tests/runtime-gap-observer.js)：仅在临时普通视觉页面额外加载，自同一时间原点记录 rAF 时间戳与真正回调到达时间（两者分开）、visibility/focus 变化、Long Task/Long Animation Frame（按实际支持情况）、每 5000 ms 可用 JS heap；默认只记 >=200 ms 间隔，四个有上限的缓冲区输出丢弃计数，停止即取消回调、移除事件与断开 observer，不采集输入、游戏数据或上传。用 DOT_RUNTIME_GAPS.stop() 导出原始对象，重启用 startRuntimeGapObserver()；默认观察可见/聚焦的静态画面，隐身/失焦单独列，记录不足标 unknown。合成 fixture 原样结果：[JSON](night-dot-tests/runtime-gap-observer-test.json)，四个 rAF 间隔 267、1001、270、4410 ms；首个对应真正回调间隔 270 ms，与两个事件重叠（65、90 ms，不相加归因）；第二个识别期间隐藏再恢复；第三个没有重叠记录，不能据此认定 CPU 无事。缓冲 16 条、丢弃 14 个间隔/45 个状态事件，历史丢失标 unknown；stop/restart、无 API 和 observe 失败检查通过。浏览器、真实停顿、探针开销、GPU trace、实际内存/显存/FPS：没检查。后续应在干净、稳定前台窗口对照探针开关，并另用浏览器 Performance/系统 GPU trace，核对同一时间轴；不能用“总间隔减 JS”充当 GPU 时间。

13:40 PST：Worker 可行性实测（非正式架构）。用现有真实纯 CPU 噪声纹理 G.noise2、仓库 Three.js 和固定 24.39 基线，独立 Node worker_threads 模拟分线程；完整 8388608 字节（4194304 个 half-float）及纹理参数逐位一致，转移后发送端 buffer.byteLength=0。两轮各 5 对单任务冷 Worker 和 5 对与固定独立 CPU 工作交叠：冷启动 0/10 较快、交叠 0/10 较快（含模块初始化、传输、调度、关闭），而单独同尺寸暖 Worker 传输与复制比较 12/12 对 transfer 更快。第一轮冷 Worker 首对 main wall 50.383110999999985 ms 对 Worker totalWall 199.69725999999997 ms；交叠首对 144.123693 对 145.42591400000015 ms。原样 [第一轮](night-dot-tests/noise-worker-evaluation.json)、[第二轮](night-dot-tests/noise-worker-evaluation-repeat.json)。结论：当前这个约数十毫秒的独立任务不值得因并行改架构；若以后有数秒级真正独立阶段，优先转移 ArrayBuffer 而非复制，但必须实际浏览器对照。G.noise2 现同步创建共享 uniform，移动到异步会引入就绪依赖；此次不改游戏，不声称 Web Worker/主线程响应/FPS/显存收益。8 MiB 的生成值也只能作为 IndexedDB 读写候选，未测真实 IndexedDB 冷写/热读或缓存失效，不采用缓存。

13:34 PST：通用 shader 预热资源生命周期修复（fx.js，Fx.warm），不改变预热的编译/绘制次序、次数、质量、等待条件或 TAA/MSAA。旧代码正常结束没有显式关闭 MessageChannel 端口或 dispose 自有临时点几何，异常时临时 8×8 render target / GPU fence 还可能未显式释放。仅在 finally 清理本次拥有的对象；共享屏幕几何与材质不释放，原有 context-lost 记录等待不改。10 次合成预热、真实 Three.js 几何但模拟 renderer/GPU：旧→新端口关闭 0→20、临时几何 dispose 0→20，40 次绘制、40 次 fence 和进度次序相同；临时 target 正常释放均 10，旧/新共享几何 dispose 均 0。7 个异常场景（compile、进度回调、context 获取、绘制、flush、fence 查询、dispose）新闭环释放且原错误不变。第一次测试替身遗漏 flM，未实际进入预热，属无效测试，已保留并修正断言；最终原样 [warm-resource-release.json](night-dot-tests/warm-resource-release.json)，[无效测试](night-dot-tests/warm-resource-fixture-invalid.json)。波纹字节和启动观察器、101 脚本复核通过；第一次关联测试缺固定基线，补齐后通过，原样 [整合](night-dot-tests/warm-resource-integrated-1330.txt)。这是资源释放调用证据，不是实际页面重复启动、显存/JS heap 降幅或整机提速；实际 Chrome、GPU、整局没检查。

13:17 PST：按用户新重点，完成完整启动关键路径源代码核对与独立菜单启动观察器。不改游戏文件。真实日志此前已经证明 So.make 9401 / 9995.60000000149 ms、Gn.make 4415.5 ms、Vs.load 5447.900000002235 ms、City.build 468.69999999925494 ms（后一轮）；日志含异步等待/嵌套，不可把所有函数相加。当前浏览器没检查，以下是静态分析和测量设计，不是最新 RTX 实测。

- **3%–12%**：main.js 的 City.load 与材质及数据准备由 Promise.all 并发启动；City.load 内部从 fetch/解码、掩码读回到 So.make、通用地表初始化，才到 12%。真实旧日志 mask warp 起止原样 1947.199999999255 → 11591.800000000745；这些同步 CPU 工作在主线程会阻挡 Promise 回调和进度绘制，Promise.all 本身不等于 JS 多核并行。不能从单个函数加速推定整个阶段节省同样时间。
- **66%–70%**：city.js 2331 后 Gn.make 仍属于 City.load；其间按批次 await breathe；main.js 590 的 Promise.all 完成后才 await Vs.load，之后 City.build 才 bar(0.7)。因此这段包含 Gn.make、其它未完成分支、Vs.load 和 City.build。Lm.ready 被调用两次，但 land.js 819–834 的 WAIT 复用同一个 fetch promise，不能把调用次数当作重复下载。不要贸然把依赖全局数据的初始化改并行。
- **86%–93%**：main.js 先按固定顺序进行资源初始化（包括 Dk.load 等异步资产准备）；bar(0.93) 后才进入 Fx.warm。因此这一段不能直接归因为完整 shader warm。GPU 提交、驱动等待与 CPU 阶段归因需要共同时间轴，不用 0.3 秒的空档猜原因。旧 4080 两对整体启动未证明变快，保留局部成果、整机收益待验证。
- **可复用诊断**：[startup-observer.js](night-dot-tests/startup-observer.js) 只在独立临时菜单测试页（复制 index.html，同目录插入 `<script src="../reports/night/night-dot-tests/startup-observer.js"></script>` 于 main.js 前，HTTP 服务器根目录为仓库）启用；不运行玩法/自动攻击实验。使用相同质量、分辨率和浏览器配置，菜单就绪后执行 `JSON.stringify(DOT_STARTUP_TRACE.stop(), null, 2)` 复制输出。记录同一 performance.now 轴的同步入口、Promise 完成/异常、进度、long task、可见性、同源资源请求与可用 JS heap；不采集用户私人数据、不上传、不强制 GC、不改变正式画质、不声称监测 VRAM 或 GPU。同步入口不是整个函数 CPU 耗时；重叠 Wall 时间不能相加；资源记录受浏览器缓冲区限制。关闭时取消观察并恢复尚未被其他原代码包装的函数。确定性模拟覆盖同步/异步返回、嵌套重叠、抛错/拒绝、回调 this、原 Promise 身份、停止/二次安装、缺少 API、脚本自动安装；[原样结果](night-dot-tests/startup-observer-test.json) **pass=true**。仅工具，不修改游戏。
- **下一步可证实实验**：GPU 可用且用户重新明确许可后，以 A/B/B/A 交错顺序、同一固定质量/分辨率、记录 GPU 占用和浏览器前台，分冷缓存/热缓存而非混在一起；记录从导航至菜单可用总时间及各阶段，不用叠加 inclusive 计时。同步采集 DevTools Performance trace（主线程、浏览器 GPU/合成轨、GC、长任务）和相同时间轴的观察器。若 0.3 秒空档与长任务、GC、资源等待或后台事件对齐，才分别归因；GPU 阶段另用非阻塞 GPU 时间查询、检查有效性及延迟，不将 JS wall time 当 GPU 时间。两个测试版本都安装同样诊断，并另用未插桩启动核验开销。内存用相同启动和空闲时刻的 JS heap、renderer 资源计数及操作系统 GPU 内存，不能用资源数量推算显存。
- **Worker/IndexedDB 初步判断**：仅考虑纯 CPU 合成纹理等与共享场景对象无关的数据计算；先测序列化/转移、启动延迟及峰值内存，保留逐位相同。So.make 目前与地图共享状态/顺序耦合，不能直接整体搬 Worker。IndexedDB 仅值得评估稳定、版本化、输入/画质键全齐的纯生成缓存；需要冷写、热读、失效、配额/错误回退验证，不缓存运行中状态或强制持久化大纹理。当前没有证明其净收益，未改架构。
- 当前 F-22 视觉异常仍未修（保护模型），TAA/MSAA/飞控/画质不修改；真实 GPU、实际页面运行、连续重启/资源恢复没检查。用户要求的新重点已更新持续任务，后续优先找真正影响整机的证据而非刷局部测试数量。

13:11 PST：512² 地表材质组也在失败后停止剩余无效像素处理，不改变独立 Canvas 的正常路径。9 个模拟失败（解码、尺寸、像素读取 × 首/中/末层）保留原错误；首层解码或尺寸异常旧版仍创建 2 个 Canvas，新版 0；首层读取异常旧版 3 个，新版 1 个。成功 1048576 字节同 24.39/前版完全一致，真实 JPEG 512² 的 3145728 字节、1024² 的 12582912 字节逐位一致，极致失败路径及 101 个脚本通过。仅故障资源改进，不宣称成功加载提速。[原样失败记录](night-dot-tests/ground-small-failure.json) / [整合](night-dot-tests/ground-small-integrated-1310.txt)。实际浏览器内存及画面没检查；回归清单增至 31 项，完整扩展版尚未重跑。

13:01 PST：最新干净候选 `4b2fecb` 对固定 24.39 基线，扩展完整版 **30/30 通过、0 失败**，包括两个地图资源/掩码测试及全部 16 个快速项。原样 [night-dot-full-1300.txt](night-dot-tests/night-dot-full-1300.txt)。本提交仅记录证据，无游戏代码变化。实机整局、画面及 FPS 没检查。

12:03 PST：一键回归工具现在先确认候选与 24.39 基线的 game/ 工作树均干净，避免把未提交修改的运行结果误标为某个提交号；不限制报告/日志改动。临时工作树验证：候选已跟踪文件被修改，exit=2；基线出现未跟踪游戏文件，exit=2；干净游戏目录的扩展快速版 **16/16 通过、0 失败，exit=0**，候选为 `3f072ab`。原样 [runner-preflight-1200.txt](night-dot-tests/runner-preflight-1200.txt)。仅验证工具，不改游戏；扩展完整版 30 项尚未重跑。

11:33 PST：修复地图资源加载失败时未释放已解码 ImageBitmap 或备用 Canvas 的问题；不改地图数据、绘制、像素读取或游戏逻辑。7 个确定性模拟场景：正常 1024 字节掩码及资源调用次数相同；JSON 在图片前或后失败时旧版 close=0、新版 close=1；Canvas 创建或绘制失败时同样关闭图片；绘制/读回失败时新版释放 Canvas，错误内容和原传播方式相同。另原有 6 种尺寸条带读取回归共 38326036 像素通过，101 个脚本检查通过。[原样故障测试](night-dot-tests/map-resource-failure.json) / [整合](night-dot-tests/map-resource-integrated-1130.txt)。没有测真实浏览器内存与启动速度。新增两个测试至一键清单，扩展全套未重跑。

11:05 PST：针对合并三个新改动后的 `189f9c3` 扩展完整版回归 **28/28 通过、0 失败**（包含 14 个快速项）；[完整原样输出](night-dot-tests/night-dot-full-1100.txt)。另核对 24.42 main 到当前分支的文件差异，F-22 系列文件、sim.js、feel.js、warn.js、snd.js、atc.js、lines.js 和 index.html 无差异；5 个页面 CSS 引用字体均存在且 WOFF2 签名、声明长度正确，[原样检查](night-dot-tests/night-dot-source-check-1105.txt)。这不是实际 Chrome 字体渲染、游戏整局、撞击结果或 RTX 4080 帧率测试。

10:33 PST：发现画质设置读取旧存储时的类型转换错误，`null`、空字符串、布尔值等被全局 isFinite 当作数字，可能把分辨率从默认 1 变为 0.5。仅对真正数值/历史有效数字字符串继续原来的 clamp，其余无效字段使用原默认值。9 种有效或空存储场景与 24.39、上一版的全部设置/光照 uniform/LOD 数值一致；10 种无效字段场景中 7 种修正，混合存储有效值保留。正常用户设置、默认值、画质档数值不变；只在无效存储时改变结果。模拟 60 次画质面板重建、6 种尺寸更新场景及 101 个入口脚本均通过。[原始故障测试](night-dot-tests/gfx-storage.json) / [整合](night-dot-tests/gfx-storage-integrated-1030.txt)。未检查用户实际存储或浏览器画面。

10:03 PST：512² 材质层加载失败时，不再给已经无法上传的数组做后续 Canvas 绘制/读取，立即解除 16777216 字节数组引用（未量浏览器内存）。6 个确定性失败场景（首/中/末层，解码/像素读取）保留同一错误和占位贴图；首层解码失败后旧版仍创建 15 个 Canvas，新版 0；首层像素读取失败后旧版额外创建 15 个，新版 0。成功路径 16777216 字节逐位相同。实际 JPEG 两档 16777216 / 67108864 字节、极致失败路径和入口 101 脚本均重新核对通过。实机未检查。[模拟故障原始结果](night-dot-tests/material-small-failure.json) / [整合原样](night-dot-tests/material-small-integrated-1000.txt)。一键工具新增本项和大气柱固定采样回归；扩展后全套未重跑。

09:34 PST：天空一次性大气柱表生成预先计算固定角度、积分采样系数，保持原乘除顺序；表 122880 字节完全相同，16 个天气预设的 786432 个 half-float 字和光照数组同 24.39 与上一版逐位一致。两轮 CPU 局部计时 21/24 对较快，但仅一次性表生成约数毫秒，优先级低，不宣称整机速度改善。[第一轮](night-dot-tests/sky-columns-samples.json) / [第二轮](night-dot-tests/sky-columns-samples-repeat.json)。真实浏览器、GPU、整局没检查。

06:36 PST：最新晴天光照提交 `45579fd` 的四套天气回归及噪声、波浪纹理回归均通过，101 个入口引用的本地脚本全部存在且 node --check 通过。第一次命令误用了不存在的测试脚本名 noise-row-generators.cjs，改为正确的 noise-stream.cjs 后通过；原始错误与最终输出一并保留。[整合原始结果](night-dot-tests/sky-integrated-0634.txt)。24.39 对照中的晴天四预设组五对计时均快于基线，非全游戏启动时间；实际 Chrome、GPU、整局没检查。

07:06 PST：画质面板旧控件清理与重复尺寸更新两项修复的模拟回归均通过，全部 101 入口脚本仍存在且语法通过；[原始整合记录](night-dot-tests/gfx-integration-0705.txt)。没有实机内存、GPU 或完整网页运行新结果。

07:38 PST：海岸掩码 backing buffer 复用方案提交后，nearMask、sweep、noise 三套回归和 101 个入口脚本语法检查均通过。[原始整合记录](night-dot-tests/shore-integrated-0737.txt)。未测真实启动或 GPU；另两个不稳定方案已分别记录并撤回。

08:05 PST：极致地表亮度缓冲复用方案已提交，原生 Canvas 实际 JPEG 与模拟材质测试均通过；另外 16 层材质贴图两档原有回归及 101 个入口脚本语法检查通过。[原始整合结果](night-dot-tests/material-integrated-0805.txt)。确认显式新分配减少，未确认整机性能改善。

08:36 PST：新增静态实例索引同一遍生成及贴图解码失败清理；实例回归、材质错误模拟/实际 JPEG 以及 101 个入口脚本检查通过。实际 Chrome、GPU 和整机加载情况未检查。

09:06 PST：新增一键复跑工具 [verify-rendering.cjs](night-dot-tests/verify-rendering.cjs)，针对最新 `5514bc1` 的 quick 12/12、full 25/25 均通过（full 包含 quick 的 12 项）。25 项均检查断言、退出码与 pass 标志，基线固定 24.39。原样 [quick](night-dot-tests/night-dot-quick-0901.txt) / [full](night-dot-tests/night-dot-full-0902.txt)，本轮整合不改变任何游戏文件。仅为 CPU/原生 Canvas 和模拟资源验证，不能代替实机整局测试、画面或帧率对照。

## RTX 4080 实机证据（03:01 PST）

用户授权后独立本地克隆 night-dot `29a7760c791b7df7569e0873431486f9077c5b55`，原版以 24.42 / ultra / 2238×1050 载入，五个模式自动测试达到 LAB DONE。启动前 GPU 有约 39% 其他负载，**不属于干净的 A/B 对照**，不将此轮帧数宣称为优化效果。[原始摘要全文](night-dot-tests/rtx4080-24.42-before-hud.txt)。实测发现 Hud.map 第一次生成底图占 205.8 ms，另有 66099 顶点的几何第 10266 顶点非有限；`main.js:735` 是全场景预计算包围球调用，并非几何产生位置。自己的测试页和服务器均关闭。

03:12 PST 同一台电脑使用最新 `c724e0ee7927cf8b29a53c2c7689dfca774c6819` 另一个本地端口复测，启动前 GPU 1%（1766 MiB），仍是 ultra/2238×1050，五模式达到 LAB DONE。Hud.map 首次 self 从前轮 205.8 ms 到本轮 23.6 ms；该停顿的整帧由 247.1 ms 到 105.6 ms。只有各一轮、GPU 环境和 profiler 设置不同，不作干净 A/B 或帧数结论。诊断确定异常几何来自 SkinnedMesh/Group，含索引 176472 与 aM/aK/skinIndex 等属性；另一停顿细分出 Ax.tend self 38.5 ms。末尾 jet 出现约 1 秒间隔的停顿、JS 仅数十毫秒，原因未确认，不能当作代码回归或干净帧率。 [复测原样摘要](night-dot-tests/rtx4080-24.42-after-hud.txt)。测试结束关闭自己的页面、服务器。

03:19 PST 在 RTX 4080 的独立本地副本重新载入，临时只记录异常几何生成来源；确认首次非有限顶点属于 F-22 视觉模型（顶点序号 10266），不是 747 起落架或舱门。747 的 22 个起落架和舱门模型在独立 Node 检查中全部没有非有限顶点。此次只定位，未修改 F-22 模型或功能，未做飞行性能复测；临时测试页、服务器和插桩均已清理。该报错尚未修复。

03:37–03:42 PST 用 RTX 4080 实测上轮分支 c724e0e 与最新 85c6c6e 的极致画质菜单加载，同一个本地 HTTP 服务器、no-store，反向顺序两对。全部四轮 LAB READY。第一对总启动原样：51404.20000000298（新）、48569.099999997765（旧）ms；第二对加入相同三个函数计时，旧 47967.599999997765、新 48848.900000002235 ms。**整体启动没有证实变快，观测总时间反而较长，不能将局部加速当成整体加载改善。** 第二对实际场景内 Tw.make 255.90000000223517 → 170 ms（均调用一次）；So.bank 29.699999999254942 → 21.899999998509884 ms（均调用一次）；City.ribbon 40.30000001192093 → 27.900000005960464 ms（均 149 次）。相同旧有视觉几何警告仍在，未改模型。保留经过字节级核对并得到真实函数计时支持的局部优化；待受控多轮整体测试及画面核对，不报 FPS。[原始计时日志摘录](night-dot-tests/rtx4080-24.42-startup-mesh.txt)。本轮仅启动菜单，无整局测试；结束已清理自有页面、服务器和临时插桩。

03:50–03:52 PST 独立 RTX 4080 最新分支 871a211 的两轮启动诊断均 LAB READY，进一步验证 3%–12% 最慢的是 So.make（9401、9995.60000000149 ms），不是已优化的 readMask（105.5、113 ms）或静态海岸网格（22、23.299999997019768 ms）。第二轮海岸掩码变形阶段的起止原样时间戳 1947.199999999255 与 11591.800000000745（含近岸掩码准备等），是当前首要瓶颈。另一阶段 Gn.make 4415.5 ms、Vs.load 5447.900000002235 ms、City.build 468.69999999925494 ms。计时含嵌套及异步等待，不能相加；未比较新旧或测试 FPS、画面、整局。 [原始计时日志](night-dot-tests/rtx4080-24.42-load-bottleneck.txt)。已清理本地测试页面、服务器、临时计时插桩。

04:18–04:20 PST 云端新增完整海岸纹理生成的端到端**合成地图**测试，调用真实 So.make 和 Three.js 数据纹理，以正式 6144² 掩码大小输入，无真实地点路线或游戏攻击测试。24.39、04:00 前版及最新分支的 37748736 掩码字节、18874368 纹理字节、60000 采样值及 8996 轮廓数值全一致；合成 fixture 的旧基线 3619.939672 ms、新版首轮 2725.158155 ms；对 04:00 前版追加 3 对交替完整生成均更快。仅确认合成输入局部生成改善，真实地图、实际启动、GPU 画面尚待核对。原始输出见 [shore-full-synthetic.json](night-dot-tests/shore-full-synthetic.json)。

04:58 后云端：极致地面材质的单次生成复用独立画布；真实 JPEG 的材质数据共 12582912 字节与 24.39 及前版全部一致，画布创建 7→3，两个复用画布完成后清空。原始测试见 ground-canvas*.json，512 档用原独立画布路径而非复用；局部耗时有波动，**尚未证实整机提速**。显卡、正式画面、整局没检查。

05:00–05:12 PST 云端静态模型 half-float 复用及阴雨天空两项按行优化已验证。最终树的 5 个语法检查与 5 个关联回归全部通过；原始 [integration-24.42-0500.txt](night-dot-tests/integration-24.42-0500.txt)。天空 24.39 对照的 12 个闭合云层预设第一对总 CPU 时间原样 957.0117870000004→3.3982220000007146 ms，另四对同样较快；这仅是 CPU 天空纹理生成的累计变化，不是游戏帧率或完整加载时间。实际 GPU 与画面没检查。

05:30 后云端：两项通用纹理生成优化与三项关联回归通过；新增网页入口静态检查，101 个本地脚本引用全部存在，101 个脚本 node --check 均通过。并非运行时验证，动态资源加载和实际浏览器/GPU/整局没检查。原始输出见 [integration-24.42-0530.txt](night-dot-tests/integration-24.42-0530.txt)。

06:00 后云端：两项静态网格/实例颜色优化及四项关联回归通过。city-pack 初次因默认比较目录不存在失败，显式使用 24.39 后通过。云终端 Playwright 存在但 Chromium 二进制缺失，官方下载返回 403，停止重复安装；实际网页分支加载、GPU 画面及整局仍没检查。[回归原始记录](night-dot-tests/integration-24.42-0600.txt)、[浏览器受限说明](night-dot-tests/cloud-browser-0600.txt)。

## 其余改动

- **贴图解码失败后停止无效的画布工作并释放缓存**（surfaces.js，packed/mats）：原复用画布的 Promise.all 提前拒绝时，未释放已创建的画布；后完成的图片仍会绘制到已失败的批次，甚至重新创建画布。现在无论成功/失败都清理，失败后不再处理后续图片像素，也不再持有未上传的材质层数组。六个模拟首层/中间层/最后层失败场景，错误文字与前版/24.39 相同、旧占位纹理不被置换；每个旧方案结束时仍有 4194304 个模拟画布 backing bytes，新方案均为 0，失败后额外绘制/读取均为 0。成功路径的两档 16 层扫描和三个地表材质由原生 Canvas 与 24.39 逐位一致；原错误回退行为、画质设置及所有贴图分辨率不改。实际浏览器内存回收时机、真实联网失败及 GPU 画面没检查。[六场景原样](night-dot-tests/material-failure-release.json)、[成功路径整合](night-dot-tests/material-failure-integrated.txt)。


- **静态显示实例排序索引与高度同一遍生成**（city.js，inst）：直接在读取双精度排序高度的循环填满原普通索引数组，避免 Array.from 回调与额外遍历；排序比较器、稳定顺序、类型分类、实例缓冲及最大值保持原样。303 个合成组/182673 个实例（含空组、负零、非有限输入）及直接整组调用与前版逐位一致，两轮 16 对局部测试 14 对更快；原 24.39 合成回归 91333 个实例/150 组也逐位相同，六对均更快（累计效果）。真实地图、GPU 和整个加载时间没检查。[原样](night-dot-tests/city-id-fill.json)、[复测](night-dot-tests/city-id-fill-repeat.json)、[基线回归](night-dot-tests/city-id-baseline.json)。


- **极致地表材质亮度中间数组复用原扩散贴图**（surfaces.js，packed）：每像素原 RGBA 读取完后用同一四字节 backing buffer 暂存原 Float32 亮度，第二次迭代替换为最终 RGBA；零/全亮/随机/草地和真实贴图都保留原舍入及求和顺序。12 个合成、6 个真实材质输入共 36716544 字节与 24.39/前版逐位相同；1024² 三个材质合计少新分配 12582912 字节（每张 4194304 字节），512² 仍用原路径。最终两轮局部极致 16 对九快七慢，真实 JPEG 经原生 Canvas 的 12 对七快五慢，故只认定显式缓冲分配减少、**不宣称稳定加载加速**；实际浏览器内存/画面没检查，纹理像素与配置完全不变。两档完整解码及错误回退测试通过。[局部原样](night-dot-tests/ground-luma-buffer-ultra.json)、[复测](night-dot-tests/ground-luma-buffer-ultra-repeat.json)、[原生 Canvas 原样](night-dot-tests/ground-luma-native-ultra.json)、[复测](night-dot-tests/ground-luma-native-ultra-repeat.json)。


- **海岸距离纹理复用已结束用途的原掩码缓冲**（shore.js，So.make）：海岸变形完成后，之前的私有 Uint8Array 拷贝不再读取；将其 backing buffer 重作第二张半分辨率 Float32 距离图，并保留原来两次扫描、顺序与颜色算法。6144² 场景中新分配的距离图 backing bytes 75497472→37748736，另 37748736 字节来自原掩码拷贝，不等于实机峰值内存测量。六个大小/分布合成场景（含全水、全陆、混合）共 57142272 字节逐位一致，正式 6144² 合成完整生成与 24.39、前版的掩码 37748736 字节、纹理 18874368 字节、60000 采样值、8996 轮廓数值均相同（包含人工非零沙滩权重）。五对局部距离阶段均较快，完整合成两轮六对五快一慢。真实地图、GPU、完整启动没检查。[局部原样](night-dot-tests/shore-repurpose-distance.json)、[完整原样](night-dot-tests/shore-buffer-repurpose.json)、[复测](night-dot-tests/shore-buffer-repurpose-repeat.json)。


- **取消设置面板已经执行过的延迟尺寸更新**（gfx.js）：分辨率滑块延迟 450ms 调用尺寸更新，若这之前用户点击画质预设或恢复默认，则即时更新之后还会按旧计时器重建所有渲染目标。现在只取消该尚未执行的重复设置计时器；单独拖动、恢复之后再拖动、初始化尚未定义尺寸函数及无待执行计时器均保持原调用顺序。六个模拟用户场景最终设置和存储与前版/24.39 全相同；预设与恢复默认场景尺寸更新调用均 2→1，其余调用时间与值一致。未更改 Fx.size、TAA/MSAA、分辨率数值或任何画质选项；实际 GPU 重建耗时/画面没检查。[测试](night-dot-tests/gfx-resize.cjs)、[原样输出](night-dot-tests/gfx-resize.json)。

- **修复画质设置面板反复打开时的失效控件引用累积**（gfx.js，Gx.panel/draw）：主菜单与暂停菜单的两套回调分别保存，每次重建只清除该面板旧回调，不影响另一个面板。原代码每次重建都向同一个数组追加回调，导致已脱离 DOM 的控件继续被修改并保持引用。模拟两面板交替重建 60 次，同时改滑块、帧率上限和恢复默认；相对前版/24.39 的 60 份可见状态、设置值、存储和 uniform 输出完全一致。原来失效控件的 toggle/value/text 更新次数为 71630/78793/78793，修改后均为 0；真实浏览器内存占用和画质画面没检查。并未更改任何设置数值或画质默认值。[测试](night-dot-tests/gfx-panel.cjs)、[原始数据](night-dot-tests/gfx-panel.json)。

- **重复色静态实例调色板复用**（city.js，City.copies）：只在大批次前 32 个颜色具有明显有效十六进制重复时启用最多 32 个色值缓存；小批次和多样颜色保留原路径。20000 个合成实例、两种色值分布的矩阵/颜色/UV/材质参数与 24.39、前版精确相同；重复色解析 20001→6671 次，最终八对局部测试全部更快；多样颜色解析次数不变，计时波动，不声称变快。实际渲染批次规模与 GPU 画面没检查。[原始输出](night-dot-tests/copies-palette-final.json)。

- **静态网格颜色缓冲直接填充**（city.js，City.solidMesh）：已有顶点色时不创建无用数组，没有时直接写入相同 RGB，不再每顶点创建临时三元素数组。60 个合成网格（含空网格、预设颜色及 CSS 色值）、28952784 个颜色字节与 24.39、前版逐位一致，材质参数和已有颜色属性引用不变；显式 Float32 分配 28952784→14476392 字节，在两类大网格各八对均更快。实际游戏中相应网格大小、整体加载和 GPU 画面没检查。[原始测试](night-dot-tests/solid-mesh-color.json)。

- **波浪斜率纹理的连续索引与常量复用**（fx.js，Fx.waves）：每个波形提取固定系数一次，内层按连续索引推进；RMS 使用相同索引顺序求和，保持原所有 Float32 舍入。与 24.39 及上一版的 524288 个 Float32 中间字、1048576 个纹理字节和纹理配置一致，两轮 16 对局部 CPU 测试 13 快 3 慢。实际水面画面及游戏运行没检查。[原始输出](night-dot-tests/waves-index.json)、[复测](night-dot-tests/waves-index-repeat.json)。

- **通用 2D 噪声纹理逐行生成**（base.js，G.noise2）：七套 octave 保留原 Float32 行舍入及双精度四项相加次序，不再保留七张完整中间图。4,194,304 个 half-float 纹理字和全部纹理配置与 24.39、前版逐位一致；生成器内显式 TypedArray 分配字节（含最终纹理，不是浏览器总内存）39649480→10318024。三轮 24 对局部测试 20 快 4 慢，最终八对均快；实际浏览器加载及 GPU 画面没检查。[原始结果](night-dot-tests/noise-row-generators-final.json)。

- **晴天大气积分复用射线系数和密度临时量**（base.js，S.compute）：同一经度正余弦、同一高度行的步长系数仅在变化时计算；密度三元素数组复用，保留原 double 运算顺序和 Float32/half-float 舍入。16 个真实天气预设的 786432 个 half-float 字、环境与太阳光数组和 24.39、前版逐位一致；最终两轮晴天四预设组 10 对中 8 对更快，闭合云层 10 对中 5 对更快，不能宣称闭合云层加速。实际 Chrome/GPU 画面及完整启动没检查。[测试](night-dot-tests/sky-ray-scratch.cjs)、[原样输出](night-dot-tests/sky-ray-final.json)、[复测](night-dot-tests/sky-ray-repeat.json)。

- **闭合云层纹理按行生成最终 half-float**（base.js，S.compute）：保留原先 Float32 中间舍入，但仅在阴天/雨雪每行转换一次 RGB；原 196608 字节临时 Float32 数组无需创建，晴天仍走原缓冲转换路径。16 个真实预设共 786432 个 half-float 字及环境光数组与旧版逐位相同。两轮 10 对闭合云层预设均较快，晴天 10 对五快五慢，不能宣称晴天提速。实际画面、整机启动及 FPS 没检查。[原始测试](night-dot-tests/sky-half-row.json)、[复测](night-dot-tests/sky-half-row-repeat.json)。

- **静态城镇模型重复 half-float 转换**（town.js，merge）：每个部件无独立顶点色时颜色只转换一次，恒定的材质标志也只转换一次；有顶点色的仍按原乘法逐点转换，不变更材质、法线、包围盒、LOD 或模型。628536 合成顶点、96 个实际模型/1734624 实际模型顶点的共 85073760 属性字节与 24.39、前版逐位一致；六对合成、五对实际模型局部计时全部较快。实际完整地图、GPU 画面、整局及 FPS 没检查。[原始输出](night-dot-tests/town-half.json)。


- **极致材质画布维护：低档保持原始独立加载分支**（surfaces.js，mats）：观察上一实现 512 档局部计时偏慢，现把复用仅放入 1024 档的独立批处理分支，低档原始 16 画布回调完整保留。真实贴图两档均逐位一致，模拟解码错误行为一致；极致四对原生 Canvas 耗时均更快。低档单独 10 对中 8 对更快；与极致一起测的四对中 1 对更快，波动大，**不认为低档有提升或已证实回归**，待真实浏览器验证。原始输出见 material-canvas-low-retest、material-canvas-split-native.json、material-canvas-split-mock.json。

- **圆周网格相邻面复用相同顶点和法线**（land.js，Lm.Mesh.lathe）：在每个轮廓段按原顺序滚动复用同一环相邻顶点/法线，保留颜色调用与端盖逻辑。640 个合成网格、651030 顶点、23973192 字节与 24.39 及前版逐位相同；正式八对局部 CPU 计时均较快（初测有波动）。真实静态场景加载及画面未检查，不改物理或玩法。原始输出见 lm-lathe-reuse.json。

- **极致材质加载复用一张 1024² 离屏画布**（surfaces.js，mats）：每张图片异步解码完成后同步覆盖并复制像素；16 张扫描使用同一画布，结束释放，512 档保留原画布逻辑。真实仓库 JPEG 在云端原生 Canvas（@napi-rs/canvas，非 Chrome）读取的极致 67108864 字节与 24.39 完全一致，四对局部计时均更快；512 的 16777216 字节也相同，但四对计时均更慢（该档没有采用复用，未认定其性能有收益）。透明像素/错误解码模拟核对通过；极致画布创建从 16 到 1，模拟 backing bytes 从 67108864 到 4194304、结束 0，**不是浏览器实际内存**。真实浏览器加载、显存及画面未检查；分辨率、过滤、纹理层数全部不改。原始输出见 material-canvas-native.json、material-canvas-mock.json。

- **静态建筑显示实例分类不再复制完整记录**（city.js，City.build/inst）：按原类型分组只暂存源记录偏移，按原稳定高度排序、填充同样 Float32 缓冲。前版对照 303 组合成数据、182673 个实例（含空组、负零/非有限输入）逐字节一致；直接整组调用也一致，六对局部计时均快。24.39 原始实例打包回归 91333 个实例也逐位相同，六对局部计时更快；真实场景和整局结果未检查，不改物理或画质。原始输出见 city-index-pack.json 和 city-pack-index-retest.json。

- **波浪斜率纹理生成复用正弦/余弦**（fx.js，`Fx.waves`）：64 个波形原本对 512² 网格逐点计算余弦，利用可分离的三角恒等式复用两轴双精度三角值，不改变波形参数、浮点累加顺序、纹理尺寸或滤波。固定游戏种子下 524288 个中间 Float32 字、1048576 个纹理字节及纹理设置完全一致，五对局部测试均更快；不同浏览器数学实现、真实水面截图及实际加载时间没检查。不触及 TAA/MSAA。原始输出见 waves.json。

- **静态圆周网格复用相同角度的双精度正弦/余弦**（land.js，Lm.Mesh.lathe）：每个轮廓环使用完全相同的角度表，位置、法线、颜色、材质标记、面顺序和数量不变；非整数段数的端盖角度也保留原表达式。320 个合成网格共 317544 顶点、11700108 字节与 24.39 逐位相同，六对局部 CPU 耗时均更快。实际静态场景加载、画面和交互没检查，不改任何物理或玩法。原始输出见 mesh-lathe.json。

- **第二加载瓶颈的街区坐标采样跳过已饱和衰减**（city.js，City.plan.warp）：每轮位移在任意轴不超过 10 米；任意有限轴原始绝对值超过 224 时，原 70–210 米衰减在所有五轮及最终采样恒为 1。只在这一保守范围省略重复 hypot/ss；原三角函数、迭代次数、非有限输入路径和运算顺序不变。194480 次对 24.39 三项坐标严格一致，六对局部计时均更快；真实 Street.plan 合成地块回归 49 区、2941 条路径、106880 点、59981 布置物及 14355 连线全部相同。实际 Gn.make 在合成城市输入生成 49065 树、13761 地块及 81 组建筑完整数组与上一版逐项相同，五对局部 CPU 时间均更快。实际地图、整机启动/画面及碰撞没检查。原始输出见 city-warp-saturation.json、street-plan-warp-retest.json、green-warp-integration.json。

- **海岸掩码热点：局部海岸形状贡献按静态格筛选**（shore.js，off/CP_GRID）：原来超过贡献半径就继续，现用保守的 3 倍半径方框预生成候选列表；仍执行原精确距离判断、指数计算及相同累加次序。323 个静态格、406 个候选引用；320025 次六轮位移对 24.39 及前版严格一致，前版噪声缓存行逐字节相同；局部密集和区域随机输入各六对均更快，整个大区域随机六对三快三慢，不宣称整体加速。实际海岸画面和实机总加载没检查。原始输出见 shore-cp-index.json。

- **海岸掩码热点：噪声种子直接索引缓存**（shore.js，n2）：实际调用的种子均为整数非负，原 Map 查找改成稀疏数组下标；不改变每行 Float32 缓存、首个未命中的双精度值、噪声调用序、海岸形状或释放逻辑。与 24.39 及前版对照 680100 个六轮位移结果严格相同，前版所有缓存行逐字节一致、释放验证通过。最终密集同样输入六对均更快，随机六对五对更快；原独立噪声测试 720006 次及密集 737881 次均一致。实际 4080 海岸掩码变形此前约 9.6 秒，此项尚**未实机复测**，不宣称整局启动加速。原始输出见 shore-table-index.json 及 shore-noise-index-retest.json。

- **树群实例加载不再为每棵树切片分配临时数组**（city.js，City.build）：仍使用原来的洗牌和 RNG 调用，跳过自身交换，按原顺序填写同样 Float32 位置、尺寸及标记。505250 棵合成树共 10105000 字节逐位一致，洗牌后的完整原始数组及下一次 RNG 输出一致；六对 CPU 局部测试均更快。真实场景加载、画面及帧率没检查，原始输出见 tree-pack.json。

- **海岸地形网格精确预分配顶点，复用双精度边缘数据**（shore.js，So.bank）：按既有可见边缘数分配最终缓冲，保持地形剖面、原噪声调用次序、岩石生成与索引。使用同一真实海岸噪声函数和合成边界；360444 个顶点、10709340 字节逐位相同，19726 个岩石实例参数相同。六对局部 CPU 耗时五对较快、一对较慢；后续 RTX 4080 真实 So.bank 29.699999999254942 → 21.899999998509884 ms，整体加载未证实改善，海岸画面没检查。原始输出见 shore-bank.json。

- **静态带状场景网格直接填充最终顶点缓冲**（city.js，City.ribbon）：按原每个采样点 8 个顶点预分配，保留顶点、法线、UV、切向、距离属性、索引类型与回调输入顺序，不改道路形状或交互。用 24.39 对照的 28 个合成样例含空/单点/重复点及 16/32 位索引边界，1804960 顶点、115511872 字节逐位一致；大网格六对及小网格组合六对局部 CPU 计时均更快。后续 RTX 4080 真实场景 City.ribbon 均 149 次调用，旧 40.30000001192093、新 27.900000005960464 ms；整体加载未证实改善，截图没检查。原始输出见 ribbon.json。

- **运行时远处树群使用已经饱和的原 LOD**（city.js，`City.lod`）：当任一轴距离已超过所有既有可见性/细节/阴影阈值时，无需再求三维欧氏距离。所有阈值不变、非有限相机输入保留原路径，仍写入相同可见性、网格与实例数。2605 个合成相机状态、4168000 个树群属性对照逐项一致，五对局部 CPU 耗时均较快；实际整局帧率未检查。原始输出见 tree-lod.json。

- **海岸纹理只在原有近岸带计算第二通道**（shore.js，So.make）：远离岸线的纹素原本第二通道就是 0，跳过无用坐标计算和零写入；第一通道保持原算法，近岸沙滩规则不变。以 24.39 原始循环对照，合成距离场的纹理及掩码合计 114431076 字节逐位一致；稀疏近岸的 6 对局部测试 5 对更快，密集近岸的 6 对有 3 对更快、3 对更慢，密集输入没有一致的加速。真实海岸距离场及浏览器画面/整机加载时间没检查。原始输出见 shore-raster.json。

- **实验室区分机场更新与 Lv.step 自耗时**（lab.js）：4080 五模式测试的另一次停顿在 Lv.step self 40.3 ms；其中 Ax.fly 未被计时，现只额外计时 Ax.fly、Ax.tend，便于下次把机场更新与其他画面工作分开。合成时钟的嵌套 inclusive/self 时间严格正确，关闭计时后恢复函数。不改游戏、未修复停顿；实际来源待复测。不同 profiler 设置的性能不能直接比较。原始输出见 profile-airport.json。
- **海岸纹理加载：15×15 邻域的位标志滑动窗口**（shore.js，`nearMask`）：保留原有宽度阈值、边界及每个像素“附近同时有陆/水”的判断，用两次可分离的滚动计数替代逐格检查 225 个邻居。45 个合成输入共 3057555 格，输出逐字节一致；4 个 768×768 数据集五对局部测试均更快。增加一个 N×N 字节的临时数组；真实游戏全图加载耗时与画面没检查。原始输出见 shore-near.json。
- **修复道路直角夹角的浮点越界**（knot.js，`Kn.plan`）：数学上归一化叉积不超过 1，但正交向量浮点舍入偶尔使 asin 输入大于 1；限制上界修复无效角度，不改任何已有有效角度。200000 个合成输入，旧版 31569 个非有限角度、新版 0；真实道路数据在土地分类替身下 4 个交叉结果及 37748736 字节地形掩码一致。真实画面未检查。原始输出见 road-angle.json。
- **街区动态生成复用精确阈值短路**（street.js，`plan`）：三个只用大小比较的边缘距离判断不必求全部邻边最小值；实际计划生成器在 49 个合成地块上输出的 2941 条路径、106880 点、59981 个布置物及 14355 段连线全部逐项相同。六对局部 CPU 测试均较快。地形分类为替身，真实地图画面与整局未检查。原始输出见 street-plan.json。
- **近景街树块的圆形距离计算粗筛**（street.js，`gather`）：远在原边界外的树块先用保守轴向界排除，接近边界仍使用原 Math.hypot，保留所有近景树、次序、树冠尺寸和损毁标记。2003 次合成查询、1450 个树块、43276 个返回项全部一致，六对局部测试均更快，真实画面与整局没检查。原始输出见 street-trees.json。
- **降低加载期土地掩码 RGBA 临时分配**（city.js，`readMask` / `City.load`）：分条读取相同红色通道，释放已用完的位图和画布 backing store。6144 方形测试的单次像素读取字节数从 150994944 到最大 6291456，逐字节一致；这是读取缓冲大小，不是实测浏览器总内存。实际浏览器截图/加载时间未检查。
- **街景运行期路径可见性粗筛**（street.js，`pathNear`）：静态街道采样点仅首次建立范围缓存，显然在范围以外的路径不用逐点算距离；保留原采样步长、严格距离比较和列表顺序。454896 次合成查询结果完全一致，六对已暖缓存 CPU 测试均较快。缓存首次构建耗时和完整游戏画面没检查。原始输出见 street-path.json。
- **平面法线模型跳过即将被覆盖的索引法线**（wreck.js `Mesh2.flatGeo`，office/roof/cars/street）：原先先算索引法线，展开成非索引网格后马上重新计算，现仅计算最终法线。144036 个展开顶点的全部属性逐字节相同；屋顶及家具的 91 个实际几何与包围球仍一致。六对局部测试五对更快、一对较慢；汽车及街景完整场景没检查。原始输出见 mesh2-flat.json。
- **静态实例批次复用已解析的十六进制颜色**（city.js，`Solid.build`）：仅缓存合法的 3/6 位色号，其他色值和诊断仍走原路径；`setColorAt` 拷贝组件，颜色对象可以复用。40000 个合成实例矩阵、颜色缓冲和分组逐项相同，颜色解析次数 40001 到 7282，六对局部测试均更快。真实地图没检查。原始输出见 solid-palette.json。
- **模型圆柱相邻面复用同一个环顶点**（wreck.js，`Mesh2.cyl`）：每段圆柱只计算下一组圆环点，重复用端盖中心及相邻段顶点；面、坐标和拓扑不变。4001 个合成圆柱数组逐项相同；91 个实际屋顶与家具模型的几何属性、包围球与 24.39 仍完全相同，无非有限值。五对局部测试均较快；实际画面和整局未检查。原始输出见 mesh2-cylinder.json。
- **模型小盒子批量生成时直接写顶点**（wreck.js，`Mesh2.box`）：取消每个面重复创建角点索引数组，保持每个面顶点/颜色/索引顺序。20001 个合成盒子数组逐项相同；用真实游戏生成器和 Three.js 生成了 91 个屋顶及家具模型，共 44876 顶点，所有几何属性与包围球对照相同、没有非有限值；五轮 CPU 测试均更快。材质用替身，实际画面和整局没检查。原始结果见 mesh2-box.json。
- **修复零长度装饰梁生成非有限矩阵**（city.js，`Solid.beam`）：端点重合时旧代码除以 0，生成含非有限值的实例变换；新代码不提交无法形成的梁，实例索引、颜色与分组数组保持对齐。20000 个正常梁矩阵逐位相同；2 个退化输入导致旧批次 18 个非有限值，新批次为 0，正常实例保留。只改变退化输入；实际地图是否含这种梁、先前 BufferGeometry NaN 警告是否由它造成均没检查。原始输出见 solid-beam.json。
- **绿化地块边界判定提前结束**（city.js `City.plan` / green.js）：4 个只需要严格大小比较的调用使用短路判断，仍用原来的双精度表达式和所有阈值；保留其他需要精确距离的调用。450000 个合成查询中大小比较、精确边界等逐项一致，两组各六对局部 CPU 测试均较快；完整绿化场景没检查。原始输出见 green-edge.json。
- **天气切换复用大气柱密度积分**（base.js，`airColumns`）：高度和视角固定的大气密度积分不依赖天气参数，只计算一次；每个天气仍用自己的 haze 计算透射率，保留双精度积分与最终 Float32 舍入。16 个预设 786432 个 half-float 字及光照数组与 24.39、上一版皆一致。相对于已优化的上一版，阴天组和晴天组五对测试均更快；保留 122880 字节的双精度表。实际画面没检查。原始输出见 sky-columns.json。
- **地形噪声纹理行复用**（base.js，`G.noise2`）：水平插值使用双精度相邻行复用，保持原运算顺序和 Float32 舍入。真实 three.js 0.159 HalfFloat 纹理 4194304 个字逐字节相同，5 对局部 CPU 时间见 noise.json。未改纹理大小、格式、过滤或 mipmap。
- **海岸噪声缓存按需分配行**（shore.js，`n2`）：保留 Float32 缓存和首次未命中时原本的双精度表达式，只在需要的行分配缓冲。720006 次合成采样逐项严格相同，缓存的 typed-array 字节数为 32542400 对 4905440；737881 次密集遍历逐项相同且同样分配 2958400 字节。只统计 typed-array，不是浏览器总内存；六对稀疏测试有五对更快、一对较慢，完整游戏没检查。原始输出见 shore-noise.json。
- **海岸距离纹理扫描跳过零距离种子**（shore.js，`sweep`）：距离和路径代价非负；两次扫描中零值不可能继续下降，保留所有其他单元原始运算顺序。30 个合成网格共 50164635 格（包含 3072×3072），逐位相同；五对局部 CPU 测试均较快。实际海岸画面及完整加载时间没检查，原始输出见 shore-sweep.json。
- **运行期 City.near 静态中心索引**（city.js，`nearIds`）：最终使用按中心 x 排序的每组静态索引，二分缩小范围，按原 k 顺序返还候选；宽高仍实时读取，动态代理仍走原扫描。16000 次查询、各 226 次隐藏/恢复，输出顺序和值相同。前一版小格桶索引在 24.39 基线时间结果混合，改成排序版本后 首次 5 对局部测试中 4 对较快，另 1 对较慢，原样见 city-near-sorted.json；04:49 复测 5 对仅一对更快，时序波动大，不认定稳定性能提升。全游戏耗时及破坏结果未检查。
- **建筑实例打包减少数组分配**（city.js，`inst` / `City.build`）：预计算双精度排序高度、直接填充 Float32 实例数组并避免切片数组。91333 个实例、150 个 bin 的顺序、尺寸、位置、最大高度、计数逐字节相同，6 对局部 CPU 时间见 city-pack.json。画面及实际游戏加载未检查。
- City.still 的包围盒扩大复用一个 Vec3，200000 个模拟实例的包围球中心、半径和数量一致，10 对局部时间见 still.json。
- 真实云浏览器里曾观察到 THREE 的 `computeBoundingSphere(): Computed radius is NaN` 警告，而 LAB 面板仍显示 0 个错误。检查代码确认 lab.js 在加载与预演之后才安装自己的错误记录器。在 diag.js 为该类异常保留顶点编号/调用位置，在 lab.js 导入既有启动错误。模拟测试见 startup-errors.json。只改善诊断，不掩盖 NaN、不改变显示或碰撞。后续 RTX 4080 诊断已确认来源，见顶部记录。
- **实机 NaN 进一步定位元数据**（diag.js）：新实测表明 main.js:735 只是场景遍历统一算包围球，不是产生错误的代码。扩展稀有错误日志，报告实际拥有该几何的对象/父对象、材质、索引数量与属性名称；普通警告及启动导入保持。模拟 Three.js 场景验证通过，没改变或隐藏错误几何。后续实机已确认模型来源，见顶部记录。原始输出见 startup-owner.json。

## 试过但未认定有效
- Fx.warm 通用资源预热 bookkeeping：同一网格布局只计算一次、索引原始可见性；三种合成规模的绘制/跳过顺序与状态还原完全一致，但三轮模拟结果计时波动，未认定整体收益，撤回。[原始结果](night-dot-tests/warm-bookkeeping-rejected.json)、[复测1](night-dot-tests/warm-bookkeeping-constant-rejected.json)、[复测2](night-dot-tests/warm-bookkeeping-repeat-rejected.json)。
- shore.js 将陆/水距离图依次编码、直接重复使用同一距离数组：6144² 完整合成及局部 57142272 字节相同，虽然新距离缓存少 37748736 字节，但五对局部只有一对快、完整三对仅一对快，撤回。改为复用海岸变形已经不用的旧掩码 backing buffer，保留两张原距离图和原顺序。[原始完整](night-dot-tests/shore-sequential-distance-rejected.json)、[局部](night-dot-tests/shore-sequential-distance-local-rejected.json)。

- town.js merge：复用盒形同一面的法线变换，合成 628536 顶点与 96 个真实模型 1734624 顶点（85073760 属性字节及包围体）完全相同，但合成六对仅两快、真实模型五对仅两快，已撤回。[原样输出](night-dot-tests/town-box-normal-rejected.json)。

- city.js 掩码 RGBA 按 32 位字读红色：正式尺寸 37748736 字节、非对齐回退 66049 字节及原生 Canvas 均精确；局部和原生各八对四快四慢，无稳定收益，撤回。
- city.js City.plan 阈值查询对邻边按距离排序：450000 次查询与原版精确，完整合成 Gn.make 49065 棵树/13761 地块相同，前版八对四快四慢，且新增排序列表，撤回。
- city.js City.plan 提前丢弃无地块区域：局部稀疏/空图八对均快，密集有波动；完整合成 Gn.make 输出一致但八对仅三对快，撤回，不将局部节省宣称为真实加载改善。

- City.copies 无条件调色板缓存：重复色变快，多样颜色有开销；撤回后仅在明显重复的大批次启用。

- base.js 噪声插值差值行缓存：纹理逐位一致，但 8 对仅 3 对较快、增加 57344 字节数组分配，撤回。
- base.js 最近的天空消光表缓存：16 预设逐位一致，阴雨局部五对四快一慢，但收益较小、晴天波动，额外持有表；撤回。阴雨仅计算太阳所需四个表格位置的尝试同样逐位一致，但晴天五对均更慢，撤回。
- hud.js 固定仪表装饰渐变缓存：原始、前版、尝试版在原生 Canvas 的 25804800 字节图像中完全一致（含非单位变换回退）；16 对局部画布绘制只有 10 对更快，收益不稳定，撤回。没有改变飞机手感或导航。

- base.js 噪声按通道消费、四 octave 用整幅 Float64 累加器：输出逐位一致，八对局部五快三慢；改用后续逐行生成器，进一步减少临时缓冲。

- base.js 所有天气逐像素直接 half-float 转换：逐位相同，闭合云层较快但晴天五对均明显慢，已撤回后改用仅闭合云层按行转换，晴天仍保留原路径。

- town.js merge 复用三轴长度并用 min/max 中值代替排序：96 个实际模型及合成网格数据/包围盒一致，但两轮局部计时波动，未证明稳定收益，撤回。

- shore.js nearMask 15 行循环缓冲及两计数打包：局部 12 对全快，窗口临时字节 589824→13056；但完整 6144² 合成生成两轮共六对仅一对更快、其余更慢，结果均逐位相同。撤回，不将局部节省当整体改善。
- shore.js sweep 分开内部格与边缘：50164635 格逐位相同，局部八对全快；完整 6144² 合成生成六对仅两对更快，另四对稍慢。撤回。
- green.js 每街区仅声明一次绿化放置闭包：三个画质档的合成树及地块完全相同，源代码闭包表达式次数 6679→74（非实测堆分配）；极致档反复计时波动明显，未证明完整 Gn.make 稳定改善，撤回。


- city.js City.still 直接读实例矩阵并计算包围球：200000 个合成旋转/缩放/退化矩阵与前版包围球结果相同，后五个热测试快但前三个冷测试慢，真实加载只调用一次，因此未采用（still-direct）。

- land.js Mesh.Buf.put 用局部索引集中写入：20000 箱形网格逐位一致，但六对网格计时四快二慢，单缓冲写入多数更慢，未采用（lm-buffer）。

- sights.js 清除区距离的轴向粗筛：400889 次合成查询完全一致，但六对计时均慢，未改游戏代码（clear-axis）。
- green.js 将局部 Map 桶改为定长数组及越界回退：60075 查询与原版和 24.39 逐项相同，查询六对更快，但完整合成 Gn.make 的五对计时只有两对更快，且增加数组开销，未采用（green-dense-index / green-dense-integration）。

- shore.js 跳过初始零位移的后续重复计算：在正式 6144² 两套合成地图（普通边界、带硬化区）完整 So.make 掩码/纹理/轮廓/采样均相同，但两组共六对三快三慢，未采用（shore-zero）。

- land.js Mesh.tube 的环角度表：401 个合成网格、354384 顶点属性逐位一致，六对三快三慢，未采用（mesh-tube）。
- land.js Mesh.box 的八角点复用：20000 箱形网格、720000 顶点及全部属性逐位一致，初测全快但正式 24.39 对照仅三对更快，撤回（lm-box）。
- land.js Mesh.tri 标量法线计算：同 20000 箱形网格逐位一致，六对四快二慢、改善较小，未采用（lm-tri）。

- green.js boxed 的地块转角临时缓存：完整合成 Gn.make 生成 49065 树、13761 地块与旧版相同，五对只有两对更快，未采用。原始见 green-rot。
- green.js boxed 的桶范围移出外层循环：同一完整回归相同，五对只有两对更快，未采用。原始见 green-bounds。
- green.js 两趟 Gn.make 共享所有 City.plan 对象：同一完整回归相同，五对四对稍快但一对慢，需额外保留每区闭包及邻边数组；整机收益不清，未采用。原始见 green-plan-cache。

- shore.js 海岸位移双种子共享噪声格索引：520100 次六轮位移结果及缓存字节相同，五对局部计时只有两对更快，未改游戏代码（shore-pair-noise）。
- shore.js 噪声最近一次格子缓存：680100 次六轮位移在前版、24.39 与试验版结果一致，缓存字节一致。首轮密集扫描五对较快，但加入固定 24.39 对照的正式复测密集和随机扫描全部变慢，因此撤回，未改游戏代码（shore-last-cell）。

- shore.js 合并陆/水距离扫描：31273707 格逐位一致，双距离扫描五对局部计时较快，但单距离路径耗时混合，优化收益小，未采用。原始输出见 sweep-pair。
- shore.js 有符号单距离数组：31273707 格距离及最终取值逐项一致，3072² 距离缓冲从 75497472 降到 37748736 字节，但五对局部测试四对慢，按不接受变慢的要求未采用。原始输出见 signed-sweep。
- shore.js 海岸位移两个宽度共享插值坐标：400100 次同输入计算严格一致，六对计时仅两对更快，未采用。原始输出见 coast-off。

- surfaces.js 的地表贴图亮度系数查表：Pillow 解码实际三个地表材质的 JPEG（512 档用抽样输入），15728640 字节逐位一致，但 8 对耗时在极致尺寸没有稳定改善，未改游戏代码。原样结果见 surface-luma。
- shore.js 的 nearMask 纵向窗口改成行优先：8300435 格输出逐位一致，8 对中只有 2 对更快，未改游戏代码。原样结果见 shore-row。

- City.gather 缓存远处实例的固定前缀视图：180 个合成相机、45 次源数据更新，1473199 个实例输出与更新范围逐字节一致，冷缓存子视图创建次数也下降，但 8 对局部 CPU 耗时混合，保留缓存还增加常驻对象，无法确认总收益，已撤回。原样结果见 gather-prefix（撤回实验）。
- town.js 的静态模型矩阵缓存：80000 次矩阵逐位相同，216000 次绘制矩阵填充的六对耗时涨跌交错，不能证实提升，撤回。原始结果见下方 town-draw（撤回实验）。
- City.gather 将相同视锥检查移到距离计算之前：180 个合成相机视角，共 1011461 个可见实例；实例缓存、顺序、更新范围逐位一致，但 8 对局部耗时忽快忽慢，未认定有效，代码已撤回。原始输出见下方 gather-cull（撤回实验）。
- 24.39 下第一版 City.near 粗格索引的时间结果不一致；用排序中心索引替换，保留原始 city-near.json 作对照，不将第一版宣称为明确性能收益。
- 在云端运行公开 LAB 时，24.38 的一次基线标题到达 LAB DONE，之后 DOM 读取和原始 JSON 下载超时，不能验收性能。
- 再次打开时实际页面仍显示 24.38（后续公开 HTML 请求已显示 24.40），加载报错 `Rf is not defined`。固定 24.39 仓库的 roof.js 有定义、node --check 成功，公开 roof.js HTTP 200 且逐字节相同。不能归因到 24.39，未盲改。
- 24.41 合入后尝试从云浏览器打开云终端的本地服务器，浏览器返回 net::ERR_CONNECTION_REFUSED，服务器已关闭，不能以该方式完成分支 LAB 实测。
- 24.39 的完整网页回归、各优化真实场景前后图、干净的整机 A/B、长时运行、弯曲/断裂系统的整局逐位对照仍没检查。24.42 分支已完成两轮实机 LAB 全模式；结果原样附上，不作帧数提升结论。

## 重跑局部测试

04:47–04:49 PST 最新 10ef651 分支：3 个本轮改动 JS 语法检查、8 个关联静态网格/实例/材质回归全部通过，原始输出 [integration-24.42-load-0430.txt](night-dot-tests/integration-24.42-load-0430.txt)。City.near 的前期方案在本轮 16000 查询复测仍输出完全相同，但计时 5 对仅一对更快，不能把前次四快一慢视为稳定收益；建议合并前以实际帧耗时复核，不以微基准承诺整局加速。极致材质贴图重复验证字节相同，低档保留原有路径且计时波动仍在。

04:00–04:17 PST 云端最新分支（21c49b1）相对于 24.39 固定基准以及每项前一版，16 个改动相关 JS 文件语法检查、18 个地形/网格/绿化/加载局部回归测试全部通过。保留原样终端输出：[integration-24.42-load-0400.txt](night-dot-tests/integration-24.42-load-0400.txt)。这是对新增海岸缓存、区域筛选、街区坐标和静态网格修改的回归核验，并非完整网页运行或画面/物理验证；没有实机 FPS 或全局加载结论。

24.42 合入后，全部 game/*.js 语法检查和 17 个局部测试全部通过，命令退出码 0；原样终端输出在 [integration-24.42.txt](night-dot-tests/integration-24.42.txt)。真实网页整局没检查。

24.41 合入后（01:55 PST）全部 game/*.js 语法检查与 11 个已保留方案的局部测试再次通过；命令退出码 0，原样输出在 [integration-24.41.txt](night-dot-tests/integration-24.41.txt)。

从自己的完整 night-dot 克隆运行（需要历史提交，以固定 24.39 为统一基线；不要在 main 上切换或合并）：

```sh
git worktree add --detach /tmp/night-base-2439 6911543675fadef390ff68943d7846e20da13eb7
export NIGHT_BASE=/tmp/night-base-2439 NIGHT_DOT="$PWD"
node reports/night/night-dot-tests/verify-rendering.cjs --quick
node reports/night/night-dot-tests/verify-rendering.cjs --full
```

quick 使用 Node 与仓库自带 Three.js；full 还需要 Node 能加载 `@napi-rs/canvas`，校验真实 JPEG 像素、合成海岸和天空等，不安装软件，也不运行游戏玩法。两套均原样输出每项测试并检查退出码与 pass 标记。只在独立验证环境运行，不把模拟计时说成真显卡帧率。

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

### sky-lid

```json
{"cases":16,"words":786432,"floatArraysIdentical":true,"bytewiseEqual":true,"overcast":{"cases":12,"oldMs":[1036.388407,1055.8888480000005,1048.838065,978.687543,962.7027770000004],"newMs":[129.78403100000014,84.78720799999974,109.68410899999981,82.72978200000034,76.81083000000035]},"clear":{"cases":4,"oldMs":[312.98193100000026,367.3792689999991,347.8533889999999,339.0287640000006,333.2574029999996],"newMs":[255.06601199999932,281.72862499999974,294.15801099999953,284.46923199999947,257.49553600000036]},"pass":true}
```

### gather-cull（撤回实验）

```json
{"cameraCases":180,"instances":1011461,"bytewiseEqual":true,"oldMs":[78.32157900000004,88.44038,130.63792799999987,82.4158030000001,76.23606900000004,76.45619299999998,74.28342899999984,98.87670499999967],"newMs":[81.61296500000003,85.61565300000007,78.51474600000006,74.42001899999991,76.60796400000004,80.38891699999999,79.77623500000004,99.22666400000026],"pass":true}
```

### shore-near

```json
{"cells":3057555,"marked":511854,"bytewiseEqual":true,"oldMs":[398.3243990000001,390.0453169999996,371.18796599999996,397.8776049999997,343.63852700000007],"newMs":[40.91091600000004,45.48888500000021,43.233416000000034,42.57239999999956,30.17554999999993],"pass":true}
```

### shore-sweep

```json
{"cells":50164635,"bytewiseEqual":true,"oldMs":[259.9739980000004,266.5419469999997,269.9302910000006,264.6238910000002,286.72959900000023],"newMs":[191.50889900000038,190.04166700000042,189.31876699999975,193.0562689999997,209.74761299999955],"pass":true}
```

### shore-noise

```json
{"calls":720006,"oldBytes":32542400,"newBytes":4905440,"oldMs":[68.71841199999994,87.12494499999991,135.97331199999996,86.28833600000007,158.1225710000001,78.27479799999992],"newMs":[98.99211100000002,77.33364200000005,73.28725199999985,74.18501300000003,88.71640700000012,74.14119400000004],"denseCalls":737881,"denseOldBytes":2958400,"denseNewBytes":2958400,"identical":true,"pass":true}
```

### town-draw（撤回实验）

```json
{"checks":80000,"places":4000,"matricesPerPair":216000,"bytewiseEqual":true,"oldMs":[21.76842400000004,13.935906999999986,14.200261000000012,13.571842000000004,15.431909000000019,14.136570000000006],"newMs":[22.67588900000004,14.25752399999999,15.317860999999994,13.52917100000002,14.277940000000001,13.272711000000015],"pass":true}
```

### waves

```json
{"textureBytes":1048576,"textureBytewiseEqual":true,"scratchWords":524288,"scratchChanged":0,"scratchMaxDifference":0,"oldMs":[288.171692,317.1236429999999,762.0474140000001,278.4584410000002,271.6273689999998],"newMs":[86.77558599999998,68.93622600000003,70.45212400000037,81.2220870000001,74.68807199999992],"pass":true}
```

### sky-columns（计时与上一版对比，数值同时与 24.39 对比）

```json
{"cases":16,"words":786432,"comparisonImmediatePrevious":true,"floatArraysIdentical":true,"bytewiseEqual":true,"overcast":{"cases":12,"oldMs":[78.71798800000033,75.04921599999943,78.13646900000003,74.88212199999998,79.62129999999979],"newMs":[25.60341200000039,28.980301999999938,26.574568,30.76066499999979,26.248219999999492]},"clear":{"cases":4,"oldMs":[259.3522979999998,257.386743,257.20728300000064,267.9639790000001,255.65556099999958],"newMs":[239.435254,244.5249219999996,247.3068460000004,238.40489499999967,239.79352800000015]},"pass":true}
```

### green-edge

```json
{"checks":450000,"matched":339335,"strictPredicatesEqual":true,"less":{"oldMs":[73.325965,67.11261200000001,71.88902499999995,68.47156700000005,70.14274300000011,68.36320300000011],"newMs":[58.94728800000007,53.170664999999985,52.57841499999995,51.995160000000055,53.6705750000001,60.44271800000001]},"greater":{"oldMs":[98.55616200000009,66.79071000000022,69.399989,68.156923,66.70416,67.65243099999998],"newMs":[58.32635000000005,58.99691699999994,58.8464469999999,61.41016999999988,58.54209700000001,59.54219000000012]},"pass":true}
```

### solid-beam

```json
{"validBeamMatrices":20000,"validMatricesIdentical":true,"zeroLengthInputs":2,"oldInstances":3,"newInstances":1,"invalidOld":18,"invalidNew":0,"groupAlignment":true,"pass":true}
```

### mesh2-box

```json
{"kits":91,"kitVertices":44876,"invalidKits":0,"kitGeometryAndBoundsEqual":true,"boxes":20001,"boxArraysIdentical":true,"oldMs":[343.9090490000001,122.32490099999995,132.62836599999991,123.32870099999991,132.8227569999999],"newMs":[76.24241499999994,74.14248899999984,96.665616,84.66109400000005,92.70886099999962],"pass":true}
```

### mesh2-cylinder

```json
{"kits":91,"kitVertices":44876,"invalidKits":0,"kitGeometryAndBoundsEqual":true,"cylinders":4001,"cylinderArraysIdentical":true,"oldMs":[220.89300100000014,144.9594259999999,133.62071100000003,142.17339700000002,145.70508400000017],"newMs":[135.22277400000007,128.5772609999999,124.39811800000007,129.96210199999996,128.91006000000016],"pass":true}
```

### solid-palette

```json
{"instances":40000,"oldCalls":40001,"newCalls":7282,"matricesColorsAndGroupsEqual":true,"oldMs":[89.810025,84.37948800000004,23.36036999999999,23.902000999999927,12.534762999999998,19.684395999999992],"newMs":[41.198981,32.96039200000007,13.20780400000001,16.886310999999978,5.478551000000039,4.803797999999915],"pass":true}
```

### mesh2-flat

```json
{"kits":91,"kitVertices":44876,"invalidKits":0,"kitGeometryAndBoundsEqual":true,"boxes":4001,"flatVertices":144036,"attributesBytewiseEqual":true,"oldMs":[48.68302,44.692147999999975,40.67059699999993,39.790166,46.523465999999985,37.80551000000003],"newMs":[33.22595299999995,36.10635400000001,32.016263000000095,29.38518499999998,53.302576000000045,29.042837000000077],"pass":true}
```

### street-path

```json
{"checked":454896,"hits":23944,"identical":true,"oldMs":[99.49002900000002,96.97220299999998,97.76340800000003,91.47745999999995,94.15384299999994,91.63939400000004],"newMs":[20.21858800000001,17.03071399999999,18.619043000000033,18.146221999999966,17.702927000000045,19.664031000000023],"pass":true}
```

### tree-lod

```json
{"cameraCases":2605,"treeGroups":1600,"checks":4168000,"allPropertiesIdentical":true,"oldMs":[148.12480299999993,154.3442110000001,133.80879299999992,162.6405749999999,137.25341300000014],"newMs":[55.14618600000006,55.99672499999997,59.011953000000176,50.85244599999987,46.768604000000096],"pass":true}
```

### street-trees

```json
{"queries":2003,"groups":1450,"hits":43276,"identical":true,"oldMs":[65.82815600000004,64.19089399999996,62.989979000000005,59.53531900000007,62.08063400000003,63.22954500000003],"newMs":[17.894389999999987,17.308948000000044,17.05100200000004,16.21035500000005,16.076970000000074,19.767345999999975],"pass":true}
```

### street-plan

```json
{"districts":49,"paths":2941,"points":106880,"props":59981,"wires":14355,"identical":true,"oldMs":[298.84786399999984,248.82253100000003,246.35902399999986,250.89890000000014,233.5802819999999,252.8760400000001],"newMs":[278.79694399999994,246.24373500000002,228.88755000000037,228.87315499999977,223.86438899999985,227.47339599999987],"pass":true}
```

### gather-prefix（撤回实验）

```json
{"cameraCases":180,"instances":1473199,"updates":45,"bytewiseEqual":true,"oldViews":320136,"newViews":67884,"coldOldViews":320136,"coldNewViews":75684,"oldMs":[99.99634400000014,78.66877700000009,83.34150399999999,93.70159200000012,86.03612900000007,82.16195100000004,85.83942700000034,80.43312800000012],"newMs":[117.37502999999992,80.26423,77.32318699999996,80.553046,199.6561569999999,74.53490800000009,78.5648470000001,75.94729600000028],"pass":true}
```

### road-angle

```json
{"checks":200000,"invalidOld":31569,"invalidNew":0,"validAnglesIdentical":true,"realMapCrossings":4,"mapMaskBytes":37748736,"realRoadDataEqualWithLandStub":true,"pass":true}
```

### hud-map

```json
{"cases":4,"rgbaBytes":67108864,"actualMaskSize":6144,"bytewiseEqual":true,"oldMs":[625.037037,631.841445,633.2279710000003,717.3503110000001,667.5145900000007],"newMs":[114.6350169999996,104.12861100000009,121.35452299999997,166.77427399999942,105.77008299999943],"pass":true}
```

### startup-owner

```json
{"geometryDiagnostic":"e: geometry NaN unknown caller BufferGeometry vertices 2 first invalid 1 owner fixture-mesh/Scene mat fixture-material idx 0 attrs position | THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. [object Object]","ordinaryWarning":"w: a regular warning","startupImported":[{"tMs":0,"phase":"startup","gameSeconds":2.5,"error":"e: startup geometry NaN","count":3},{"tMs":0,"phase":"startup","gameSeconds":4,"error":"w: another warning","count":1}],"pass":true}
```

### profile-airport

```json
{"profile":{"Ax.tend":[5,5,1],"Ax.fly":[15,10,1],"Lv.step":[22,7,1]},"otherUnwrapped":true,"restored":true,"pass":true}
```

### shore-raster

```json
{"bytes":114431076,"bytewiseEqual":true,"results":[{"type":0,"oldMs":[105.93311900000003,107.93762500000003,117.25190999999995,112.68109600000025,140.18111100000033,105.35304399999995],"newMs":[82.64616300000012,88.54289900000003,133.18879700000025,77.45496999999978,98.27253100000007,79.98198599999978]},{"type":1,"oldMs":[383.5397299999995,377.39748599999984,377.4205229999998,523.980321,500.06500499999856,636.0991059999997],"newMs":[362.0910560000002,359.7766640000009,409.46543699999984,443.58571200000006,515.893419,714.2544690000013]}],"pass":true}
```

### surface-luma（未采纳实验）

```json
{"total":15728640,"identical":true,"results":[{"size":512,"oldMs":[67.03351899999996,41.150071000000025,33.33717899999999,41.69714099999999,32.36417400000005,32.809245000000146,28.918139999999994,27.706412999999884],"newMs":[68.10097099999996,58.424356999999986,44.507475,27.138109999999983,29.177490999999918,30.371744000000035,26.711004000000003,26.83115500000008]},{"size":1024,"oldMs":[105.30167099999994,100.3538689999998,106.85276499999964,104.37293499999987,102.29630100000031,102.95576600000004,100.67620099999976,110.11126099999956],"newMs":[107.00624100000005,109.85904899999991,100.85937600000034,108.46066500000006,102.9192250000001,108.50578900000028,111.3986960000002,101.85109800000009]}]}
```

### shore-row（未采纳实验）

```json
{"cells":8300435,"marked":1395971,"bytewiseEqual":true,"oldMs":[26.90335600000003,28.52069400000005,27.13781300000005,27.651726999999937,28.406445000000076,42.08407399999987,38.21823999999992,28.35597400000006],"newMs":[27.087066999999934,29.16933700000004,28.231118999999808,28.17508399999997,44.03540900000007,46.47768000000019,28.85708099999988,26.62500299999988],"pass":true}
```

### town-merge

```json
{"bytes":85073760,"vertices":628536,"models":96,"modelVertices":1734624,"bytewiseEqual":true,"boundsEqual":true,"oldMs":[210.34484999999995,230.07086200000003,235.55845200000022,209.17402700000002,240.5831760000001,375.0813109999999],"newMs":[97.10759800000005,93.27758799999992,93.10728100000006,119.85931000000028,92.89441400000032,97.63201599999957],"realOldMs":[754.1492609999996,820.2916480000004,710.9064289999997,910.7340110000005,856.9302650000009],"realNewMs":[396.8911900000003,348.68534399999953,293.24852499999906,327.2452169999997,321.5136080000011],"pass":true}
```

### ribbon

```json
{"bytes":115511872,"vertices":1804960,"checks":28,"identical":true,"oldMs":[179.02280699999983,178.241853,152.104417,190.8369849999999,200.75667099999964,172.74054099999967],"newMs":[87.80356600000005,76.22480000000041,65.89572199999975,94.43387400000029,96.5474079999999,67.73047599999973],"shortOldMs":[52.38054799999918,48.34182800000053,61.3328790000005,48.221997999999985,50.569226000000526,50.59078599999975],"shortNewMs":[19.5933500000001,23.509726000000228,32.92606200000046,23.022938999999496,20.822793999999703,19.31306300000051],"pass":true}
```

### shore-bank

```json
{"bytes":10709340,"verts":360444,"rocks":19726,"identical":true,"oldMs":[125.62095099999988,173.14105799999993,122.99733900000001,151.9616030000002,128.84559799999988,118.71986700000025],"newMs":[197.9108859999999,132.15516000000002,96.67091299999993,79.92177599999968,83.87927900000022,55.154313999999886],"pass":true}
```

### tree-pack

```json
{"trees":505250,"bytes":10105000,"arraysAndRngIdentical":true,"oldMs":[76.82954300000006,71.50454599999989,51.833315000000084,48.560204999999996,44.83192599999984,55.39548500000001],"newMs":[15.495265000000018,13.611902999999984,15.589870000000019,12.196371,13.107210000000123,13.482093000000077],"pass":true}
```

### sweep-pair（未采纳实验）

```json
{"cells":31273707,"bytewiseEqual":true,"oldMs":[534.7478499999988,589.026216000002,648.2848790000025,560.756440000001,564.7931810000009],"newMs":[513.2179549999992,510.80118400000174,567.3725119999999,560.6367399999999,552.3030559999988],"singleOldMs":[44.19581300000027,50.03042000000096,101.31610399999954,49.27048899999863,44.36066999999821],"singleNewMs":[47.95535600000221,47.78438500000084,49.08363100000133,49.418172000001505,47.11205900000277],"pass":true}
```

### signed-sweep（未采纳实验）

```json
{"cells":31273707,"distancesIdentical":true,"oldMs":[639.9889949999997,584.6304209999998,577.0376330000017,597.0170359999993,584.4278049999975],"newMs":[597.3668710000002,615.9517880000003,635.1351649999979,639.3641569999982,593.8408350000009],"oldBytes":75497472,"newBytes":37748736,"pass":true}
```

### coast-off（未采纳实验）

```json
{"checks":400100,"bitwiseEqual":true,"oldMs":[169.81049099999996,179.6166790000002,307.46416999999974,148.19102099999964,151.7860969999997,165.0695179999998],"newMs":[160.232524,190.50948800000015,223.984242,161.90138899999965,181.4985359999996,170.9569080000001],"pass":true}
```

### shore-pair-noise（未采纳实验）

```json
{"checks":520100,"offsetAndCacheIdentical":true,"oldMs":[613.5441959999998,661.1927809999997,549.1946149999994,538.6079689999997,546.0520619999998],"newMs":[602.6422789999997,557.7985600000002,661.5525909999997,595.1487369999995,586.9720549999993],"pass":true}
```

### shore-last-cell 初测（未采纳实验）

```json
{"checks":680100,"offsetAndCacheIdentical":true,"dense":{"oldMs":[459.74263999999994,458.0394649999994,466.72820299999967,455.61135600000034,477.59142599999996],"newMs":[400.44091800000024,415.54221099999995,426.45711700000084,414.3163830000003,401.8282229999995]},"random":{"oldMs":[340.3571600000005,334.7239439999994,302.8003080000017,326.42207300000155,340.26888399999916],"newMs":[304.56273599999986,338.81255299999975,342.2747729999992,310.2182959999991,302.49839900000006]},"pass":true}
```

### shore-last-cell 复测（未采纳实验）

```json
{"checks":680100,"offsetAndCacheIdentical":true,"dense":{"oldMs":[491.3174700000004,499.0086959999999,511.9521930000001,470.0894589999998,453.39420699999937],"newMs":[612.1875809999992,622.3358150000004,626.540661,635.5254000000004,568.9555189999992]},"random":{"oldMs":[329.988100999999,335.81518700000015,321.29828799999996,335.7812329999997,318.8979479999998],"newMs":[471.2711189999991,464.0025139999998,467.0912960000005,434.66646200000105,409.6254770000014]},"pass":true}
```

### shore-table-index

```json
{"checks":680100,"offsetAndCacheIdentical":true,"freeClears":true,"dense":{"oldMs":[393.1049430000003,394.1474089999997,401.3865970000006,392.881754,391.9323750000003,377.2902920000006],"newMs":[284.0108070000001,293.838111,288.836824,275.67735600000015,276.32590099999925,286.56145300000026]},"random":{"oldMs":[262.38878399999976,258.77342900000076,279.88339800000176,261.0629229999995,276.47767399999975,266.5146819999991],"newMs":[234.27372900000046,255.42012599999998,221.61664999999994,203.46334299999944,241.1667780000007,307.7391599999992]},"pass":true}
```

### shore-noise-index-retest

```json
{"calls":720006,"oldBytes":32542400,"newBytes":4905440,"oldMs":[71.53387699999996,85.19941499999993,151.60035700000003,82.16543700000011,132.41348900000003,79.76050499999997],"newMs":[89.83497599999998,69.50003099999992,81.93271299999992,65.06951099999992,59.95544700000005,66.55330400000003],"denseCalls":737881,"denseOldBytes":2958400,"denseNewBytes":2958400,"identical":true,"pass":true}
```

### shore-cp-index

```json
{"checks":320025,"offsetAndCacheIdentical":true,"gridCells":323,"gridReferences":406,"dense":{"oldMs":[335.3110969999998,352.48507999999947,340.269593,339.3016120000002,332.24828400000024,337.0473920000004],"newMs":[314.3418849999998,298.1934079999992,294.6099959999992,291.76016400000026,294.0271650000004,293.86967000000004]},"region":{"oldMs":[176.8261390000007,183.03297700000076,181.20559700000013,183.87715500000013,178.66947699999946,184.28075799999897],"newMs":[162.39595200000076,167.76376600000003,167.03977600000144,167.6217290000004,165.085196,156.41941000000043]},"random":{"oldMs":[246.66678899999897,206.62548900000002,203.52063799999996,208.64042399999926,233.21408399999927,215.97846500000014],"newMs":[202.60946799999874,202.42263300000013,238.0900529999999,209.54009199999928,219.71553099999983,238.9157699999996]},"pass":true}
```

### city-warp-saturation

```json
{"cases":194480,"farCases":168898,"identical":true,"oldMs":[76.59464200000002,76.41931699999998,77.18255099999999,78.00512499999991,74.90583300000003,76.99804499999982],"newMs":[65.69745999999998,64.67765900000006,65.81614799999988,66.53237999999988,65.31275400000004,67.06666399999995],"pass":true}
```

### green-warp-integration

```json
{"trees":49065,"newLots":13761,"treeValues":245325,"bins":81,"identical":true,"oldMs":[312.581408,315.8856269999999,315.8125359999999,323.5977119999998,286.63545799999974],"newMs":[296.012825,303.19288200000005,256.7935480000001,249.96228799999972,259.98888899999974],"pass":true}
```

### street-plan-warp-retest

```json
{"districts":49,"paths":2941,"points":106880,"props":59981,"wires":14355,"identical":true,"oldMs":[337.475326,277.5649689999998,235.87553400000024,231.57444799999985,228.74097600000005,273.461331],"newMs":[300.9590619999999,226.24614800000018,219.75207600000022,212.61274400000002,220.44496600000002,216.35582299999987],"pass":true}
```

### green-rot（未采纳实验）

```json
{"trees":49065,"newLots":13761,"treeValues":245325,"bins":81,"identical":true,"oldMs":[298.3023280000001,363.28314899999987,237.4831220000001,294.18607399999973,261.245508],"newMs":[306.71219599999995,329.1560729999999,286.029317,263.6051550000002,348.56112299999995],"pass":true}
```

### green-bounds（未采纳实验）

```json
{"trees":49065,"newLots":13761,"treeValues":245325,"bins":81,"identical":true,"oldMs":[403.98705900000004,612.0551169999999,307.7283729999999,454.0196619999997,372.0435779999998],"newMs":[409.3908449999999,484.85202000000004,375.43697999999995,418.0573409999997,420.66042500000003],"pass":true}
```

### green-plan-cache（未采纳实验）

```json
{"trees":49065,"newLots":13761,"treeValues":245325,"bins":81,"identical":true,"oldMs":[298.59817499999997,397.47556699999996,224.89985400000023,256.4147760000001,268.53135299999985],"newMs":[285.2463220000001,408.86984000000007,210.85667799999965,248.5056810000001,252.81247600000006],"pass":true}
```

### mesh-lathe

```json
{"meshes":320,"vertices":317544,"bytes":11700108,"identical":true,"oldMs":[60.486309000000006,55.32969800000001,55.10402099999999,59.0334049999999,50.00826200000006,62.159583999999995],"newMs":[37.87103199999996,38.43425300000001,38.42434400000002,38.57928700000002,45.91848099999993,28.192515999999955],"pass":true}
```

### mesh-tube（未采纳实验）

```json
{"meshes":401,"vertices":354384,"bytes":12991236,"identical":true,"oldMs":[60.12715800000001,24.687134000000015,93.59934799999996,26.656538999999952,29.67751099999998,28.806967999999983],"newMs":[38.196218000000044,41.15733799999998,36.84515099999999,37.42338700000005,33.709446999999955,25.93473599999993],"pass":true}
```

### lm-box 初测（未采纳实验）

```json
{"boxes":20000,"vertices":720000,"bytes":26640000,"identical":true,"oldMs":[65.70885300000009,76.15280800000005,79.37055299999997,71.99592000000007,76.51383499999997,72.24582899999996],"newMs":[58.962289000000055,63.70574499999998,68.73379099999988,64.99172299999987,64.51124900000013,59.408317000000125],"pass":true}
```

### lm-box 复测（未采纳实验）

```json
{"boxes":20000,"vertices":720000,"bytes":26640000,"identical":true,"oldMs":[75.55345299999999,73.09864300000004,77.1904149999998,77.64862500000004,78.07189300000005,73.64986199999998],"newMs":[76.44149600000003,68.48259600000006,67.51248999999984,62.49214099999995,96.84038899999996,81.69219999999996],"pass":true}
```

### lm-tri（未采纳实验）

```json
{"boxes":20000,"vertices":720000,"bytes":26640000,"identical":true,"oldMs":[42.63549999999998,41.120410000000106,44.85372499999994,41.73902199999998,44.99013500000001,46.28476599999999],"newMs":[48.63161100000002,41.07915800000001,42.22216500000002,43.04584299999999,43.42663099999993,41.175105999999914],"pass":true}
```

### shore-full-synthetic

```json
{"size":6144,"maskBytes":37748736,"textureBytes":18874368,"shoreSampleValues":60000,"outlineNumbers":8996,"identical":true,"baselineMs":3619.939672,"latestFirstMs":2725.158155,"prevMs":[3513.0602340000005,3216.7954640000007,3177.975332000002],"newMs":[2691.5793699999995,2759.299042999999,2491.076319],"pass":true}
```

### shore-zero（未采纳实验）

```json
{"size":6144,"identical":true,"results":[{"hard":false,"oldMs":[2665.171778000001,2764.291420999998,2555.3731719999996],"newMs":[2754.90761,2647.2008220000007,2715.6570890000003]},{"hard":true,"oldMs":[2271.846662,2517.926977000003,2555.2338760000057],"newMs":[2478.6006880000023,2410.8061270000035,2491.111772000004]}],"pass":true}
```

### city-index-pack

```json
{"instances":182673,"bins":303,"bytewiseEqual":true,"oldMs":[61.55544400000008,56.74554999999998,57.81551000000002,56.66617899999983,55.26439500000015,57.61384000000021],"newMs":[49.34756399999992,53.010857999999985,53.40000699999996,45.269101999999975,49.34493199999997,49.762721000000056],"pass":true}
```

### city-pack-index-retest

```json
{"instances":91333,"bins":150,"oldMs":[57.33251100000001,63.96597499999996,56.55249700000002,54.455613000000085,54.29640800000004,58.008159999999975],"newMs":[27.161996000000045,40.93374499999999,24.69666899999993,24.444102999999927,25.206144999999992,24.749885999999947],"bytewiseEqual":true,"pass":true}
```

### material-canvas-native

```json
{"engine":"@napi-rs/canvas","results":[{"size":512,"bytes":16777216,"oldCanvases":16,"newCanvases":16,"oldMs":[97.84398899999997,94.68700799999988,78.58752900000013,80.4887960000001],"newMs":[102.72146100000009,121.3424379999999,95.35210600000005,82.69935099999998]},{"size":1024,"bytes":67108864,"oldCanvases":16,"newCanvases":1,"oldMs":[203.22574799999984,182.39613000000008,135.3795729999997,151.95969099999957],"newMs":[173.2123120000001,142.4696289999997,133.04683299999988,119.44905900000003]}],"bytewiseEqual":true,"pass":true}
```

### material-canvas-mock

```json
{"results":[{"size":512,"bytes":16777216,"oldCanvases":16,"newCanvases":16,"oldBackingAllocations":16,"newBackingAllocations":16,"oldMockPeakBytes":16777216,"newMockPeakBytes":16777216,"newMockAfterBytes":16777216},{"size":1024,"bytes":67108864,"oldCanvases":16,"newCanvases":1,"oldBackingAllocations":16,"newBackingAllocations":1,"oldMockPeakBytes":67108864,"newMockPeakBytes":4194304,"newMockAfterBytes":0}],"bytewiseEqual":true,"decodeErrorsPreserved":true,"pass":true}
```

### clear-axis（未采纳实验）

```json
{"checks":400889,"hits":2319,"identical":true,"oldMs":[85.62376399999994,84.07996200000002,83.79784100000006,81.2390499999999,86.04276900000013,94.123832],"newMs":[89.79999399999997,94.54855599999996,93.59394399999996,95.71498099999985,90.13386100000002,130.1322419999999],"pass":true}
```

### green-dense-index（未采纳实验）

```json
{"queries":60075,"appends":1133,"matched":46448,"oldMs":[126.59768199999985,137.94692599999985,137.68069300000002,154.3610020000001,132.12081599999965,134.4741909999998],"newMs":[112.63752799999997,109.26333199999999,104.18689499999982,97.93341499999997,107.54465699999992,99.14898600000015],"pass":true}
```

### green-dense-integration（未采纳实验）

```json
{"trees":49065,"newLots":13761,"treeValues":245325,"bins":81,"identical":true,"oldMs":[262.40069800000003,380.91474900000003,202.196862,235.45537200000035,228.53292899999997],"newMs":[342.85697000000005,264.67407000000003,213.75779199999988,228.08454800000027,232.7624719999999],"pass":true}
```

### lm-lathe-reuse

```json
{"meshes":640,"vertices":651030,"bytes":23973192,"identical":true,"oldMs":[90.09011100000004,56.23499800000002,54.37686299999996,51.54365299999995,57.60064,51.83420100000012,54.386932000000115,56.187891000000036],"newMs":[74.29153999999994,42.260716,42.16274800000008,41.598116000000005,43.764774999999986,45.200579999999945,42.634184000000005,43.316384999999855],"pass":true}
```

### lm-buffer（未采纳实验）

```json
{"boxes":20000,"vertices":720000,"bytes":26640000,"identical":true,"oldMs":[46.867043999999964,42.64951300000007,52.928777999999966,49.244275000000016,42.77000500000008,46.49114400000008],"newMs":[45.30653799999993,45.537889000000064,43.22940500000004,42.219232000000034,43.70925700000021,42.75678300000004],"bufOldMs":[69.555253,16.668845999999803,14.844587000000047,19.597786999999926,16.569040000000086,22.668520999999828],"bufNewMs":[68.78027999999995,23.402012000000013,36.91335800000002,49.036519,15.442396000000144,39.4680800000001],"pass":true}
```

### still-direct（未采纳实验）

```json
{"instances":200000,"oldMs":[39.59041100000002,33.22614399999998,15.750450999999998,15.162682000000018,15.812607999999955,16.35545300000001,14.91542800000002,15.57996300000002],"newMs":[67.87058300000001,47.672819000000004,49.60150199999998,11.252451999999948,11.238591000000042,10.515768999999977,10.380966000000058,10.55188099999998],"identical":true,"pass":true}
```

### material-canvas-split-native

```json
{"engine":"@napi-rs/canvas","results":[{"size":512,"bytes":16777216,"oldCanvases":16,"newCanvases":16,"oldMs":[97.01554399999998,86.9086249999998,146.06161900000006,74.26094400000011],"newMs":[106.760537,144.330557,101.94764400000008,81.44392499999981]},{"size":1024,"bytes":67108864,"oldCanvases":16,"newCanvases":1,"oldMs":[215.6325569999999,128.85987799999975,211.70127799999955,141.8947049999997],"newMs":[116.8939190000001,120.77913399999989,135.89476300000024,119.20661899999959]}],"bytewiseEqual":true,"pass":true}
```

### material-canvas-split-mock

```json
{"results":[{"size":512,"bytes":16777216,"oldCanvases":16,"newCanvases":16,"oldBackingAllocations":16,"newBackingAllocations":16,"oldMockPeakBytes":16777216,"newMockPeakBytes":16777216,"newMockAfterBytes":16777216},{"size":1024,"bytes":67108864,"oldCanvases":16,"newCanvases":1,"oldBackingAllocations":16,"newBackingAllocations":1,"oldMockPeakBytes":67108864,"newMockPeakBytes":4194304,"newMockAfterBytes":0}],"bytewiseEqual":true,"decodeErrorsPreserved":true,"pass":true}
```

### material-canvas-low-retest（分支前）

```json
{"engine":"@napi-rs/canvas","results":[{"size":512,"bytes":16777216,"oldCanvases":16,"newCanvases":16,"oldMs":[145.28341899999987,210.0443909999999,159.71359100000018,121.03702999999996,98.39550499999996,101.67684599999984,113.33044800000016,122.02290100000027,96.24030500000026,141.58507700000064],"newMs":[188.55731300000002,325.1429400000002,113.42932199999996,156.4462450000001,124.27834799999982,134.545709,116.03895300000022,126.47212200000013,137.12650499999927,168.11304399999972]}],"bytewiseEqual":true,"pass":true}
```

### material-canvas-low-retest（分支后）

```json
{"engine":"@napi-rs/canvas","results":[{"size":512,"bytes":16777216,"oldCanvases":16,"newCanvases":16,"oldMs":[184.93508900000006,134.139727,128.51496300000008,116.97382799999968,112.71666199999981,118.56343900000002,112.24500899999975,95.09705399999984,94.32468100000006,108.92375399999992],"newMs":[134.710687,124.57516099999998,104.96507199999996,94.88495000000012,120.9357070000001,122.13792599999988,107.27845099999968,91.59452400000009,88.24533400000018,93.12501999999995]}],"bytewiseEqual":true,"pass":true}
```

### ground-canvas

```json
{"engine":"@napi-rs/canvas","results":[{"size":512,"bytes":3145728,"oldCanvases":7,"newCanvases":7,"newReleased":0,"oldMs":[72.13775699999997,62.77530900000011,72.32520199999999,73.69296399999985,79.49810400000001,68.64515499999993],"newMs":[86.51238999999987,75.35847600000011,72.9139419999999,86.96355999999992,77.16982000000007,74.13605199999984]},{"size":1024,"bytes":12582912,"oldCanvases":7,"newCanvases":3,"newReleased":2,"oldMs":[165.83756200000016,159.08778400000028,161.49796300000025,167.35562600000003,166.23225999999977,159.3989660000002],"newMs":[168.87202099999968,160.65921600000001,160.02452799999992,168.3327360000003,152.81195000000025,155.9846510000002]}],"bytewiseEqual":true,"decodeErrorsPreserved":true,"pass":true}
```

### ground-canvas-repeat

```json
{"engine":"@napi-rs/canvas","results":[{"size":512,"bytes":3145728,"oldCanvases":7,"newCanvases":7,"newReleased":0,"oldMs":[114.20861500000001,89.37489000000005,72.84007799999995,67.17289200000005,70.48010999999997,66.99171499999989],"newMs":[89.26485200000002,92.718707,74.33081800000014,68.37433899999996,74.42856200000006,73.13298299999997]},{"size":1024,"bytes":12582912,"oldCanvases":7,"newCanvases":3,"newReleased":2,"oldMs":[171.39853799999992,160.97134500000038,272.6244099999999,167.6370780000002,177.24400799999967,224.86222799999996],"newMs":[155.30920100000003,163.49035400000002,183.77171499999986,155.78502899999967,156.8107070000001,156.42502299999978]}],"bytewiseEqual":true,"decodeErrorsPreserved":true,"pass":true}
```

### ground-canvas-baseline

```json
{"engine":"@napi-rs/canvas","results":[{"size":512,"bytes":3145728,"oldCanvases":7,"newCanvases":7,"newReleased":0,"oldMs":[86.59553599999992,72.96921499999985,94.4346529999998,70.7447360000001,62.74516100000005,73.11924999999997],"newMs":[92.89942599999995,81.36850299999992,70.53522399999997,68.69555600000012,70.01627299999996,67.7168180000001]},{"size":1024,"bytes":12582912,"oldCanvases":7,"newCanvases":3,"newReleased":2,"oldMs":[277.92760899999985,157.196234,215.5939400000002,181.46583999999984,162.0972740000002,154.93947800000024],"newMs":[162.92033800000036,164.36040599999978,162.55582500000037,155.4748810000001,161.7770770000002,150.18376200000012]}],"bytewiseEqual":true,"decodeErrorsPreserved":true,"pass":true}
```

### shore-near-ring-rejected

```json
{"cells":3057555,"marked":511854,"oldWindowBytes":589824,"newWindowBytes":13056,"bytewiseEqual":true,"oldMs":[71.96139399999993,87.19427600000017,93.79826800000001,99.96561900000006,60.17969100000005,68.51126599999998,70.41533700000036,69.23554100000001,70.24540300000035,69.30978800000003,59.20534499999985,48.59975899999972],"newMs":[49.125855,56.50789499999996,52.657103000000006,61.873247999999876,54.386085000000094,63.35914699999989,53.08502700000008,57.42486700000018,49.534787999999935,39.4452110000002,31.85824599999978,33.10696199999984],"pass":true}
```

### shore-full-ring-rejected

```json
{"size":6144,"maskBytes":37748736,"textureBytes":18874368,"shoreSampleValues":60000,"outlineNumbers":8996,"identical":true,"baselineMs":3891.8536790000003,"latestFirstMs":2661.400181,"prevMs":[2461.773687,2612.822093999999,2459.9883530000006],"newMs":[2781.6817950000004,2805.629866000001,2438.5175560000025],"pass":true}
```

### shore-full-ring-repeat-rejected

```json
{"size":6144,"maskBytes":37748736,"textureBytes":18874368,"shoreSampleValues":60000,"outlineNumbers":8996,"identical":true,"baselineMs":3405.172298,"latestFirstMs":2593.784578,"prevMs":[2521.747398999999,2768.0217679999987,2735.4985620000007],"newMs":[2941.2823389999994,2862.636225,2879.719706],"pass":true}
```

### shore-sweep-interior-rejected

```json
{"cells":50164635,"bytewiseEqual":true,"oldMs":[184.80115000000023,177.08189500000026,181.43556199999966,184.26542999999947,179.64559000000008,190.6130979999998,175.84804099999928,180.55298799999946],"newMs":[150.01056999999946,151.12279399999989,149.14837699999953,147.2149560000007,156.97313899999972,146.00634300000002,143.68820200000118,148.6161890000003],"pass":true}
```

### shore-full-interior-rejected

```json
{"size":6144,"maskBytes":37748736,"textureBytes":18874368,"shoreSampleValues":60000,"outlineNumbers":8996,"identical":true,"baselineMs":3735.6246419999998,"latestFirstMs":2679.9765859999998,"prevMs":[2723.6313979999995,2792.5176250000004,2431.9331459999994],"newMs":[2807.973194,2744.900882,2558.708362000001],"pass":true}
```

### shore-full-interior-repeat-rejected

```json
{"size":6144,"maskBytes":37748736,"textureBytes":18874368,"shoreSampleValues":60000,"outlineNumbers":8996,"identical":true,"baselineMs":3237.415154,"latestFirstMs":2761.483902,"prevMs":[2810.160795,2655.3591499999984,2571.3716719999975],"newMs":[2651.077870000001,2806.6013839999996,2679.7991939999993],"pass":true}
```

### green-put-closure-rejected

```json
{"trees":49065,"newLots":13761,"treeValues":245325,"bins":81,"identical":true,"oldMs":[310.0981750000001,329.8930849999999,333.212771,278.1890410000001,275.5865259999996,218.483514,208.29003599999942,226.03388200000063],"newMs":[319.64328,303.155166,250.8248880000001,247.76086299999997,259.78287899999987,209.47638899999993,219.7824730000002,222.3523269999996],"pass":true}
```

### green-put-closure-repeat-rejected

```json
{"trees":49065,"newLots":13761,"treeValues":245325,"bins":81,"identical":true,"oldMs":[353.71314500000005,427.32216200000016,227.68330100000003,244.5807789999999,254.25060799999983,201.63393799999994,207.3227450000004,242.2974009999998],"newMs":[293.47345300000006,273.62439599999993,234.308223,218.43684499999972,234.98156300000028,252.633875,207.85561700000017,216.17587899999944],"pass":true}
```

### green-put-all-rejected

```json
{"results":[{"level":0,"trees":29104,"newLots":13761,"treeValues":145520,"bins":81,"oldClosureExpressions":6679,"newClosureExpressions":74,"identical":true,"oldMs":[255.83079999999995,256.6231,374.13297499999976,220.70526000000018,239.37333899999976,257.5468649999998,186.8510799999999,198.6403909999999],"newMs":[362.2641410000001,245.88439399999993,234.7289249999999,220.0544020000002,214.76848500000006,212.05294300000014,193.2156759999998,193.3273279999994]},{"level":1,"trees":43478,"newLots":13761,"treeValues":217390,"bins":81,"oldClosureExpressions":6679,"newClosureExpressions":74,"identical":true,"oldMs":[210.98125099999925,209.2934210000003,214.6934769999998,238.06106900000032,203.55377399999998,248.46514799999932,246.09352399999898,216.39373999999953],"newMs":[196.8673149999995,200.88376299999982,216.7979580000001,229.79813999999988,211.82426600000053,210.04788999999982,245.89533899999878,255.3173799999986]},{"level":2,"trees":49065,"newLots":13761,"treeValues":245325,"bins":81,"oldClosureExpressions":6679,"newClosureExpressions":74,"identical":true,"oldMs":[225.19285200000013,225.56944599999952,276.828696999999,211.27129400000013,221.95414299999902,225.12647700000161,208.53141799999867,250.07757499999934],"newMs":[210.77198800000042,203.6075180000007,225.9392710000011,215.81888199999958,236.22414599999865,229.05017399999997,243.07676600000013,276.22571400000015]}],"pass":true}
```

### town-half

```json
{"bytes":85073760,"vertices":628536,"models":96,"modelVertices":1734624,"bytewiseEqual":true,"boundsEqual":true,"oldMs":[95.6719750000002,91.09150299999965,93.27773400000024,95.47758700000031,95.25832499999979,93.50156699999934],"newMs":[83.95544299999983,73.2719130000005,78.95156300000053,78.61645399999998,72.51970299999994,75.7514970000002],"realOldMs":[320.3149709999998,321.18416400000024,310.29002000000037,313.58947199999966,307.4241570000004],"realNewMs":[249.68815399999949,261.74157600000035,245.46880200000032,248.80386399999952,254.9111550000007],"pass":true}
```

### town-median-rejected

```json
{"bytes":85073760,"vertices":628536,"models":96,"modelVertices":1734624,"bytewiseEqual":true,"boundsEqual":true,"oldMs":[74.42710799999986,72.10285999999996,77.44752699999981,74.54107399999975,80.962043,72.81903599999987],"newMs":[74.06233399999974,77.92239999999993,74.02212099999997,99.55692899999985,69.16098300000021,71.49825999999985],"realOldMs":[234.09679699999924,236.6357479999997,246.07678899999974,311.92181600000004,234.51257199999964],"realNewMs":[228.8730599999999,267.5781110000007,238.98827400000027,242.64714900000035,231.41953699999976],"pass":true}
```

### town-median-repeat-rejected

```json
{"bytes":85073760,"vertices":628536,"models":96,"modelVertices":1734624,"bytewiseEqual":true,"boundsEqual":true,"oldMs":[141.12245299999995,137.52644400000008,143.1695010000003,147.84907100000055,144.23297600000024,84.78130200000032],"newMs":[184.22307499999988,140.21306800000048,156.746709,134.00242999999955,102.26895199999944,88.61581999999999],"realOldMs":[260.71295800000007,256.19127299999946,244.09403699999984,248.423581,250.50103899999976],"realNewMs":[251.80162199999995,250.57521799999995,238.6149860000005,265.12930700000015,246.5640599999997],"pass":true}
```

### sky-row

```json
{"cases":16,"words":786432,"floatArraysIdentical":true,"bytewiseEqual":true,"overcast":{"cases":12,"oldMs":[26.954037000000426,30.361359999999877,28.51067299999977,27.704759000000195,25.572813000000224],"newMs":[6.372679999999946,15.405553999999938,7.285125999999764,6.24078499999996,6.427191000000221]},"clear":{"cases":4,"oldMs":[279.11894399999983,243.1183630000005,244.0658709999998,245.93455499999982,243.63536700000077],"newMs":[253.8228250000002,220.82050299999992,228.1019070000002,231.05582400000003,244.3455299999996]},"pass":true}
```

### sky-half-direct-rejected

```json
{"cases":16,"words":786432,"floatArraysIdentical":true,"bytewiseEqual":true,"overcast":{"cases":12,"oldMs":[11.926782999999887,9.55016599999999,8.861785000000054,7.853593000000274,7.108145999999579],"newMs":[5.824051999999938,5.845530000000053,5.7442479999999705,5.4348879999997735,8.113814000000275]},"clear":{"cases":4,"oldMs":[219.29547000000002,251.85592799999995,228.5246729999999,226.77915200000007,222.85426800000005],"newMs":[253.42568200000005,260.8128550000001,264.7862009999999,270.42025900000044,253.7476489999999]},"pass":true}
```

### sky-half-row

```json
{"cases":16,"words":786432,"floatArraysIdentical":true,"bytewiseEqual":true,"overcast":{"cases":12,"oldMs":[10.55981299999985,10.858690999999908,6.46309599999995,7.545437999999649,7.9324730000003],"newMs":[5.066482999999607,7.474797000000308,3.373490999999831,3.383205999999973,4.190523000000212]},"clear":{"cases":4,"oldMs":[226.4039630000002,219.51216699999986,226.03767100000005,217.52806099999998,228.1510930000004],"newMs":[220.29966100000001,251.45501600000034,222.4823919999999,220.01949100000002,219.83030300000064]},"pass":true}
```

### sky-half-row-repeat

```json
{"cases":16,"words":786432,"floatArraysIdentical":true,"bytewiseEqual":true,"overcast":{"cases":12,"oldMs":[7.691531000000396,12.313637000000199,8.921292999999878,6.1006359999996675,6.634439999999813],"newMs":[5.923912999999629,7.744919000000209,3.66399599999977,3.589212000000316,3.9867519999997967]},"clear":{"cases":4,"oldMs":[279.04730800000016,218.21336100000008,217.93255899999986,219.88899000000038,253.99750800000038],"newMs":[226.3381720000002,262.0791690000001,219.6403049999999,230.55771000000004,241.17532299999948]},"pass":true}
```

### noise-channel-stream-rejected

```json
{"words":4194304,"bytewiseEqual":true,"oldMs":[87.924622,76.30576100000008,64.94114200000001,63.37145399999997,64.758781,68.16873599999985,69.84018900000001,67.17172099999993],"newMs":[79.87194,64.59183800000005,78.93116399999997,62.06035600000007,76.05854699999986,65.46601199999986,80.45465200000012,61.337678000000096],"pairs":8,"pass":true}
```

### noise-row-generators

```json
{"words":4194304,"bytewiseEqual":true,"oldMs":[92.97523899999999,84.40211199999999,80.32736900000009,72.83482700000013,52.31079900000009,56.73830399999997,62.847391000000016,53.76120700000001],"newMs":[65.35152199999993,55.708928000000014,57.808869999999956,48.25067999999999,63.13191700000016,49.46473900000001,64.67752799999994,49.66694299999995],"pairs":8,"pass":true}
```

### noise-row-generators-repeat

```json
{"oldAllocated":{"count":36,"bytes":39649480},"newAllocated":{"count":36,"bytes":10318024},"words":4194304,"bytewiseEqual":true,"oldMs":[82.10607800000002,76.19649700000002,67.61641399999996,63.32927700000005,68.80450700000006,67.29397100000006,54.400941999999986,50.70958899999982],"newMs":[62.042471999999975,59.576036000000045,66.22524699999997,49.44579299999987,61.70227900000009,49.96857,65.8448800000001,52.950910999999905],"pairs":8,"pass":true}
```

### noise-row-generators-final

```json
{"oldAllocated":{"count":36,"bytes":39649480},"newAllocated":{"count":36,"bytes":10318024},"words":4194304,"bytewiseEqual":true,"oldMs":[101.22293000000002,99.90022299999998,86.84060199999999,75.337309,83.12864300000001,62.54573100000016,65.15882800000009,68.6004559999999],"newMs":[88.22470099999998,69.804394,59.446056,54.96855900000003,60.76447499999995,54.74599399999988,64.71443899999986,54.780140000000074],"pairs":8,"pass":true}
```

### noise-delta-rejected

```json
{"oldAllocated":{"count":36,"bytes":10318024},"newAllocated":{"count":43,"bytes":10375368},"words":4194304,"bytewiseEqual":true,"oldMs":[92.30476599999997,70.20258899999999,50.95122200000003,72.94849099999988,50.73424299999988,85.8865350000001,80.06572499999993,62.7856690000001],"newMs":[78.87475699999993,58.15542000000005,87.21467899999993,58.5041490000001,92.589021,89.98077899999998,83.728924,65.31477199999995],"pairs":8,"pass":true}
```

### sky-transmittance-cache-rejected

```json
{"cases":16,"words":786432,"floatArraysIdentical":true,"bytewiseEqual":true,"overcast":{"cases":12,"oldMs":[6.9764219999997295,8.52397400000018,3.642685999999685,3.496176000000105,3.5749580000001515],"newMs":[7.708007999999609,6.325874000000113,2.62896499999988,2.7748689999998533,2.8017809999996643]},"clear":{"cases":4,"oldMs":[218.357348,216.36360100000002,217.36270700000023,230.80659000000014,215.83552800000052],"newMs":[219.9227719999999,227.35113899999988,219.29256900000019,218.45679000000018,214.81549099999938]},"pass":true}
```

### sky-transmittance-lazy-rejected

```json
{"cases":16,"words":786432,"floatArraysIdentical":true,"bytewiseEqual":true,"overcast":{"cases":12,"oldMs":[3.958419000000049,3.9902939999997216,6.567117999999937,4.1256499999999505,3.564828999999918],"newMs":[3.7328419999998914,4.257057000000259,2.647324000000026,5.796240000000125,3.316823000000113]},"clear":{"cases":4,"oldMs":[217.4906759999999,221.79928800000016,218.05692099999942,208.76297499999964,210.68101600000045],"newMs":[263.96602900000016,258.00264000000016,253.94718600000033,250.0818479999998,239.29545599999983]},"pass":true}
```

### hud-gradient-rejected

```json
{"bytes":25804800,"bytewiseEqual":true,"oldMs":[16.68504699999994,21.287303000000065,33.27164000000039,12.998994000000039,10.268459000000348,12.793745999999828,11.753383000000213,23.933016999999836],"newMs":[10.662281999999777,9.778716999999688,13.920427999999902,13.717350000000351,10.575444999999945,11.268826999999874,13.746281000000181,19.891419999999925],"pass":true}
```

### hud-gradient-repeat-rejected

```json
{"bytes":25804800,"bytewiseEqual":true,"oldMs":[22.08729799999992,21.402334999999766,29.23316900000009,22.421916999999667,18.99972200000002,18.97443999999996,17.461813000000348,24.631174999999985],"newMs":[19.756186999999954,20.558133999999882,15.93119200000001,17.173416999999972,21.668497000000116,21.96487900000011,17.9697699999997,19.8529639999997],"pass":true}
```

### waves-index

```json
{"textureBytes":1048576,"textureBytewiseEqual":true,"scratchWords":524288,"scratchChanged":0,"scratchMaxDifference":0,"oldMs":[159.9009840000001,126.69139999999993,161.2733609999998,116.25579299999981,104.10623499999974,103.28416800000014,92.31674800000019,121.6992150000001],"newMs":[104.24925399999984,136.52199600000017,98.57996600000001,62.808086,87.59959800000024,103.71187199999986,76.24135899999965,72.01749000000018],"pass":true}
```

### waves-index-repeat

```json
{"textureBytes":1048576,"textureBytewiseEqual":true,"scratchWords":524288,"scratchChanged":0,"scratchMaxDifference":0,"oldMs":[91.02862599999992,93.39768399999991,73.99914199999989,94.27686000000017,69.61698999999999,77.74415799999997,66.58808199999999,67.44412999999986],"newMs":[77.0143119999999,89.25431900000001,77.29927099999986,62.2823699999999,65.0112489999999,64.35527900000011,64.39340399999992,57.22204499999998],"pass":true}
```

### solid-mesh-color

```json
{"cases":60,"bytes":28952784,"oldAlloc":{"count":60,"bytes":28952784},"newAlloc":{"count":30,"bytes":14476392},"results":[{"existing":false,"oldMs":[116.73481500000003,116.09447699999987,226.66218900000013,124.75208300000008,208.539135,131.86579099999972,114.52608899999996,106.40626399999974],"newMs":[62.693915999999945,34.45773499999996,16.564677999999958,9.63200299999994,25.402884000000086,23.08720399999993,10.953252000000248,10.668390999999701]},{"existing":true,"oldMs":[5.765280999999959,6.0038760000002185,12.696038999999928,1.0814559999998892,41.688256000000365,5.101912999999968,5.172413999999662,5.711962999999741],"newMs":[0.19543800000019473,0.17431600000008984,0.2102230000000418,0.1649720000000343,0.18917099999998754,0.264306999999917,0.2693300000000818,0.26446600000053877]}],"bytewiseEqual":true,"materialOptionsEqual":true,"pass":true}
```

### copies-palette-ungated-rejected

```json
{"instances":20000,"results":[{"name":"repeated","oldCalls":20001,"newCalls":6671,"oldMs":[14.969127000000015,21.152189999999962,10.440840000000037,12.761187999999947,15.43657300000001,13.610415999999987,14.75944000000004,13.327156000000002],"newMs":[10.148187000000007,9.37733099999997,11.203210000000013,10.966444999999965,10.515844999999956,8.81545699999998,9.985394999999983,9.93970399999995]},{"name":"varied","oldCalls":20001,"newCalls":20001,"oldMs":[12.373509000000013,14.437239999999974,12.565425000000005,11.993090000000052,12.313443000000007,11.805557000000022,12.55298700000003,10.138483999999949],"newMs":[12.485715000000027,15.568871000000058,16.362994999999955,12.405692000000045,11.52105000000006,14.021727000000055,17.152706999999964,12.96175500000004]}],"bytewiseEqual":true,"pass":true}
```

### copies-palette-gated

```json
{"instances":20000,"results":[{"name":"repeated","oldCalls":20001,"newCalls":6671,"oldMs":[16.075669000000005,18.496328000000005,14.11878999999999,12.598283000000038,12.557845999999984,12.825609000000043,12.812424999999962,13.795874000000026],"newMs":[10.27730299999996,11.42800299999999,9.314391999999998,10.690539000000001,9.785199999999975,11.95479800000004,8.914500999999973,9.122644000000037]},{"name":"varied","oldCalls":20001,"newCalls":20001,"oldMs":[10.164847000000066,7.796037000000069,7.382714000000078,11.23846500000002,6.855239000000097,8.832118000000037,12.53752099999997,22.842030000000022],"newMs":[17.26809400000002,5.968322999999941,6.165476000000012,7.444555000000037,5.889202000000068,7.644572999999923,7.30308500000001,15.231897000000004]}],"bytewiseEqual":true,"pass":true}
```

### copies-palette-final

```json
{"instances":20000,"results":[{"name":"repeated","oldCalls":20001,"newCalls":6671,"oldMs":[15.086308000000031,19.120626999999956,12.48072400000001,12.600900999999965,12.057341000000008,12.582627000000002,23.06006500000001,12.68712800000003],"newMs":[10.198836000000028,11.315972999999985,9.255751999999973,5.730651999999964,7.995562000000007,8.123845000000017,8.650779999999997,8.689058999999986]},{"name":"varied","oldCalls":20001,"newCalls":20001,"oldMs":[11.50733200000002,9.784510999999952,10.122618999999986,10.507663999999977,6.169001999999978,5.563220999999999,8.002171999999973,5.99518999999998],"newMs":[14.207353000000012,10.630475000000047,9.730244999999968,11.812865999999985,6.719292999999993,6.087083000000007,5.674681999999962,5.280540999999971]}],"bytewiseEqual":true,"pass":true}
```

### mask-words-rejected

```json
{"size":6144,"aligned":{"bytes":37748736,"oldMs":[79.88814000000002,76.943217,71.53407900000002,74.22039700000005,74.53967499999999,84.03451499999983,71.40842199999997,78.9061029999998],"newMs":[78.778638,75.550074,87.7515249999999,71.89797700000008,75.85820399999966,73.93885499999988,91.15030699999988,73.77802100000008]},"nativeCanvas":{"bytes":37748736,"oldMs":[187.08348399999977,196.17030699999987,238.92886799999997,424.6223829999999,497.68529800000033,357.21716300000026,333.88593499999934,313.92946499999925],"newMs":[215.720194,187.05683899999985,369.9480309999999,282.48853899999995,366.3480869999994,305.7910099999999,379.43005300000004,383.59502900000007]},"fallbackBytes":66049,"bytewiseEqual":true,"pass":true}
```

### green-edge-sort-local-rejected

```json
{"checks":450000,"matched":339335,"strictPredicatesEqual":true,"less":{"oldMs":[78.67879299999993,72.6360729999999,97.726766,72.46562500000005,72.14374599999996,73.14723100000015],"newMs":[49.73835399999996,43.17366399999992,47.608416000000034,37.79708199999993,50.27116299999989,50.38916300000005]},"greater":{"oldMs":[104.30919399999993,69.64296900000022,75.26942899999995,70.38105900000005,77.17236100000014,70.86144599999989],"newMs":[45.68641000000002,39.995754000000034,43.66672900000003,39.317899000000125,45.557380000000194,40.359140000000025]},"pass":true}
```

### green-edge-sort-full-rejected

```json
{"trees":49065,"newLots":13761,"treeValues":245325,"bins":81,"identical":true,"oldMs":[285.639129,279.22673599999985,233.77317299999982,283.1344469999999,224.68953999999985,230.28117599999996,210.60238500000014,221.99574699999994],"newMs":[361.5294950000001,308.45937100000015,220.86581899999965,280.40326400000004,211.12015400000018,223.19070499999998,222.40342099999998,226.74963099999968],"pass":true}
```

### city-plan-early-cls-rejected

```json
{"cases":[{"name":"dense","retained":3364,"oldMs":[81.00733200000002,74.72225200000003,147.46631000000002,76.87762699999996,79.631891,80.25515799999994,77.91166499999986,76.62776299999996],"newMs":[79.35797200000002,82.49471599999998,77.289444,80.404585,76.13732300000015,77.96660100000008,74.99484899999993,78.59423199999992]},{"name":"sparse","retained":653,"oldMs":[33.828494999999975,25.913866999999982,26.9541270000002,26.07040599999982,38.30866500000002,26.920366999999942,29.05762700000014,26.471974000000046],"newMs":[21.754826999999977,24.292593000000124,20.99927700000012,21.38551099999995,24.470969999999852,22.10038499999996,21.121058999999605,23.95619600000009]},{"name":"empty","retained":0,"oldMs":[6.54813699999977,6.308410000000094,6.292852999999923,6.3006249999998545,6.371546999999737,6.576336000000083,6.606960000000072,6.4889860000002955],"newMs":[2.195263999999952,2.258777000000009,2.710287000000335,1.9617920000000595,2.385113000000274,2.259143000000222,2.6539010000001326,1.980290999999852]}],"identical":true,"pass":true}
```

### city-plan-early-cls-full-rejected

```json
{"trees":49065,"newLots":13761,"treeValues":245325,"bins":81,"identical":true,"oldMs":[346.5262,308.3939949999997,250.14440000000013,307.1738190000001,263.384376,268.1259169999994,241.552369,271.74564199999986],"newMs":[346.605227,270.2721040000001,272.08086300000014,344.6241960000002,237.58066800000006,318.8304619999999,243.65445499999987,260.84403999999995],"pass":true}
```

### sky-ray-final

```json
{"cases":16,"words":786432,"floatArraysIdentical":true,"bytewiseEqual":true,"overcast":{"cases":12,"oldMs":[5.86950300000035,5.146115000000009,10.864645999999993,5.640140999999858,18.022195999999894],"newMs":[5.774016000000302,5.846770000000106,6.9530979999999545,4.753652999999758,7.310237000000143]},"clear":{"cases":4,"oldMs":[277.3681389999997,240.26724700000068,229.82223599999998,231.97253199999977,236.36578800000007],"newMs":[281.4076359999999,234.3908809999998,214.35999900000024,205.49858200000017,206.80214699999942]},"pass":true}
```

### sky-ray-repeat

```json
{"cases":16,"words":786432,"floatArraysIdentical":true,"bytewiseEqual":true,"overcast":{"cases":12,"oldMs":[3.4014320000001135,4.77523199999996,4.176498000000265,5.028815000000122,4.108888000000206],"newMs":[4.614132000000154,5.219546999999693,5.545248999999785,8.22970499999974,3.9217579999999543]},"clear":{"cases":4,"oldMs":[217.09674300000006,254.8223820000003,252.0679540000001,263.00453000000016,255.07960600000024],"newMs":[229.76047100000005,224.1557789999997,219.64870900000005,225.24484500000017,228.3448159999998]},"pass":true}
```


### 12/26 上午 2:24 PST · M4-Dot 通用渲染提交计数器独立验收

- 参考基线 main 799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d (24.42)；本次只在抽象立方体独立场景进行，不运行或修改正式游戏。此前 night-dot f2c21195a256ae1118b23e3277121071c366a20f。
- Windows Chrome WebGL2，Three.js 0.159.0 (REVISION=159)，依赖 bytes=668024，SHA-256 7b1c5d75b28d9de15042e2b374f83566d8c7146697af8fdeb4558b0fb528a585。64×64 普通抽象 box，离屏1次，主场景2次，明确一个 reset，原始累计统计与每次 draw 实际增量对账，不额外调用渲染。GPU 样本开工前 3,7437,37.53（GPU利用率、MiB、温度），非独占证明。
- 实际实例 n=4/0/1/2/3 三角形与 calls 分别 132/5、36/3、60/5、84/5、108/5，5/5 通过，每帧完整5行（零实例记录两行0增量），unknown=0/0，unclassified=0/0，WebGL error=0，5/5 原函数成功恢复。重复绘制分别计数；实际采样耗时不作为FPS或GPU耗时。
- 独立 Windows Node 模拟: 5组计数一致、故意漏记 12/1 明确 invalid、额外 reset invalid、异常不吞原始错误且恢复、超时恢复、重复采样可重新启动。原始结果保留。
- [完整真实浏览器 JSON](night-dot-tests/ordinary-frame-accounting-browser-0224.json) / [完整 mock JSON](night-dot-tests/ordinary-frame-accounting-mock-0224.json) / [浏览器复现服务](night-dot-tests/ordinary-frame-accounting-browser.cjs) / [mock复现](night-dot-tests/ordinary-frame-accounting-mock.cjs)。隔离标签页已关，临时服务已停止。
- 没检查：正式游戏自然帧入口、正式游戏各渲染阶段/对象构成、正式游戏首帧与重复帧、GC、实际GPU时间/显存/帧率；未改任何正式代码或画质。该工具只证实通用 renderer.info 计数边界与对账方法，不把抽象场景的计数或耗时解读为正式游戏结论。

- 上午2:27补充：第二个通用计数器在第一个尚未结束时创建并开始，V1模拟中 overlapAccepted=true, firstRestored=false, secondRestored=true **但 trueDrawRestored=false、trueResetRestored=false**，不能盲信各实例自己的 restored。V2在 start 时捕获原函数、以每个 renderer 的独占采样标记拒绝重叠；模拟实际36行完整记录（超过20）、两次 reset 三个边界、432 triangles/36 calls，下一样本12/1，真正原始函数恢复。原有模拟全部通过。[V2隔离候选](night-dot-tests/ordinary-frame-accounting-v2-mock.cjs) / [原始反例与新结果](night-dot-tests/ordinary-frame-accounting-v2-0227.json)。V2尚未重做真实浏览器验收，不替代上一个 V1 的5/5实测，不改正式游戏。

- 上午2:29 V2独立真实 Windows Chrome 复验（Three r159同一SHA、64×64抽象box）：12个普通立方体三次既定pass；同renderer第二计数器重叠开始确实拒绝，36条全明细、432 triangles/36 calls、两次reset三边界，各段144/12；raw/detail相等、unknown/unclassified=0/0、原函数真实引用恢复（不是仅自报）。下一自然测试帧12/1、恢复成功，GL error两帧0。实际两帧通过；GPU开工前3%、7520MiB、36.96°C，非独占，不主张帧率或GPU执行耗时。完整[真实浏览器JSON](night-dot-tests/ordinary-frame-accounting-v2-browser-0229.json) / [复现脚本](night-dot-tests/ordinary-frame-accounting-v2-browser.cjs)。标签已关闭、临时服务停止。仅抽象软件诊断，正式游戏未改、未检查其性能。


### 12/26 上午3:00 PST · 通用启动网络诊断器真实浏览器覆盖验收

Windows Chrome，Node v24.24.0 临时本机服务（127.0.0.1，仅自编合成请求，运行完关闭），不运行正式游戏。此前的 startup-network-observer.js 早期监听器用实际浏览器验证：Resource Timing 缓冲上限故意设为3，8个先行、5个后续小资源请求。
- 早装观察器：13/13 个目标资源全部保留；普通 getEntriesByType(resource) 仅3条，nativeDropped=0，localDropped=0，foreign=0。
- 晚装观察器：7/13，漏6条先行资源，nativeDropped=6，localDropped=0，foreign=1（浏览器中额外一条跨域资源占一个原生缓冲槽；不记录其URL或名称）。两个试验均支持资源观察器，stop 后记录数量不变、新请求未记录，均去除 query。实际原始时间字段保留；晚装直接缓冲列表的单个外域路径脱敏，不是合成测试目标。
- 结论：仅在加载后读取缓冲可能漏掉启动证据；早期观察器在这个独立实例中完整记录。应报告丢弃数以及观察器启用时机，不把资源等待总和当关键路径。此结果不是启动速度改进、GPU/显存/FPS或正式游戏性能实测；未修改正式游戏或观测器逻辑。
- [实际浏览器结果](night-dot-tests/startup-network-browser-0300.json) / [独立复现 fixture](night-dot-tests/startup-network-browser-0300.cjs)。开工前 GPU 12%,7448MiB,36.74°C，非独占；测试没有GPU绘制。
