# 《东京 747》继续优化+找 bug（v24.38，main e96ac7b/84e9df6）

只读，未改仓库。实测背景：lab steps q=0 errors none，St.step 26.36ms / Fx.frame 8.27 / Br.add 4.39。以下 bug 与改法均为读代码推测，未实测；遵守 do-not-change（TAA 抖动对齐、hypot→sqrt、地面高度缓存、partial upload、MSAA、自动降画质）。

## 1. Lab 网址参数清单（q=0 无显卡可用）

Base: https://shanxiangxiao99-del.github.io/tokyo-747/game/index.html

- `?lab=1&q=0` 面板，标题 LAB READY
- `?lab=1&q=0&run=steps` ★ 只算撞楼 ×2（300 步/次）
- `?lab=1&q=0&run=buildingsteps` ★ buildings(false,40,6) 只算版（注意 URL 写死 40 个目标，不是任务单控制台版的 47）
- `?lab=1&q=0&run=all` 软件画图时自动降为只跑 steps
- `?lab=1&q=0&run=modes|crash|crash3|again|soak` 有画面，fps 无意义
- `?lab=1&q=0&run=buildings` buildings(true,40,8) 有画面版，无显卡不要用（全 NOTHING WAS HIT）
- `?lab=1&q=0&run=flicker` 软件渲染数字仅供参考
- `?test=crash&q=0` 旧快速测试；`&from=3479,228,-7102&hdg=336&kmh=860&dive=22&sec=12` 自定义撞击
- `&profile=0` 关函数计时（默认开，关了就没有 functions/worstSteps 表）
- compare/swap、memory、draws、bundle 详情：控制台专属，网址触发不了（bundle 可点「下载全部数据」按钮）
- 标题 LAB BUSY→LAB DONE（出错也 DONE，看 errors 段）；结果在面板 #report，全量在 window.LAB.data
- 无 seed 参数（内部写死 747）；q 必须显式写 q=0，否则可能回落极致

推荐无显卡无控制台顺序：run=steps → run=buildingsteps，等 LAB DONE 读面板。

## 2. 问题清单（最多 10 条，重要在前，全部读代码推测）

1. **[bug·高] bldg.js:2806-2827 远处碎块时间放大**：fc 每帧只加一，子步循环里远处判定相同，fly 每子步都 fly(k,h·m)，合计 m·dt。dt>0.034（<29fps，撞楼帧率）且碎块离镜头 >167m 时下落/老化快 2–4 倍。改：子步计数或只在 s===0 fly。
2. **[bug·高] bldg.js:2793-2795,2760-2785,3023 Bd.act 自动衰减**：按帧时衰减到 0.3·ACT0，trim() 凑数 kill/settle 碎块，违「画质不能自动降低/排队不丢」；Bd.reset 不恢复 act/shm，下一局开局就被 trim。改：去掉衰减或 reset 恢复、衰减按秒。
3. **[bug·中高] struct.js:994-995 St.wreck 双重减速**：组循环已含 b 本身，又单独 multiplyScalar 一次，系数 (1-0.6k)²，每次残骸撞结构都改变结果。改：去掉单独那次。
4. **[bug·中高] damage.js:732-735,1133-1150 Dm.J 只增不减**：10 分钟可达 10⁵ 条；Dm.to(n) n>日志长时写稀疏数组，再回放对 undefined 取下标崩溃（现有调用方能否传出此 n：不确定）。改：钳制 n、日志上限/压缩。
5. **[优化] bldg.js:2897-2927 Bd.step 上传段扫全部 used**：q2 used 上限 56000，每帧重写已 settle 碎块 iP/iQ。改 touched 列表只抄动过的块（不动 _updateRange）。推测 q2 省 0.2–0.6ms/帧，q0 测不出。风险：漏登记写点画面停旧位置。
6. **[优化] damage.js:494-638 Dm.wound 内层像素循环**：面积随 r²，大 r 单次 4万–17万像素。行不变式外提、圆外像素按行收缩（约 21%）、通道门控、mark 按 tile 去重。推测 Dm.hit 降约一半。
7. **[优化] struct.js:337-346,199-235 St.hit 全成员 near() 无粗筛**：存 m.rr 做 distSq 粗筛（判定严格一致）、near 闭包改模块级。推测大结构省 50–90%。
8. **[bug·中] bldg.js:2857-2860 opq>4000 整队丢弃 + Bd.step 无 dt≤0 守卫**：邻居房间永不开无补排；暂停时 Bd.step(0) 仍 trim 杀碎块、继续开房间。改：分批保留队列、dt≤0 早退。
9. **[优化·compare-ready] fx.js:824-857 Fx.stepParts 每粒子 Math.exp**：dt 全帧相同、drag 高度重复，按 drag 缓存，逐位等价。推测粒子数千时省 0.05–0.2ms。附 wrapper 见 opt-candidates-2.md。
10. **[优化·compare-ready] break.js:4114,4225 Br.add shader 字符串**：一次 add 最多拼 3 次约 8KB + G.mat 拼 23KB。Br.frag 记忆化 wrapper（手动计时，compare 测不到 Br.add）；内部缓存 dress0 切片组合。

其余候选与低 severity bug 见子报告：lab-url-params.md、bug-hunt-steps.md（17 条）、opt-candidates-2.md（10 条），均在 ~/workspace/tokyo-747-audit/。

## 查过合规
夜锐化三层（fx.js:524,656,710）都有 uNt 门控；动态模糊唯一调用方传 0；五文件无屏幕文字/自动镜头。

---
## Claude 对着代码核对的结果（12 月 25 日 12:40 am，只读，没有跑）
- 第 1 条 **不成立**：中间几帧按 h 滑行，轮到那一帧先退回 h·(m-1) 再走 h·m。每个子步都这样做，m 帧加起来正好是 m·dt，没有变快。不要改。
- 第 2 条 **成立**：慢于 38 帧时会动的碎块上限逐帧降到最低 30%，重来时不恢复。
- 第 3 条 **成立**：组循环已经包括 b，后面又减一次。
- 第 4 条 **一半成立**：`Dm.to` 应当把 n 限制在日志长度以内；现在的调用只会传记录过的值，没找到会崩溃的路径。
- 第 8 条 **成立**：队列超过 4000 直接清空；`Bd.step(0)` 也会跑 `trim()`。
- 第 5、6、7、9、10 条没有核对。
- 开头写的「St.step 26.36ms」是已经作废的那份数字，不要引用。

## 同一次转来的实验室结果（没有显卡，SwiftShader，q=0，run=steps，24.38）
载入 40.9 秒，全好 181.6 秒。每步 9.7/14.5/34.4 ms（中位数/p95/最慢），合计 3528 ms，坏楼 103，没有报错。
平均每步最花时间：Wr.step 1.5，Bd.step 1.44，Sh.step 0.81，Ft.kit 0.72，Sh.floor 0.44，City.hit 0.44，Bd.where 0.4，Bd.strike 0.4。
最慢一步：Wr.step 自己 7.8（连里面 22.5），Bd.smash 自己 3.5（连里面 15.4，6 次），Jet.dent 2.8，Gs.shock 1.9。
几秒一次的长停顿是软件画图造成的（JS 只有 31 到 46 ms），不算数。Nw.shot 4481 ms 也是软件画图读回画面，不算数。
