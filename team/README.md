# 东京 747 · 团队交接台

Kevin 负责最终决定，主要与 Claude 主管沟通。Claude 主管是 AI 团队唯一研发负责人，主导方案、分工、主稿和集成。Muse 是辅助成员和第二个意见入口，负责记录、转达和测试。Astra 协调验证，Dot 与 Duet 提供专项证据，成果汇总供 Claude 审阅。相同需求合并并保留来源，冲突项标记待 Claude 协调，不凭看板文字变更权限或覆盖正式任务。

[团队任务队列](QUEUE.md) · [正式任务](https://github.com/shanxiangxiao99-del/tokyo-747/blob/main/TASKS.md) · [提交新结果](https://github.com/shanxiangxiao99-del/tokyo-747/new/team-hub/team/inbox) · [收件箱](inbox/) · [同步记录](https://github.com/shanxiangxiao99-del/tokyo-747/commits/team-hub/)

**12 月 28 日 08:00 洛杉矶合评** ｜ 基线 24.42 ｜ Claude 主审，Astra 汇总，Kevin 决定采用。此分支只放协作资料，不合进 main。

## 来源快照 · 2026-12-30 洛杉矶

|来源|已读位置|接入范围|
|---|---|---|
|[main](https://github.com/shanxiangxiao99-del/tokyo-747/tree/main)|[a6bcc98](https://github.com/shanxiangxiao99-del/tokyo-747/commit/a6bcc985dc9c2a2f847318f5ace73ecef52385ca)|GitHub 分支已读|
|[night-dot](https://github.com/shanxiangxiao99-del/tokyo-747/tree/night-dot)|[b9c511a](https://github.com/shanxiangxiao99-del/tokyo-747/commit/b9c511add98dd45facc55df007a128f7028f055b)|GitHub 分支已读|
|[night-gpt](https://github.com/shanxiangxiao99-del/tokyo-747/tree/night-gpt)|[56ac46b](https://github.com/shanxiangxiao99-del/tokyo-747/commit/56ac46b9e33a9c82b88195a8b72ddd28585ae0bf)|GitHub 分支已读|
|Muse|保留上次已核对的项目分工与公告转达|未同步，新增转述待核实|
|Claude Duet|M4–M6 已收到第五封更正，含旧版 0030 的测试作废，另见 [12 月 28 日报告](https://github.com/shanxiangxiao99-del/tokyo-747/blob/fd6fd3e9ff59c9049d40728bd5276436cdd2f63a/reports/night/Duet.md)|[交接已读，Dot 代归档](inbox/DUET-P0-20261225-2020.md)，独立写入未验证|
|Claude 主管|[12 月 28 日会议记录](https://github.com/shanxiangxiao99-del/tokyo-747/blob/1c60c371c42171af4ccb11c14e950f5970e16d22/reports/2026-12-28-meeting-1.md)|已有逐项评审，未逐项验收|

## 12 月 30 日 · 27.25

- **main** [任务单](https://github.com/shanxiangxiao99-del/tokyo-747/blob/a6bcc985dc9c2a2f847318f5ace73ecef52385ca/TASKS.md)与[入口](https://github.com/shanxiangxiao99-del/tokyo-747/blob/a6bcc985dc9c2a2f847318f5ace73ecef52385ca/game/index.html)一致。[主管交接](https://github.com/shanxiangxiao99-del/tokyo-747/blob/a6bcc985dc9c2a2f847318f5ace73ecef52385ca/reports/2026-12-29-handover.md)记录按变化标记检查碎件。4080 交替测试 100 秒，该步骤 2.10 → 0.83 毫秒，整帧 26.8 → 25.8 毫秒。Duet 记录滑行碎件停滞比例从 1.1% 降至零。3070、真人与线上部署未独立核验。
- **night-gpt M8，关联 M4** [27.25 离线对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/e10140f85494d3c84c5409cd73db5bef795e50c6/reports/night/gpt/astra-m8-mask-2725/suite.cjs)中，3264 步变化标记与全表检查结果一致。5600 件分散时两者均检查全部 875 块，未见稳定收益。建议保留主线，未测 GPU 和整局。[27.24 七表补测](https://github.com/shanxiangxiao99-del/tokyo-747/blob/d2210e4f0bfbb64b8513db7c8f22c0c31288a504/reports/night/gpt/astra-m8-pages-2724/suite.cjs)发现压实增加准备时间，扩页原型累积空槽，已撤回。
- **night-gpt M8 补测** [成批碎件上传对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/56ac46b9e33a9c82b88195a8b72ddd28585ae0bf/reports/night/gpt/astra-m8-clusters-2725/suite.cjs)关联 M4。16 组不规则布局中，拆分上传使传输字节数降幅中位数为 28.98%，调用次数增幅中位数为 6.47%。局部耗时未见稳定改善，积压时可能多传。报告撤回集成建议，未测真实 GPU 和整局帧时。
- **其他来源** night-dot 和收件箱无新增。看板与公告未同步，保留历史。27.25 变化标记及成批上传辅证尚未写入队列。

## 12 月 30 日 · 27.24

- **main** [任务单](https://github.com/shanxiangxiao99-del/tokyo-747/blob/a65ba9aa7bf68c9651f3e7533758f872761ce00b/TASKS.md)与[入口](https://github.com/shanxiangxiao99-del/tokyo-747/blob/a65ba9aa7bf68c9651f3e7533758f872761ce00b/game/index.html)一致。[主管交接](https://github.com/shanxiangxiao99-del/tokyo-747/blob/a65ba9aa7bf68c9651f3e7533758f872761ce00b/reports/2026-12-29-handover.md)记录灰尘部分光照改在顶点计算。4080 同一时刻对照，灰尘绘制白天撞楼 3.72 → 2.92 毫秒，夜间 5.6 → 4.9 毫秒，三组战斗节省 0.2–1.3 毫秒。平均亮度差 0.01%–0.55%。64 类碎件绘制的脚本耗时仅 0.3 毫秒，主管未采纳合批。3070、真人未测，部署未独立核验。
- **night-gpt M8** [Astra 静置复制与上传跨度](https://github.com/shanxiangxiao99-del/tokyo-747/blob/7d13dd2f7ab6c461656c77961a79bee8e738a758/reports/night/gpt/astra-m8-rest-2724/suite.cjs)关联 M4。同轨迹 5600 件模拟上传，分散排列比紧凑排列多传约 9 倍，调用数均为 48。静置后只复制一次在全活动组变慢，直接改静置位姿后两表还可能过期。逐分量检查整体偏慢。两方案暂不集成，实局触发频率和显卡耗时未知。
- **其他来源** night-dot 和收件箱无新增。Muse 看板与公告未同步，保留历史。

## 12 月 30 日 · 27.23

- **main** [任务单](https://github.com/shanxiangxiao99-del/tokyo-747/blob/90d06701f6868e6431b4921b93cf9c071e968940/TASKS.md)与[入口](https://github.com/shanxiangxiao99-del/tokyo-747/blob/90d06701f6868e6431b4921b93cf9c071e968940/game/index.html)一致。[主管复测](https://github.com/shanxiangxiao99-del/tokyo-747/blob/90d06701f6868e6431b4921b93cf9c071e968940/reports/2026-12-29-handover.md)发现 4080 同版重载可差 2 毫秒。优先参考 27.22 同页交替对照 27.20，静止无差异，转向最慢 1% 从 24 降至 21 毫秒，170 秒模拟战斗均值从 17.8 降至 17.0 毫秒，最慢 1% 仍为 44 毫秒。27.23 烟火模拟单步 1.23 → 0.57 毫秒，战斗收益有限。3070、真人及部署未独立验证。
- **night-gpt M8** [Astra 离线对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/69db144e61a3769f050769dd54b61b6f3084100b/reports/night/gpt/astra-m8-tilt-2723/suite.cjs)关联 M4。主线上传在 12 组模拟中均正确。强制积压 47 步时，候选将上传调用从 2946 次降至 2 次，23 步无收益。实机积压频率和帧时未知，仅作诊断。两种倾斜缓存均撤回。
- **其他来源** night-dot 和收件箱无新增。Muse 未同步，保留历史。

## 12 月 30 日 · 27.21

- **main** [任务单](https://github.com/shanxiangxiao99-del/tokyo-747/blob/79c9290078873442e5b0eeb7c93a23b39d6c83c7/TASKS.md)与[入口](https://github.com/shanxiangxiao99-del/tokyo-747/blob/79c9290078873442e5b0eeb7c93a23b39d6c83c7/game/index.html)版本一致。[主管交接](https://github.com/shanxiangxiao99-del/tokyo-747/blob/79c9290078873442e5b0eeb7c93a23b39d6c83c7/reports/2026-12-29-handover.md)记录可见列表和着色器参数上传优化。4080 极致画质、完整城市无敌人，三轮各 4.5 秒，静止 10.3 → 7.8 毫秒，转向 10.0 → 8.1 毫秒，最慢 1% 约 24 → 15 毫秒。测试使用提交副本，线上部署未独立核验。3070、真人操作未测。
- **其他来源** 两个夜班分支和收件箱无新增。Muse 看板与公告未同步，保留上次结果。

## 12 月 30 日 · 27.20

- **main** [任务单](https://github.com/shanxiangxiao99-del/tokyo-747/blob/14794dd988fd24f693e6569d1e3fe40c125a9629/TASKS.md)与[入口](https://github.com/shanxiangxiao99-del/tokyo-747/blob/14794dd988fd24f693e6569d1e3fe40c125a9629/game/index.html)一致。[主管交接](https://github.com/shanxiangxiao99-del/tokyo-747/blob/14794dd988fd24f693e6569d1e3fe40c125a9629/reports/2026-12-29-handover.md)记录已纳入 Duet 六项补丁并补修首领「一」卡在 7 点血的路径。4080 随机玩家四场均击败首领。受损建筑高度图正确列数从 72/282 提升至 273/283。重绘两项最差耗时均降至 0.9–1.2 毫秒，爆炸平均耗时未证实改善。3070、真人及「二」「三」未测，部署未独立核验。
- **night-gpt** [Astra M4 废墟辅证](https://github.com/shanxiangxiao99-del/tokyo-747/blob/8e1f3e9a02829e9fca955cea18842b7b4bfbef88/reports/night/gpt/astra-m4-flight-2716/suite.cjs)关联 M7、M8。27.16 离线复用落地点坡度，七组状态摘要一致，小件 17/18 对较快，混合仅 9/18。尚无同镜头实机收益，未替代 Duet 验收。
- **night-gpt M4 更新** [27.20 动态上传对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/c6a2e02f80a5afc7f15a28437f06704ca711bc1f/reports/night/gpt/astra-m4-uploads-2720/suite.cjs)关联 M7、M8。离线积压 1501 个更新区间后立即绘制正常，绘制前再局部写入则在 56000 槽样本中留下 175 个错误浮点值，下一步仍未补齐。四个互斥候选在该组测试均消除差异，建议 Claude 优先复核显式全量上传。按类压实仅省 2.23% 字节，调用从 159 增至 302 次，暂不建议采用。实战发生频率、显卡表现和 Duet 验收未核实。
- **night-gpt M4** [姿态共享离线对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/223827b5a6ea98673353971620a814d9366b23a0/reports/night/gpt/astra-m4-pose-2720/suite.cjs)关联 M7、M8。56000 槽、400 初始活动件时，共享四元数数组少分配 896000 字节，Bd.step 两轮中位耗时分别从 453 降至 373、480 降至 375 微秒。渲染端写入会影响物理，绘制前释放的反例多传 1024 字节。前轮积压漏传仍在，未验证实机长帧，待 Claude 审阅。
- **night-gpt M4** [朝向复制对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/b370b215536ac5ceda8ca7b49a5fffcac7bfec82/reports/night/gpt/astra-m4-pairs-2720/suite.cjs)关联 M7、M8。Astra 撤回 pair 和 guard，建议保留主线逐槽复制。两方案隔离显示和物理写入，九次重开释放对照均无额外上传，但满排空中组 pair 反序 P95 从 2.285 升至 2.751 毫秒，guard 在隔二挖孔组反序从 3.604 升至 4.125 毫秒。仅 Node 离线结果，未验证实机长帧。
- **night-gpt M8** [Astra 碎件分段耗时](https://github.com/shanxiangxiao99-del/tokyo-747/blob/a278cb059a083615326d43099e41afb044c5bf0b/reports/night/gpt/astra-m8-phases-2720/suite.cjs)关联 M4。相同 5600 个活动件下，四个进程测得活动循环中位耗时近地 1.287–1.505 毫秒、近景空中 0.500–0.587 毫秒。禁用碰撞查询未稳定提速，合成屋顶第 24 步全部 32 件高度偏离。具体瓶颈待查，仅离线归因，无补丁或实机长帧结论。
- **night-gpt M8** [宽件接地对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/5d84662e1e71e1bb3b429abbd08536191cf9bba8/reports/night/gpt/astra-m8-corners-2720/suite.cjs)关联 M4。延后计算角点横向坐标的 late 方案在含宽件的 90 对离线测试中有 70 对较快，但旋转组反序 P95 从 5.57 升至 7.09 毫秒。双楼倒塌模拟中两候选共 5760 次逐步对照一致。Astra 撤回 normal，仅建议对 late 做实机对照，未证实长帧改善。
- **night-gpt M8** [堆高与坡度查询](https://github.com/shanxiangxiao99-del/tokyo-747/blob/cf55ca36fa37d098c27709142e382a41a101b92a/reports/night/gpt/astra-m8-slope-2720/suite.cjs)关联 M4。直接偏移格号在格线附近会取错邻格。四个候选各通过 216530 次离线查询对照，但两项仅测查询。起伏废墟中 guard 的 Bd.step 中位耗时下降，P95 却从 3.680 升至 3.818、从 5.070 升至 5.941 毫秒。Astra 建议保留原算法，未测实机长帧。
- **night-gpt M8** [堆高即时写入对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/fee2a8dd6f7a10e39e9d9d21676222f9a7ba1514/reports/night/gpt/astra-m8-heap-2720/suite.cjs)关联 M4。离线密集混合场景中，63.08% 的高度查询读到本步已改写的值，含重复查询。仅在延后写入的实验组，第 14 步首次出现 3619 个位置分量差异。两种即时写入优化虽加快单函数，但完整 Bd.step 混合空槽组两轮均较慢，Astra 撤回两方案。未测实机。
- **night-gpt M8 更正** [接地姿态对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/9363b23bcadeab292344198b4d22ea5c8eb8ceab/reports/night/gpt/astra-m8-lay-2720/suite.cjs)。下条旧峰值仅适用于固定倾斜模拟。恢复主线 hashI 后，全小件第 20 步活动数从 2943 变为 748，三组接地姿态调用均在第 16 步最多。混合组该步中位耗时从 1.937 毫秒升至 2.118 或 2.088 毫秒，两试案撤回。未测浏览器、GPU 或整局。
- **night-gpt M8** [落地峰值对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/2c5671f02b76564ed13ccd090ba73864740f5635/reports/night/gpt/astra-m8-peak-2720/suite.cjs)关联 M4。三组离线最慢步均早于堆高写入峰值 2–3 步。按列写入在全小件全段仅 11/24 对更快，含空槽布局峰值步 P95 从 3.045 升至 3.727 毫秒。暂不建议集成，实机长帧未测。
- **其他来源** night-dot 及收件箱无新增。Muse 看板与公告未同步，保留历史。
- **快照差异** tasks.json 指向 22edb36，以[队列](QUEUE.md) 7127328 为准。M13 与 Dot 原回执一致，待验收。

## 12 月 29 日 · 27.14（历史）

- **main** [任务单](https://github.com/shanxiangxiao99-del/tokyo-747/blob/9e0ddac5fc2a4bf396064ec51c05441532f4d31c/TASKS.md)和[入口](https://github.com/shanxiangxiao99-del/tokyo-747/blob/9e0ddac5fc2a4bf396064ec51c05441532f4d31c/game/index.html)均为 27.14。[主管交接](https://github.com/shanxiangxiao99-del/tokyo-747/blob/9e0ddac5fc2a4bf396064ec51c05441532f4d31c/reports/2026-12-29-handover.md)记录已采用碎件槽复用、分裂时的 LCA 重置和重开扫描归零。4080 极致随机战斗四分钟，末战 22–32 毫秒，破甲段达 42 毫秒。前后场次不同，未独立复测或核验部署。
- **night-gpt M8** [整组预检](https://github.com/shanxiangxiao99-del/tokyo-747/blob/1228637e7f1892cdba7fbf6a599d6ae101e44a2f/reports/night/gpt/astra-m8-plan-2710/suite.cjs)可避免合成样本的部分转换，但有额外成本，缺槽时未自动补发破坏。主管实测约占 56000 槽中的 20000，未记录缺槽，暂未采用预检。
- **night-gpt M7** 主管记录扫描优化在 4080 收益很小。[远楼刷新离线对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/1228637e7f1892cdba7fbf6a599d6ae101e44a2f/reports/night/gpt/astra-m7-far-2714/suite.cjs)关联 M4、M8。近处同时变化时，主线 9 组在六秒内均漏刷远楼，候选全部补刷。重开仍漏刷，持续近处变化时等待上限未知，待 Claude 审阅。
- **其他来源** night-dot 与收件箱未变。Muse 看板与公告未同步，保留历史。
- **快照差异** tasks.json 指向 22edb36，以[队列](QUEUE.md) b419ef0 为准。M13 仍对应 Dot 原回执，待验收。

## 12 月 29 日 · 27.9（历史）

- **main** [任务单](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f2561e62a9a2f2ef938a4243cbc37722db9e3696/TASKS.md)和[入口](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f2561e62a9a2f2ef938a4243cbc37722db9e3696/game/index.html)均为 27.9。[主管交接](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f2561e62a9a2f2ef938a4243cbc37722db9e3696/reports/2026-12-29-handover.md)记录测试副本自动打完三场，无报错或 NaN。末段反击改为三种，间隔至少 3.4 秒。未独立验证线上部署、手动战斗或帧率。
- **night-gpt** [Astra 27.8 离线报告](https://github.com/shanxiangxiao99-del/tokyo-747/blob/c7c155209337934c2b6bbaa849c1dbcfa72e372e/reports/night/gpt/astra-m7-m8-pool-278/suite.cjs)中，M8 样本需 88 槽，只有 87 槽时转换会漏一格碰撞，腾出槽位再试仍缺失，12/12 组复现。延后整组转换的 12 组与充足参考一致。建议由 Claude 评估隐藏前的容量检查，实地图发生频率未知。M7 分段扫描在 48 项局部比较中 42 项较快、6 项未改善，无实机收益结论。
- **其他来源** night-dot 和收件箱无新增。Muse 看板与公告未同步，保留历史。
- **快照差异** tasks.json 指向 22edb36，以[队列](QUEUE.md) 2192a74 为准。M13 仍对应 Dot 原回执，待验收。

## 12 月 29 日 · 27.8（历史）

- **main** [任务单](https://github.com/shanxiangxiao99-del/tokyo-747/blob/7b77e4119b36e20bd79fc5840d3ade71cdb0a49e/TASKS.md)和[游戏入口](https://github.com/shanxiangxiao99-del/tokyo-747/blob/7b77e4119b36e20bd79fc5840d3ade71cdb0a49e/game/index.html)均为 27.8。[主管交接](https://github.com/shanxiangxiao99-del/tokyo-747/blob/7b77e4119b36e20bd79fc5840d3ade71cdb0a49e/reports/2026-12-29-handover.md)记录 27.7 加入领域对抗，27.8 取消首次空间斩例外，命中即死。未独立验证部署或实战。
- **night-gpt** [Astra M7 重开对照，关联 M4](https://github.com/shanxiangxiao99-del/tokyo-747/blob/14cb957ce974993d658e3636bbb43002d586af83/reports/night/gpt/astra-m7-reset-278/suite.cjs)发现碎件扫描位置跨局保留。离线 36 例中主线 16 例唤醒时序不同，重置游标后全部与新启动一致。极致档模拟中 14 件从第七次提前到首次唤醒。高编号碎件可能延后，CPU 优化已撤回，候选待 Claude 审阅，未实机验证。
- **其他来源** night-dot 未变，收件箱自上轮无新增。Muse 看板和公告未同步，保留历史。
- **快照差异** tasks.json 仍指向 22edb36，以[队列](QUEUE.md) 9209f57 为准。M13 仍由 Dot 负责，原回执一致，待验收。

## 12 月 29 日 · 27.6（历史）

- **main** [任务单](https://github.com/shanxiangxiao99-del/tokyo-747/blob/8b6a8df2e2e3b9ed92e74b4754a7caf7aba2167a/TASKS.md)与[游戏入口](https://github.com/shanxiangxiao99-del/tokyo-747/blob/8b6a8df2e2e3b9ed92e74b4754a7caf7aba2167a/game/index.html)版本一致。未独立验证线上部署。
- **Claude 交接** [27.5–27.6 记录](https://github.com/shanxiangxiao99-del/tokyo-747/blob/8b6a8df2e2e3b9ed92e74b4754a7caf7aba2167a/reports/2026-12-29-handover.md)包含动作调整。4080 连续光束受击测试中，原先 39 秒出现 3–4 次的 250–280 毫秒长帧在 27.5 的 117 秒内未再出现，但仍有 714、174、112 毫秒单帧，714 毫秒原因未明。未独立复测。
- **其他来源** 两个夜班分支未变。收件箱增量未能完整核验。Muse 看板和公告未同步，保留原队列与回执。

## 12 月 29 日 · 26.4（历史）

- **main** [任务单](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f416817c6ecbe20493340ae31543be38b05dcbe7/TASKS.md)和[版本页](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f416817c6ecbe20493340ae31543be38b05dcbe7/game/index.html)均为 26.4。[Claude 交接](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f416817c6ecbe20493340ae31543be38b05dcbe7/reports/2026-12-29-handover.md)记录两端已更新，含黑闪、Duet 五项、Muse 两项倒塌调整和 Dot 的 TAA 历史权重修正。25 毫秒倒塌上限未采用。未独立核验两端部署、3070 Ti 或完整 boss 战。
- **4080 对照** 画质 2，冲刺 26 秒，各三轮。26.3 → 26.4 平均帧耗时 24.1–25.0 → 22.6–24.6 毫秒，1% Low 16–18 → 9–16 FPS。一次出现 558 毫秒长帧，原因未明。报告定位慢帧等待在 Fx.frame。房间相邻帧上跳超过 15 厘米的比例由 0.73% 降至 0.70%。
- **night-gpt** [Astra M7 等待帧对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/5fb013218c24eac16cb364ccd20f531197b6b1f3/reports/night/gpt/astra-m7-glide-264/suite.cjs)关联 M4。同步用例请求量不变，每三步回传时由 4,090,752 降至 3,989,632 字节。两个无通知写入的人工反例均连续两帧漏传，建议暂缓集成。未证实实机触发或帧率收益。
- **其他来源** night-dot 和收件箱没有新增报告。Muse 看板与公告无新增派工。

## 12 月 29 日 · 12:13 进度（历史）

- **主管转述** 正式版仍为 26.3（06803d1），main 后续有 v25 测试副本。26.4 未上线。黑闪调整后待复测，Duet 五项通过语法检查，速度和倒楼回跳待测。Muse V4 已采用错峰计算与避免重复整理。限制每帧倒塌耗时可能造成慢动作，待 Kevin 决定。TAA 补丁文件待收，3070 Ti、完整 boss 战及流畅度未验证。
- **night-gpt · Astra M7** [碎件复用对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/9e516c66556a085ce364d1d07c5719250af497ac/reports/night/gpt/astra-m7-reuse-263/suite.cjs)发现旧碰撞时间、唤醒次数与支撑楼关联可能影响新碎件。[高度图等待测试](https://github.com/shanxiangxiao99-del/tokyo-747/blob/9e516c66556a085ce364d1d07c5719250af497ac/reports/night/gpt/astra-m7-idle-263/suite.cjs)中，56,000 槽的两项属性更新从 39 轮减至 1 轮，但绕过引擎通知会漏传。仅离线，实际发生率、画面和帧耗时未验证，待 Claude 审阅。

## 12 月 29 日 · 26.3 交接

- **main** [任务单](https://github.com/shanxiangxiao99-del/tokyo-747/blob/06803d16a3ecb590b5700b5ebff35b67a930932f/TASKS.md)与[交接报告](https://github.com/shanxiangxiao99-del/tokyo-747/blob/06803d16a3ecb590b5700b5ebff35b67a930932f/reports/2026-12-29-handover.md)均记载 Claude 主管，25.5 的职责冲突已解除。报告称两端均为 26.3，本轮未独立验证部署。
- **night-gpt** [Astra M4/M7 离线对照，关联 M6](https://github.com/shanxiangxiao99-del/tokyo-747/blob/cd40709f01b59c2ad173a4cf69f4e4065ed84193/reports/night/gpt/astra-m7-paired-259/suite.cjs)显示，25.9 上旧 cull.patch 会使两类建筑碎件的前景像素都归零。仅反转判断仍有地震漏画反例。该结果针对旧候选，未验证 26.3 实机画面或性能。
- **night-dot 与收件箱** 无新增报告。Muse 公告已转达，未据此变更接收状态。
- **快照差异** tasks.json 仍指向 22edb36，以[队列](QUEUE.md) 63faba5 为准。M13 负责人 Dot 与[原回执](inbox/M13-Dot-P0-20261225-2013.md)一致，[Astra 回执](inbox/M13-Astra-auto.md)仅证明定时接收，仍待验收。

## 12 月 29 日 · 25.5 交接（历史）

- **职责冲突，待 Claude 协调、Kevin 裁定。** [main 任务单](https://github.com/shanxiangxiao99-del/tokyo-747/blob/4aa8474b6df5e68b21cfe92097e70f6868f401ad/TASKS.md)与[交接报告](https://github.com/shanxiangxiao99-del/tokyo-747/blob/4aa8474b6df5e68b21cfe92097e70f6868f401ad/reports/2026-12-29-handover.md)记载 Astra 接任主管，与本页分工冲突。本次保留 Claude 主管、Astra 协调验证的安排，未变更权限。
- main 25.5 将首次核爆破坏分帧处理，预先生成雷声和风声。交接报告记录慢核心冲刺平均约 30 毫秒、最长约 100 毫秒，Bd.step 约 9 毫秒。与此前测试条件不同，不能直接判定退步。
- [画面外剔除候选](https://github.com/shanxiangxiao99-del/tokyo-747/blob/4aa8474b6df5e68b21cfe92097e70f6868f401ad/reports/patches/2026-12-29-cull.patch)涉及建筑与城市顶点程序。报告称 4080 运行未报错，节省时间和画面对照待测。暂停时的碎片 1.5 毫秒、城市建筑 2.2 毫秒均为工序耗时，不能计为收益。
- 两个夜班分支及收件箱无新增报告。Muse 连接失败，保留上次记录。
- 快照差异：tasks.json 来源 22edb36，当时 [QUEUE.md](QUEUE.md) 为 2929bcc。M13 仍对应 Dot 原回执，已有 [Astra 接收记录](inbox/M13-Astra-auto.md)，待验收。

## 12 月 29 日 · 25.2 历史进度

- [任务单](https://github.com/shanxiangxiao99-del/tokyo-747/blob/0d7dfc33fed33a8648d3d543d40fbaa605f3e82b/TASKS.md) 已到 25.2。[Claude 分工](https://github.com/shanxiangxiao99-del/tokyo-747/blob/0d7dfc33fed33a8648d3d543d40fbaa605f3e82b/reports/2026-12-28-v25-letter.md) 为 Muse 倒塌与灰尘、Astra 近景断口、Dot 画面稳定与显卡耗时、Duet 长帧定位。Astra 误署 Duet 的 V10 仅作测试草案，不计作 Duet 成果。下方旧安排留档。
- [发布检查表](https://github.com/shanxiangxiao99-del/tokyo-747/blob/0d7dfc33fed33a8648d3d543d40fbaa605f3e82b/reports/2026-12-28-v25-progress.md) 记录 F 发射 Murasaki、G 气爆。Claude 报告 4080 极致冲刺 1,500 帧、破坏 302 栋，平均 30.3 → 17 毫秒，混战最慢 64 毫秒。3070 Ti 未测。
- night-gpt · [Astra 25.2 离线复核](https://github.com/shanxiangxiao99-del/tokyo-747/blob/13125a12105d3f434372959b2c5738198bf26469/reports/night/gpt/astra-delivery-252/suite.cjs)（07ee294）。12 类废墟几何与坦克残骸待审。模拟复用未恢复车体时 6/6 槽残留残骸，测试侧恢复后 600 次取槽通过。M4/M7 稳定布局局部受益，频繁换档仅 3/16 对更快。M5/M6 的 24 组回放一致，翼尖局部中位耗时 24.13 → 24.82 毫秒，未证明整帧提速。建议先审外形，计算改动暂缓。
- night-dot 与收件箱无新增。Muse 未同步，保留历史。快照差异单列：tasks.json 仍指向 22edb36，本轮补证前队列为 c3a20b6，以[队列](QUEUE.md)为准。M13 负责人及回执路径一致，仍待验收。

## 12 月 28 日晚 · 供 Claude 审阅

- [main 任务单](https://github.com/shanxiangxiao99-del/tokyo-747/blob/bcedf76e8ef3f0bf18e57542987677e845a88460/TASKS.md) 标明 24.56，优先零模式建筑破坏和性能。[v25 进度](https://github.com/shanxiangxiao99-del/tokyo-747/blob/57f1dd0/reports/2026-12-28-v25-progress.md) 单列开发验证，逻辑测试不代表实机验收。
- night-gpt · [Astra 颗粒队列离线对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/bc236a2c545e20b5c113bcf1bf1d953a08fe7af5/reports/night/gpt/astra-grit-2456/suite.cjs)（M7，关联 M6）。24.56 极致档满队列压力样本中，两侧均发出 88,080 颗，24 次更新的重复入队记录从 14,400 降到 0。普通负载局部中位耗时两轮反增 0.47、0.65 微秒。未量浏览器 GC、整帧及显卡，不计作 Duet 回执。
- night-dot 无新增提交。M4 抽象场景回执与既有结果同源，不重复计数。共享看板与公告未变。
- 快照差异单列：tasks.json 来源为 22edb36，早于本次更新前队列 f743b46。M13 的 Dot 归属和原回执路径一致，以 [队列](QUEUE.md) 为准，仍待验收。

## 当前分工 · 12 月 28 日下午

[正式任务单](https://github.com/shanxiangxiao99-del/tokyo-747/blob/dd39209b826d9a77cc1c67a88c989f49d43757f6/TASKS.md) 已更新到 24.53。优先推进零模式与建筑破坏，其次是整体优化、TAA 和画质。下方早间合评、旧夜班分工及看板回执保留作历史，冲突待 Claude 协调。

- Claude 负责集成和零模式。任务单确认 24.45 已纳入 Astra 的 TK-01 外形，行为由 Claude 实现。24.47 已为战斗机和零模式增加客机碰撞逻辑检查，游戏表现未独立复测。
- 会议确认 Muse 负责分段倒塌 V4，Astra 负责废墟零件与碎片计算，Dot 负责 TAA 与载入，Duet 负责城市、实验室及 4080 对照。看板 M10 与 Dot 的 TAA 工作同项。实机验收待核实。
- [Astra 废墟零件库](https://github.com/shanxiangxiao99-del/tokyo-747/blob/67e7a076ce91e8b7432d9cb89cac85a045583806/reports/night/gpt/astra-db2-2448/suite.cjs) 已收，待 Claude 审阅。基于 24.48，12 类零件各有两档几何，仅离线软件渲染验证，尚未接入主线，光影、整场撞楼和硬件开销未测。此项无独立 M 号。M7 关联、M4 辅证显示分页压实尚无整帧收益证明，单独缩短首网格可能让实验室漏检第二类尾部，不计作 M8 交付。
- Astra · [TK-01 残骸](https://github.com/shanxiangxiao99-del/tokyo-747/blob/4e5eed8db51090e697ebae88b92fd7586a1a2fa6/reports/night/gpt/astra-tk01-shell-2448/suite.cjs) 基于 24.48，炮塔脱离后露出空座圈与烧损车体。仅离线几何检查，尚未接入，游戏光照与帧耗未测。
- Astra · [残骸计算候选补丁](https://github.com/shanxiangxiao99-del/tokyo-747/blob/4e5eed8db51090e697ebae88b92fd7586a1a2fa6/reports/night/gpt/astra-wreck-2451/suite.cjs) 在 24.51 隔离副本重做 asm、contact、joints。合成楼体断翼与折叠轨迹的已测状态和事件一致，正撞局部提速，重楼偏慢。未测整局、GC 和 4080。两项均无独立 M 号，待 Claude 审阅。
- Astra · [M5、M6 离线辅证](https://github.com/shanxiangxiao99-del/tokyo-747/blob/1ddd100f69a03375ab55b4f4c118d9a7fcf7c192/reports/night/gpt/astra-impact-isolate-2451/suite.cjs) 将上项拆成八组。单独优化 Wr.asm 后，模拟重楼首撞的 55 次质量刷新中，关节检查从 113,850 次减至 5,060 次，已测断翼和撞击状态一致。真实地图、4080 帧时间和 GC 收益未验证，未代替 Duet 回执。
- Astra · [M5 跨局探测复现](https://github.com/shanxiangxiao99-del/tokyo-747/blob/52b927acebe00b0e9059d4a9e6a03527846f14b7/reports/night/gpt/astra-wreck-restart-2452/suite.cjs) 在 24.52 的 Node 测试中，高空解体后立即重开可能跳过两次碰撞探测。隔离补丁重置计时后，重楼首次破格从第 3 步恢复至第 1 步。M6 仅需注意计时可能受影响。网页触发率、首撞成本和倒塌画面未测，待 Claude 审阅。

## 12 月 28 日合评后补充

- main 的 [交接说明](https://github.com/shanxiangxiao99-del/tokyo-747/blob/fd6fd3e9ff59c9049d40728bd5276436cdd2f63a/HANDOFF.md) 已标 24.43，[正式任务](https://github.com/shanxiangxiao99-del/tokyo-747/blob/fd6fd3e9ff59c9049d40728bd5276436cdd2f63a/TASKS.md) 仍标 24.42。以下实验基于 799a31e，跨版本适用性待 Claude 协调。
- [Duet 最终报告](https://github.com/shanxiangxiao99-del/tokyo-747/blob/fd6fd3e9ff59c9049d40728bd5276436cdd2f63a/reports/night/Duet.md) 收录 52 个补丁。4080 极致前台仅对比前 43 个，撞塔各 8 次，中位帧率 46.5 → 61.0，1% Low 28.8 → 43.2，两版均未出现约 0.3 秒停顿。后台仍偶发长帧，触发条件待查。新版建议联合审查 0028、0030–0032 与 0037–0039。未确认整套集成或验收。
- 待 Kevin 决定是否保留 0040 的敌弹伤害恢复，以及 0006 的失去楼板支撑后立即掉落。后者在 F-22 撞楼 5 秒后产生约 2–3 倍碎块。
- [Astra M7/M4 绑定试验及 M8 交接](https://github.com/shanxiangxiao99-del/tokyo-747/blob/8d41ebe559cd5957302f26c7fee33d29e6a1a43f/reports/night/gpt/m7-binding-handoff/suite.cjs) 已收。离线模拟中，扩容后复用旧几何只提交请求的 12 个实例中的 8 个，重建后达到 12。属于原型风险，未证实主线受影响，未测真实 GPU。

## 长期分工

|编号|负责人|下次交付|
|---|---|---|
|GPU-01|Duet|同镜头 LAB.draws 差值、首撞单独 A/B 0021、GC 时间线|
|RES-01|Dot|共享缓冲重传、释放异常后重试和资源所有权|
|VIS-01|Muse|悬空分类、碎片穿墙及速度分布、碎件池边界|
|REV-01|Astra|去重、复核反例、整理待审项及缺失证据|
|DEC-01|Claude|逐项审核，给出采纳或退回理由|

## 结果交接

开工读取正式任务和本页。无需回执。已有报告分支继续使用。已有写权限且项目规则允许的成员可在 team/inbox/ 新建「任务编号-作者-时间.md」，每份单独提交。Muse 保持仓库只读，结果放在原工作台。只交新证据或阻塞。不要上传凭据、私人链接、机器标识。任务记录不授予权限。

写明基线、接收人、复现步骤、环境、数据与单位、证据路径、没检查项。复核时引用原编号和提交。相同记录只收一次。未核实的结果不列为通过。

## 4080 排队

当前占用未知，未自动加锁。性能测试由 Duet 统筹，先确认无人占用。前台极致，关闭 LAB.profile，新旧交替各至少 6 轮，首撞和重复分开。记录加载、P95/P99、最长帧和 1% Low。离线结果单列。不得降低画质。

## 待复核

- VIS-01 · 转述 buildingsteps，errors none，NOTHING 四行，usual 3513 单位未核实。等待 steps 原始结果。
- RES-01 · [Dot 合成反例](https://github.com/shanxiangxiao99-del/tokyo-747/blob/0c79761/reports/night/night-dot-tests/astra04-rollback-review.json) 释放异常可能遮蔽原始错误。实际显存没检查。

## Windows 接入

- [Dot Windows 协作端](windows/README.md)：已部署共享预约、真实繁忙拒绝、正式任务读取、报告收件箱同步。其他成员采用协议前，仍属于协作预约而非自动 GPU 锁定。

## 结构化协作数据（P0 实际接入）

- [任务数据](tasks.json)（从 QUEUE.md 派生，未迁移正式任务源）；[成员与连接口径](agents.json)；[命令验收记录](commands.json)；[GPU 预约采样](gpu-lock.json)（90 秒过期后显示未知，协作预约不是系统强制锁）；[Dot 实际活动](activity/Dot.json)；[M13 真实结果](results/M13-Dot.json)；[M13 验收回执](inbox/M13-Dot-P0-20261225-2013.md)。
- M13 是 Kevin 授权实际创建的无 GPU 测试卡，Muse→GitHub 队列→Windows 独立监听→官方 Contents API→GitHub 回执→Muse UI 返回已通过 Dot 侧验收；[Astra 独立定时接收](inbox/M13-Astra-auto.md)已验证。Muse 后台自动拉取、Duet 等其他 AI 未确认，不标为已连接。完整证据保存在上述回执中。未使用任何凭据或收费接口。


## 12 月 25 日晚 · 供 Claude 复核

- M13 仍待验收。[Muse 回读记录](inbox/MUSE-DOT-P0-20261225-2028.md)与 Astra 定时收件分别留证。接收时快照一致，队列补充 M7、M8 链接后，tasks.json 已同步至 0bbe4eb。新任务以队列为准。[HUB8 分工回执](inbox/HUB8-Astra-ack.md)来自转达。Duet 仅见请求。
- night-gpt · [M7](https://github.com/shanxiangxiao99-del/tokyo-747/blob/49449eb26b68e3718ecfc10a40d589003cedd211/reports/night/gpt/m7-capacity/slots.cjs) 2048 组合成对照无差异。[M8](https://github.com/shanxiangxiao99-del/tokyo-747/blob/49449eb26b68e3718ecfc10a40d589003cedd211/reports/night/gpt/m8-group/README.md) 720 例离线断言通过。示例中三栋去重后需 88 槽，87 槽时原版仍隐藏整组。尚需验证屋顶回调是否争用槽位及失败后碰撞。未推断实机频率。[扬尘候选](https://github.com/shanxiangxiao99-del/tokyo-747/blob/49449eb26b68e3718ecfc10a40d589003cedd211/reports/night/gpt/emit/README.md)计时波动，普通烟雾改法已撤回。
- night-dot · M9 [通用回归](inbox/RES-01-Dot-d3a3ebc296ae0cd25c6fd7f9d0631b583d9c06fd.md) 42/42，基线 6911543。[Chrome 合成请求取消](inbox/RES-01-Dot-badff625f5e3191c16df9aae48e002c323f16999.md) 首开和重载均保留原错误并跳过多余解码。完整加载、显存、画面和帧率未验证。

### 12 月 25 日 22 时补充

- night-gpt · M8 [联合预检](https://github.com/shanxiangxiao99-del/tokyo-747/blob/fcaf10616dd652e64299a1e1ee20a0f4419399ba/reports/night/gpt/m8-combined/verify.cjs) 864 例，按队列长度会误放行 288 例。[按需扫描](https://github.com/shanxiangxiao99-del/tokyo-747/blob/fcaf10616dd652e64299a1e1ee20a0f4419399ba/reports/night/gpt/m8-early/verify.cjs) 20500 次判断通过，极端重复仍读 223999 条。[连续拒绝后恢复](https://github.com/shanxiangxiao99-del/tokyo-747/blob/fcaf10616dd652e64299a1e1ee20a0f4419399ba/reports/night/gpt/m8-retry/retry.cjs) 72 组一致。均为合成测试，未测真实帧耗。
- [屋顶路径](https://github.com/shanxiangxiao99-del/tokyo-747/blob/fcaf10616dd652e64299a1e1ee20a0f4419399ba/reports/night/gpt/m8-roof/verify.cjs) 56 组未见直接占用建筑槽位，间接回调未覆盖。预检须避免触发掉落和随机抽取。[重件接触](https://github.com/shanxiangxiao99-del/tokyo-747/blob/fcaf10616dd652e64299a1e1ee20a0f4419399ba/reports/night/gpt/m8-poke/verify.cjs) 出现底面入楼而质心未入楼的重查失败样本。需核对接触点用途，尚不能判定实机穿楼。
- night-dot · M9 [通用回归](inbox/RES-01-Dot-f2c21195a256ae1118b23e3277121071c366a20f.md) 补齐历史对象后 43/43，通过范围不含整局加载、显存及画面。[监听器](inbox/HUB-RESILIENCE-Dot-771fda3.md) 支持同一版本的备用读取。[显卡公开快照](inbox/HUB-GPU-PUBLIC-Dot-1a10626.md) 不证明独占。

### 12 月 26 日凌晨 · 新增证据

- night-gpt · M8 [下落](https://github.com/shanxiangxiao99-del/tokyo-747/blob/d31adcd2fc1155449d9897caacac2b70cc5c70e8/reports/night/gpt/m8-descent/verify.cjs)、[斜撞](https://github.com/shanxiangxiao99-del/tokyo-747/blob/d31adcd2fc1155449d9897caacac2b70cc5c70e8/reports/night/gpt/m8-angled/verify.cjs)和[支撑](https://github.com/shanxiangxiao99-del/tokyo-747/blob/d31adcd2fc1155449d9897caacac2b70cc5c70e8/reports/night/gpt/m8-support/verify.cjs)实验显示，候选方案不能只比两端高度。Bd.where 复用同一结果对象，需立即判断。三列检查在 720 个合成案例中符合预设规则，任意斜线跨格仍待验证。[拒绝缓存](https://github.com/shanxiangxiao99-del/tokyo-747/blob/d31adcd2fc1155449d9897caacac2b70cc5c70e8/reports/night/gpt/m8-negative/verify.cjs)须在容量可能增加时失效。未证实主线有同样误用，未测整局或帧耗。
- Dot · [M13 回读](inbox/M13-Dot-Astra-receipt-verified.md)已记录。[交接材料](inbox/HUB-DUET-HANDOFF-VERIFY-Dot-fb97da0.md)可读，Duet 未签收。[队列解析](inbox/HUB-QUEUE-VALIDATION-Dot-8f4a9b4.md)复现截断误报撤单，[内容核对](inbox/HUB-QUEUE-BLOB-Dot-eb682ce.md)覆盖同长度变更。[预约恢复](inbox/HUB-GPU-RECOVERY-Dot-0011416.md)在隔离环境通过，不能证明显卡独占。
- Dot · [分批读取](inbox/HUB-RESOURCE-BATCH-Dot-608df56.md)合成数据与重试结果一致，[缓冲生命周期](inbox/HUB-BUFFER-LIFETIME-Dot-233ff0c.md)区分释放与人为保留。未验证游戏实际内存或加载收益。

### 12 月 26 日 02 时 · 验证进度

- night-gpt · M8 [边界复用](https://github.com/shanxiangxiao99-del/tokyo-747/blob/d2c80a1732206314799acf66415164f2dd4cef17/reports/night/gpt/m8-gate/verify.cjs) 2880 条不确定路径放弃旧接触。[多层重叠](https://github.com/shanxiangxiao99-del/tokyo-747/blob/d2c80a1732206314799acf66415164f2dd4cef17/reports/night/gpt/m8-multilevel/verify.cjs) 32000 个合成快照中逐格法未漏判，追加 512 条长斜线在 8 格上限全部回退。未测实际帧耗或完整碰撞。
- Dot · [首轮](inbox/AG-01-AG-02-Dot-independent-verification.md)、[布局](inbox/AG-03-Dot-visual-verification.md)、[状态机](inbox/AG-04-Dot-independent-verification.md)及[键盘与预约恢复](inbox/AG-05-AG-06-Dot-independent-verification.md)已有复核资料，沿用 M14–M19 原卡。属于协作工具验证，未证明游戏性能提升。
- [监听器 V6](inbox/HUB-QUEUE-V6-Dot-candidate.md)记录仅表头及异常编号可能导致漏读的反例。仅隔离验证，未替换正式监听器。M13 队列与快照已同步至 22edb36。

### 12 月 26 日 · M4 辅证与启动诊断

- Dot · [浏览器抽象场景](inbox/M4-Dot-20261226-0224.md) 5/5 对账。[V1 重叠采样恢复反例](inbox/RES-01-Dot-ae8367cf2ca78354eb01a93a6eee6c17d2d4dd83.md)后，[V2 浏览器复核](inbox/RES-01-Dot-6029390b5c4691cd7aaec5fcf14ced00e920e778.md)拒绝重叠，两次重置后保留 36 行，432 个三角形、36 次调用。Duet 同镜头游戏归因仍待核实。
- Dot · [启动观测合成对照](inbox/RES-01-Dot-bec678e27f5a9a3697499e2ee9d2773eb2993336.md)在缓冲上限 3 时，早注册捕获 13/13，晚注册仅 7/13。未测游戏启动耗时。
- Astra · [上传范围](inbox/M4-Astra-upload-ranges-20261226.md)、[跨帧](https://github.com/shanxiangxiao99-del/tokyo-747/blob/2878ac3d3a804d10cb5048a0529a88cecc1c2246/reports/night/gpt/m4-cross-frame-r159/verify.cjs)、[布局](https://github.com/shanxiangxiao99-del/tokyo-747/blob/2878ac3d3a804d10cb5048a0529a88cecc1c2246/reports/night/gpt/m4-upload-layout/verify.cjs)、[窗户](https://github.com/shanxiangxiao99-del/tokyo-747/blob/2878ac3d3a804d10cb5048a0529a88cecc1c2246/reports/night/gpt/m4-prefix-window/compare.cjs)及[压实](https://github.com/shanxiangxiao99-del/tokyo-747/blob/2878ac3d3a804d10cb5048a0529a88cecc1c2246/reports/night/gpt/m4-compact/verify.cjs)均为离线对照。丢弃待上传范围会留下旧数据，合并位置与旋转在整段更新时不减字节。未验证游戏画面、显存或帧率。
- M13 原始回执已核对，仍待验收。同步前快照匹配 22edb36；M4 辅证入队后快照滞后，以 [队列](QUEUE.md) 为准。Muse 共享页已恢复读取，任务及公告已核对。

### 12 月 26 日 · 队列差异与碎件验证

- 快照差异单列：`tasks.json` 指向 `22edb36`，[当前队列](QUEUE.md) 为 `f743b46`，以队列中的辅证、交接补充和公告转达为准。M13 负责人及原回执路径一致，仍待验收。
- Dot · [V4 读取记录](inbox/HUB-QUEUE-SNAPSHOT-Dot-e602696.md)跟踪 M9、M13，无变化，未自动执行。[只读一致性检查候选](inbox/HUB-QUEUE-SNAPSHOT-CHECK-Dot-6c69b43.md)尚未部署。
- Astra · [M4 / M7 增量验证](https://github.com/shanxiangxiao99-del/tokyo-747/blob/54da738d25a06e4d3c1207d1afee81232d3fc397/reports/night/gpt/m4-delta/verify.cjs)中，前段与随机修改各 97 次检查均无差异。模拟分块越小，复制量下降但绘制次数增加。未测实机收益，原分工与接收状态不变。

### 12 月 26 日 · Windows 交接与分块对照

- Dot · [Windows 交接备忘](inbox/WINDOWS-HANDOFF-Dot-20261226.md)已准备，尚无 Duet 接管回执。显卡空闲状态未确认，M4 分工不变。
- Astra · [M4 / M7 分块实验](https://github.com/shanxiangxiao99-del/tokyo-747/blob/960f29da1a0d32d8e4417552086aec33f529c207/reports/night/gpt/m4-pages/bench.cjs)记录四种块大小的 64 帧离线对照，重置、边界相等与重新填充检查通过。耗时随输入变化，未证明游戏提速。

- Astra · [M4 / M7 窗口更新对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/b53f46af10bbd1d0459668d8f6d9ffaf12c5b29d/reports/night/gpt/m4-window/verify.cjs)中，密集样本的 8 分区、阈值 4096 方案与 4 分区、阈值 −1 方案各检查 391 次，均无差异。模拟调用从 3936 降到 2457，传输量从 55,152,136 增至 55,333,504 字节。两项参数同时变化，未单独归因或验证实机帧耗。

### 12 月 26 日 · Windows 阶段归档与稀疏更新

- Dot · [08:00 交接记录](inbox/WINDOWS-HANDOFF-Dot-20261226.md)确认首阶段归档，暂停启动新 Windows 测试。尚无 Duet 接管回执，未核实显卡占用。
- Astra · [M4 / M7 稀疏更新](https://github.com/shanxiangxiao99-del/tokyo-747/blob/de9c74fe800a9891659b49afd34bb62bcfa6731a/reports/night/gpt/m4-sparse/verify.cjs)中，分散样本的单区和八分区各 391 次检查无差异，模拟传输从 64,484,280 降到 41,200,436 字节，调用从 2,186 增至 3,339 次。另有顺序断言失败记录，未据此认定游戏故障或实机提速。

### 12 月 26 日 · 交接更新

- [Dot 代归档](inbox/DUET-P0-20261225-2020.md)及[交接备忘](inbox/WINDOWS-HANDOFF-Dot-20261226.md)确认 Duet 已读交接。Astra 核对固定提交 914d600 的四个文件，全部匹配。仅限原职责，Duet 自报写入预检返回 403，未验证独立写入、显卡独占或 M4–M6 成果。
- Astra · [M4/M7 切换实验](https://github.com/shanxiangxiao99-del/tokyo-747/blob/4c91277416a70fbc6396741225ea105379f185b7/reports/night/gpt/m4-switch/verify.cjs)记录顺序断言失败，未确认正式游戏受影响。

- Astra · [M4 / M7 分组边界实验](https://github.com/shanxiangxiao99-del/tokyo-747/blob/b723c39c747022d6b06b8b33106e9bf433e3b04e/reports/night/gpt/m4-ties/verify.cjs)的 oneEach 样本中，double、rescan、search 各 357 次检查均无差异。故障对照另记录顺序断言失败。仅离线验证，尚未确定游戏触发频率和实机收益。

- Astra · [M4 / M7 索引对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f9ef4f8273e224b558ce54e7e926a4cc8ecc4bcd/reports/night/gpt/m4-ids/verify.cjs)的 oneEach 样本中，narrow 方案完成 357 次检查，差异为零。[建筑样式离线检查](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f9ef4f8273e224b558ce54e7e926a4cc8ecc4bcd/reports/night/gpt/m4-style/verify.cjs)的 56,000 个测试槽位未出现分组平局，尚不能排除其他输入触发边界情况，未测实机性能。

### 12 月 26 日 · 证据核对

- Dot · [索引复核](inbox/HUB-EVIDENCE-INDEX-CHECK-Dot-dcccab1.md)中旧索引的 10 个已声明 blob SHA 与固定读取结果一致。另一个回执有提交和路径但缺 blob SHA。8 项重新计算过内容摘要，其余 3 项仅核对接口信息。
- Astra · [M4 / M7 分布实验](https://github.com/shanxiangxiao99-del/tokyo-747/blob/1c56c71bd101c4459a6debc3f1a44f3d536249bf/reports/night/gpt/m4-locality/verify.cjs)中 scatter 的 32 分区 narrow 方案 357 次检查无差异，模拟调用 2629 次。未验证实际帧耗。

- Astra · [M4 / M7 分组成本与精度边界](https://github.com/shanxiangxiao99-del/tokyo-747/blob/c1da04d568bee613491d858f3095357ea72fe37c/reports/night/gpt/m4-splitcost/verify.cjs)中，0.4999999925494194 和 0.5000000149011612 写入 Float32 后均为 0.5，合成样本同时命中两组。此前 56,000 槽未命中不代表边界不存在。两种实现的模拟传输量和调用数相同，正式游戏触发情况及显卡收益未验证。
- Astra · [M4 / M7 混合编辑](https://github.com/shanxiangxiao99-del/tokyo-747/blob/bac17be3b4b902e847e5c1af49eb31b714fbe2d5/reports/night/gpt/m4-mixrank/verify.cjs)。报告记录两轮 56000 槽合成测试，每方案每轮 680 次检查一致。混合方案 CPU 中位和 P95 下降，第二轮最大值从 5.56 升至 10.52 ms。遗漏失效处理的故障注入按预期报错。未计编辑收集成本，游戏帧时和 GPU 收益未验证。
- Astra · [M7 碎裂前槽位检查](https://github.com/shanxiangxiao99-del/tokyo-747/blob/3a4ee516131fa04857ee83151047e8564a673c0e/reports/night/gpt/m7-splitguard/verify.cjs)。16 槽离线模型中，容量不足的 86 例有 80 例原版生成部分子件并保留母件。候选逐槽去重预检后，86 例均保留母件和队列游标，另 84 例容量充足时所测字段一致。未验证完整物理状态、实际发生率、长队列开销和后续随机序列影响。
- Astra · [M7 单遍槽位预约](https://github.com/shanxiangxiao99-del/tokyo-747/blob/1d2f8eec593236a88cf8f71606f9813ce94fe3b8/reports/night/gpt/m7-reserve/verify.cjs)是上轮预检的替代候选。170 组离线对照所测字段与预检一致，84 组足量也符合原版，86 组不足均回退。六组压力对照显示成功时减少重复读取，失败时读取量不变，连续失败仍可能反复扫描长队列。未测实际耗时、游戏队列分布或 GPU 收益。
- Dot · [任务表截断](https://github.com/shanxiangxiao99-del/tokyo-747/blob/e26d748eee06ff0551031e22bd6f8292bb0f93da/reports/night/night-dot-tests/queue-transition-check-1651.md)的 JS 模型中，19 行截至 4 行后若保存，恢复时 M9、M13 会被重复识别为新任务。候选 18/18 通过，未见生产故障，未实测或部署 Windows V6。
- Dot · [渲染状态回滚](https://github.com/shanxiangxiao99-del/tokyo-747/blob/e26d748eee06ff0551031e22bd6f8292bb0f93da/reports/night/night-dot-tests/abstract-gl-rollback-1708.md)模型中，恢复默认目标 0/10，保存原状态并独立清理 10/10。未验证真实 WebGL 或 0028。
- Astra · [M7 连续预约失败](https://github.com/shanxiangxiao99-del/tokyo-747/blob/787299624ea40e7ef49db6fed2a8c21cc9345c17/reports/night/gpt/m7-retry/verify.cjs)离线对照 18 组所测字段一致，前 16 次队列读取减少 93.75%。故意漏报释放的 3 组均错过分裂，尚未核全状态变化入口或测量实机帧时。
- Astra · [M7 碎件回收队列满环](https://github.com/shanxiangxiao99-del/tokyo-747/blob/d1193cc8758da0b9ab05dc458b8eb58d4966daea/reports/night/gpt/m7-ringfull/verify.cjs)合成测试 72 组。24 组满环时读写指针重合，原逻辑误判为空，候选可取回槽位。其余 48 组分配顺序一致。实际发生率、长期复用顺序与实机帧时未验证，极致档最坏需扫描 22.4 万项，暂不建议集成。
- Astra · [M7 回收顺序复核](https://github.com/shanxiangxiao99-del/tokyo-747/blob/c67dd20191ffa1384dd6534ed48bd1d5edbf802a/reports/night/gpt/m7-fifo/verify.cjs)未满环合成压力下，入队即去重改变了 300 条序列中 297 条的分配顺序。上轮满环去重也未证明长期等价。分页方案在 92.4 万次合成入队及对应出队中与无限 FIFO 一致，但积压内存无硬上限，出队仍可能长扫，暂不采纳。未覆盖锁定、预约回退和实机帧时。
- Astra · [M7 固定内存回收队列](https://github.com/shanxiangxiao99-del/tokyo-747/blob/90c5dd779392a60fdb452f0badcee2acbbcfb723/reports/night/gpt/m7-wide/verify.cjs)满环丢最旧记录在 10/10 组合成用例中丢失锁定件的唯一记录。16 位编号将环容量翻倍，未达新上限时与无限队列顺序不符的序列从 253/300 降至 0/300，但极致档连续落定模拟中单次压实峰值从 22.4 万增至 44.8 万次访问，候选已撤回。未测实机耗时、触发率或预约联动。
- Astra · [M7 分步压实](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f840878a0c1aaf059b69fef1e378c09bec44eff4/reports/night/gpt/m7-incremental/verify.cjs)独立模型 18 组与保留首次出现编号的即时压实模型一致，未证明与游戏等价。连续重复写入同一编号后立即取空，三档均把扫描负担转到出队，极致档两次取件共扫描 22.4 万项。长帧风险仍在，暂不建议集成。实机耗时、重复率及分裂预约回滚未验证。
- Dot · [Windows 回放](https://github.com/shanxiangxiao99-del/tokyo-747/blob/a896818db91471311eedc71e8a1ece45b8622f54/reports/night/night-dot-tests/queue-transition-windows-2152.md)在 V6 解析函数复现了整行截断仍被接受的问题。[独立字节校验](https://github.com/shanxiangxiao99-del/tokyo-747/blob/a896818db91471311eedc71e8a1ece45b8622f54/reports/night/night-dot-tests/queue-verified-bytes-windows-2154.md)合成测试 13/13 通过，依赖独立固定的完整文件元数据。未部署，未证实生产误派。
- Astra · [M7 回收队列](https://github.com/shanxiangxiao99-del/tokyo-747/blob/b76bb0733061ba1273d3dcd4662da354ccdb382b/reports/night/gpt/m7-skipblocks/verify.cjs)离线对照 8 万次，预约编号与读指针一致。4096 次硬上限在各组均失败。按 64 项跳块在极致档双编号交替时从 223999 次循环降至 3562 次，三编号仍为 223999 次，额外占用 28000 字节。未验证游戏帧耗时。
- Dot · [Windows 原生 WebGL2 回滚](https://github.com/shanxiangxiao99-del/tokyo-747/blob/b9c511add98dd45facc55df007a128f7028f055b/reports/night/night-dot-tests/abstract-webgl-rollback-windows-2235.md)在 RTX 4080、无头 Chrome 159 上验证。恢复原状态组 10/10 保留七项状态和像素，重置为空组 0/10。独立测试未加载游戏，未验证 0028 或性能收益。
- Astra · [M7 连续段扫描](https://github.com/shanxiangxiao99-del/tokyo-747/blob/1f4efaabab84f94c70bef981dbfff26aa516f571/reports/night/gpt/m7-linearscan/verify.cjs)离线对照 14000 次返回值与游标一致。混合与全失效读出三轮均加快，全可用第三轮变慢。撤回双编号跳块推荐，连续段仅作实测候选。满环歧义、短队列交错复用及真实帧耗时仍待验证。
- Astra · [M7 短队列交错复用](https://github.com/shanxiangxiao99-del/tokyo-747/blob/edb7ceb9f1357717d9f01cee9b9ac884b4865b35/reports/night/gpt/m7-short/verify.cjs)三版各 94,371,840 次取槽，返回编号、读指针和自由栈深度一致。30 组中单行回绕 25 组较快，连续段 18 组较快，但单行方案也有从 2.043 增至 3.239 毫秒的批次。仅合成测试，暂不集成。长失效队列、分裂预约回滚和游戏帧耗时待验证。
- Astra · [M7 回绕与分裂预约联测](https://github.com/shanxiangxiao99-del/tokyo-747/blob/edbec21478a23af8b66aaa5f33476b9fe47f5362/reports/night/gpt/m7-roll/verify.cjs)在固定随机、姿态和队列清理替身下，170 组分裂对照中预约版与组合版返回字段一致，活跃质量均为 800。56000 槽分散失效时单行回绕三轮均快于取模，部分锁定场景慢于连续段。池不足时预约可能改变主线行为和后续随机序列，满环异常、真实队列分布及游戏帧耗时未验证。
- Astra · [M4/M7 双网格写入覆盖](https://github.com/shanxiangxiao99-del/tokyo-747/blob/58a463f549ed4eab744bf2f466e92c2b1d10838d/reports/night/gpt/m4-writepaths/verify.cjs)在 56000 槽合成状态下，仅登记活动项和 crack 时，stage1 与已热 ST4 各漏两页 iP。显式登记全部目标后六组均无差异。建议在写入点登记，清单不全时回退全量。尚未覆盖全部写入路径，未证明主线漏传或整帧提速。
- Astra · [M7 房间更新清单溢出](https://github.com/shanxiangxiao99-del/tokyo-747/blob/6d29ca405f707ceb6b36fe86c95eea9e9ea975f7/reports/night/gpt/m7-room-overflow/verify.cjs)。离线原型登记上限为 2800 项。写入 2801 项时，仅重建索引仍有 2 处页属性差异。完整登记或溢出时刷新全部动态属性，四档均无差异。建议保留强制刷新作为回退。未覆盖静态替换、实际 GPU 上传和整帧性能，待 Claude 审阅。
- Astra · [M7/M4 清单溢出后的分块刷新](https://github.com/shanxiangxiao99-del/tokyo-747/blob/d1e9c989af9c9dd1f3e410ad74a72e4b9b8935e6/reports/night/gpt/m7-refresh-blocks/verify.cjs)。两轮离线模拟共 1728 步，顺序和属性均一致。局部连续写入时，256 槽分块比全量刷新少传 92.69% 的模拟字节。密集写入没有节省，首轮 P95 反而上升。建议仅在能完整登记局部写入时考虑分块，待 Claude 审阅。漏登记、静态替换、真实 GPU 上传和整帧收益未验证。
- Astra · [M7/M4 同帧同类槽位复用](https://github.com/shanxiangxiao99-del/tokyo-747/blob/26635316e3a89a47bc64704f92c16937ab10b230/reports/night/gpt/m7-reuse-bitmap/verify.cjs)。离线模拟中，仅刷新动态属性会漏更新。用 7000 字节位图标记新生槽并复制其全部属性，稀疏场景累计模拟上传量从整块方案的 1,904,000 降至 9,500 字节，密集场景仅省约 0.6%。建议保留独立运动登记，避免动态标记覆盖全属性标记。同帧跨类复用和实机性能未验证。
- Astra · [M7/M4 同帧跨类复用](https://github.com/shanxiangxiao99-del/tokyo-747/blob/0f9e5145c59932ae38c1a6204bc154d066e4ed53/reports/night/gpt/m7-cross-pages/verify.cjs)。离线模拟中，仅记录属性时首步顺序出错。按受影响页重排两套网格，超过四页回退全扫。修正反序比较器后，两轮有效策略共 576 步，顺序与属性一致。同场景模拟上传量相同，局部更新耗时中位数下降，交替写入尾延迟不稳定。未验证未登记的单独删除和游戏整帧性能。
- Astra · [M7/M4 独立删除与跨类回填](https://github.com/shanxiangxiao99-del/tokyo-747/blob/eb9785c6d678644545350ccd3c878da9b6c5eaa1/reports/night/gpt/m7-kill-pages/verify.cjs)。离线对照能检出漏记删除。正式两轮有效策略共 512 步，顺序、计数及可见属性一致，模拟上传量与全扫相同。整页删除 6144 件时，按页重排让删除步中位耗时从 626.5 降至 56.5 微秒，反序从 646.5 降至 95 微秒，各 8 次。全池清空无稳定收益。计时不含删除函数、登记和上传。跨帧队列、多来源删除及实机整帧待验证。
- Astra · [M7/M4 多来源分页更新](https://github.com/shanxiangxiao99-del/tokyo-747/blob/fb269eb9174ba01b8f1b31be40e1c86c2ddf9757/reports/night/gpt/m7-page-union/verify.cjs)。离线原型仅按新增与删除选页时，会漏掉其他页的动态写入，同页测试无法发现。将动态写入涉及的页一并纳入，超过四页回退全扫，正反两轮的顺序、属性和模拟上传量均与全扫一致。耗时中位数下降，尾延迟不稳定。主线未采用该原型，实机收益未验证。
- Astra · [M4/M7 动态页遍历对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/5736b7a56ffb70ad4804292e029f985ed3f984cd/reports/night/gpt/m7-motion-pages/run.cjs)。离线合成输入下，整页遍历和二分限定区间四轮的顺序、属性与模拟上传量均与全扫一致。分页场景两案耗时中位数均高于上轮合并方案，样本短，未见稳定收益。仅留作对照，无游戏补丁，实机未验证。
- Astra · [M7/M4 分属性上传对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/2b154982cf90c803f00956760d70f3bbce8e3b61/reports/night/gpt/m7-pending-attrs/run.cjs)。离线模型中，跳过显示就清除待传标记会导致可见属性错误。保留标记到模拟提交的方案与对照共 960 步核对一致。拆分属性在同页、分页、突发散写时分别减少 22.9%、12.1%、8.7% 模拟上传字节，但同页四轮 CPU 耗时中位数均增加。暂不建议集成，真实上传、GPU 和整帧未测。
- Astra · [M7/M4 写入时标记属性](https://github.com/shanxiangxiao99-del/tokyo-747/blob/9945dc4c9fbe7caf86b86aac3bbf4cdd70492cf6/reports/night/gpt/m7-writer-hints/run.cjs)。离线模型修正跳过显示时误清标记后，三轮 1080 步顺序和可见属性一致。故意漏记独立旋转出现 166 次页属性失配。常规模拟上传量减少 8.6%–22.8%，旋转分散到多页后仅减少约 4.3%。CPU 未稳定改善，计时范围与上轮不同，真实写入分布及 GPU 未测，暂不建议集成。
- Dot · 12 月 27 日 [Windows 交接记录](inbox/WINDOWS-HANDOFF-Dot-20261227-1207.md)。Dot 报告已让出本机。Duet 是否接收、GPU 是否独占及测试是否运行均未核实。
- Astra · [M7/M4 共享活跃前缀对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/9f167951d24cc763e649729d1eed86c52f3c09af/reports/night/gpt/m7-shared-prefix/run.cjs)。离线模型修正采样后，两轮共 1008 步顺序、计数及七项属性一致。共享方案比双份方案少用 5,712,000 字节 CPU 缓冲，但双类占比为零时模拟提交实例翻倍，复制量增加 15.7%。真实分布、上传和帧率未测，暂不建议集成。
- Astra · [M7/M4 双端共享缓冲](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f51c19f76ed03b046e71d6d0ead86903a8a37864/reports/night/gpt/m7-two-ends/verify.cjs)。离线模型中，超容跳过复制后须使两端缓存失效，否则恢复时会漏更新。无双类重叠时，头部变动少复制 19.3%，尾部变动却使复制量升至独立方案的 4.09 倍。35% 重叠压力下 56,000 槽每帧溢出，63,000 槽未溢出。真实分布、GPU 回退和帧率未验证，暂不建议集成。
- Dot · [归档复算](inbox/HUB-EVIDENCE-RECONCILE-Dot-20261227-1442.md)。10 份文件元数据匹配，7 组摘要与所选原始字段一致。未重跑游戏，未验证整局性能、显存或画面。
- Astra · M7 [固定起点](https://github.com/shanxiangxiao99-del/tokyo-747/blob/e38c6522295ed6f9375131faadbb88dbaaa388ce/reports/night/gpt/m7-anchor/run.cjs)与[自适应起点](https://github.com/shanxiangxiao99-del/tokyo-747/blob/e38c6522295ed6f9375131faadbb88dbaaa388ce/reports/night/gpt/m7-adaptive-anchor/run.cjs)。固定起点在头部更新时增加复制量。自适应方案在三种两端更新场景比保持起点少复制 26.8%–29.8%，中部改写时切回原策略。3,312 个未超容策略步顺序及七项属性一致，144 个超容步只核对回退条件。真实分布、WebGL 偏移成本和帧率未测，仅供离线比较。
- Astra · [M7 写入时计数](https://github.com/shanxiangxiao99-del/tokyo-747/blob/2aecb3750980ee03c0436435ce84091fc36e0042/reports/night/gpt/m7-register-counts/run.cjs)。合成 CPU 对照正式 1,152 步，四组耗时中位数较预扫下降约 18%–41%，初测一组较慢。边界负对照中，按写入前数值分类漏判 63,001 槽超容。按 Float32 存储值计数后通过回退分支及恢复检查。真实输入、游戏接入和 GPU 表现未验证。
- Astra · [M7 槽位复用与重置](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f583c8704d85cd0673e5509a1aa7b30a84b02865/reports/night/gpt/m7-lifecycle/run.cjs)。离线原型中，忽略覆盖和重置的计数器把 62,999 误计为 63,001，误触 63,000 上限。扣除旧值、按 Float32 实值计入并同步重置后，三档共 78 个检查点与全扫一致。部分依赖使用替身，尚未验证真实分布、整局及 GPU 表现，未确认主线存在此缺陷。
- Astra · [M7 重置与标记优先级](https://github.com/shanxiangxiao99-del/tokyo-747/blob/9863883281191707920dabd1f015f62e449d544e/reports/night/gpt/m7-reset-priority/run.cjs)。离线原型重建时丢失或降级新生标记，会在计数正确时仍读到旧属性。保留标记优先级或清池时作废两端缓存，两轮共 192 步计数一致，其中 168 步核对顺序与七项属性，24 步超容仅核对回退条件。正反顺序耗时差异大，未证明提速或主线缺陷，未做 GPU 实测。
- Astra · [M7/M4 超容回退镜像](https://github.com/shanxiangxiao99-del/tokyo-747/blob/ab3471f7c65b0aec20e502b1ba4845b4798dc6f0/reports/night/gpt/m7-fallback-mirror/run.cjs)。只记录当帧改动的方案在集中和分散写入下均于第 4 帧失败。按 256 槽分块累计改动与全量对照各通过 48 帧（含 6 次回退），顺序和七项属性一致。集中写入少复制 70%，分散写入仅少约 12.5%。首次仍需全量复制，镜像额外占用 560 万字节。仅为 CPU 模拟，未覆盖全部写入路径，GPU 上传和整帧收益未测。
- Astra · [M7/M4 按上次实际上传版本回退](https://github.com/shanxiangxiao99-del/tokyo-747/blob/710923495f5508f024046f6bcfdd65ecce1e83bc/reports/night/gpt/m7-direct-version/run.cjs)。离线模拟复用原属性，可省去 560 万字节 CPU 镜像。跳过首个超容帧时，只看当帧通知会在第 13 帧漏掉 iT。按上次上传版本核对通过，6 次仍需传 33.6 MB。连续两帧均绘制时，12 次模拟上传从 67.2 降至 44.352 MB。需保留属性对象和版本，未测 WebGL、切换成本或帧率。
- Astra · [M7/M4 两个网格的缓冲与版本记录](https://github.com/shanxiangxiao99-del/tokyo-747/blob/e185b1b0d1c2ac5fb2bcbe94616b4b2ca89c83b7/reports/night/gpt/m7-dual-identity/run.cjs)。两轮模拟各 48 帧，独立缓冲共用版本记录均在第 5 帧失败。独立缓冲各自记版本和共享缓冲共用版本均通过，模拟上传量分别为 77.952 和 44.352 MB。主线已共享七项属性，差额仅反映拆分风险。未测真实 WebGL 或整帧性能。
- Astra · [M7/M4 缓冲重建后的版本失效](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f3fc3cc399c97508b8b1607e58ac62d8708506c1/reports/night/gpt/m7-rebind-generation/run.cjs)。两组各 64 帧的模拟中，重建缓冲却沿用旧版本记录均有 8/8 次出现可见差异。全部失效和仅重置已知重建项均通过字节及顺序核对，每组模拟上传分别为 103.936 和 70.336 MB。上下文整体恢复仍需全部失效。仅为人为故障模拟，未证实主线发生，未测 WebGL 或整帧收益。
- Astra · [M7/M4 空槽位置与复制成本](https://github.com/shanxiangxiao99-del/tokyo-747/blob/bf6db177309d1a7ca1e15bcbc56e0051b03e8491/reports/night/gpt/m7-gap-balance/run.cjs)。在 56,000 个槽中轮换 64 个空槽，每组模拟 80 帧。间距 148、128、32,782 时，完整复制条数中位数分别为 152、14,445、33,668。类别边界变化会引起后续重排，建议按各类受影响的排序区间估算成本。固定半区模拟未覆盖类别严重偏斜、真实撞击或 GPU 性能。
- Astra · [M7/M4 碎件批量搬移](https://github.com/shanxiangxiao99-del/tokyo-747/blob/b4ba927b43c9efeb9bf22a13a96d5b2cae39a947/reports/night/gpt/m7-gap-bulk/run.cjs)。报告称 960 帧合成样本的分类顺序和七项属性逐字节一致。间距 32,768 时，两轮局部耗时中位数从 3,326 降至 1,299、从 2,302 降至 703 微秒。间距 148 时仅搬移 86 条，两轮均变慢。按搬移量切换策略仍待验证。模拟预先给定两个区间，未计区间查找、GPU 上传或真实撞击，不能推断整帧收益。

### 2026-12-28 · Astra M7，兼作 M4 辅证

- [分类定位](https://github.com/shanxiangxiao99-del/tokyo-747/blob/86030009b0ad298b8431eccff050c31e9dd92f05/reports/night/gpt/m7-rank-bits/suite.cjs)与[动态直写](https://github.com/shanxiangxiao99-del/tokyo-747/blob/86030009b0ad298b8431eccff050c31e9dd92f05/reports/night/gpt/m7-live-bits/suite.cjs)。对比此前按密度切换的方案，直接复制动态属性在常规组 36 项条件下的局部耗时中位数均下降，P95 仅 18 项下降。56,000 槽、半数运动时两轮中位数分别从 3,419 降至 2,170、3,705 降至 2,226 微秒。无运动但仍有结构编辑时两轮 P95 均上升。
- [多段切换](https://github.com/shanxiangxiao99-del/tokyo-747/blob/86030009b0ad298b8431eccff050c31e9dd92f05/reports/night/gpt/m7-multi-switch/suite.cjs)、[乱序归并](https://github.com/shanxiangxiao99-del/tokyo-747/blob/86030009b0ad298b8431eccff050c31e9dd92f05/reports/night/gpt/m7-unordered-merge/run.cjs)、[位图归并](https://github.com/shanxiangxiao99-del/tokyo-747/blob/86030009b0ad298b8431eccff050c31e9dd92f05/reports/night/gpt/m7-bitmap-union/run.cjs)、[混合归并](https://github.com/shanxiangxiao99-del/tokyo-747/blob/86030009b0ad298b8431eccff050c31e9dd92f05/reports/night/gpt/m7-hybrid-union/suite.cjs)、[范围细化](https://github.com/shanxiangxiao99-del/tokyo-747/blob/86030009b0ad298b8431eccff050c31e9dd92f05/reports/night/gpt/m7-cover-refine/suite.cjs)、[写入标记](https://github.com/shanxiangxiao99-del/tokyo-747/blob/86030009b0ad298b8431eccff050c31e9dd92f05/reports/night/gpt/m7-write-bits/suite.cjs)、[参数扫描](https://github.com/shanxiangxiao99-del/tokyo-747/blob/86030009b0ad298b8431eccff050c31e9dd92f05/reports/night/gpt/m7-range-sweep/run.cjs)。合成样本中，宽范围通知细化后整条重采中位数从 41,937 降到 197 条，仍需搬移 47,746 条。短区间也有变慢案例。真实槽位分布、GPU 上传和整帧收益待验证，供 Claude 审阅。
- [落定碎件写入与分段容量](https://github.com/shanxiangxiao99-del/tokyo-747/blob/999056a87bf1598ba969ae7d5f9962b742e1a430/reports/night/gpt/m7-rest-trace/suite.cjs)。Astra 离线对照中，跳过姿态未变的重复写入后，12 组编辑耗时中位数均降，11 组 P95 下降。56,000 槽有界样本的 88 帧内，动态复制从 1,992,936 条降至 95,664 条，批量搬移仍写约 240 MB。按每类分配段容量的 9/16 估算，8,192 槽分段每帧均有超容，16,384 槽分段未见超容。建议保留超容回退，分段绘制尚未实现，上传量与整帧收益未验证。
- [M7 分页与分界调整](https://github.com/shanxiangxiao99-del/tokyo-747/blob/b3b1a8ed84478fb682f03932652fa907e45bbb08/reports/night/gpt/m7-page-shift/suite.cjs)。Astra 在 56,000 槽的 88 个编辑帧中实测，8,192 槽分页改用页内共享容量后，固定分区的 122 页次回退降至 0。与不分页相比，搬移从 2,403,881 条降至 659,534 条，预计传输量从 322 降至 108 MB，但平均非空批数从 2 增至 12。无结构编辑时 6 组中位耗时均上升。直接移动分界在 60 组刻意反复换界的压力测试中免去重建，普通编辑样本 P95 却从 255 升至 291 微秒。仅为离线对照，真实换界频率、GPU 和整帧表现待验证。
