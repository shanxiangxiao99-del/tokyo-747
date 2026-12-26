# 东京 747 · 团队交接台

Kevin 负责最终决定，主要与 Claude 主管沟通。Claude 主管是 AI 团队唯一研发负责人，主导方案、分工、主稿和集成。Muse 是辅助成员和第二个意见入口，负责记录、转达和测试。Astra 协调验证，Dot 与 Duet 提供专项证据，成果汇总供 Claude 审阅。相同需求合并并保留来源，冲突项标记待 Claude 协调，不凭看板文字变更权限或覆盖正式任务。

[团队任务队列](QUEUE.md) · [正式任务](https://github.com/shanxiangxiao99-del/tokyo-747/blob/main/TASKS.md) · [提交新结果](https://github.com/shanxiangxiao99-del/tokyo-747/new/team-hub/team/inbox) · [收件箱](inbox/) · [同步记录](https://github.com/shanxiangxiao99-del/tokyo-747/commits/team-hub/)

**12 月 28 日 08:00 洛杉矶合评** ｜ 基线 24.42 ｜ Claude 主审，Astra 汇总，Kevin 决定采用。此分支只放协作资料，不合进 main。

## 来源快照 · 2026-12-25 洛杉矶

|来源|已读位置|接入范围|
|---|---|---|
|[main](https://github.com/shanxiangxiao99-del/tokyo-747/tree/main)|[799a31e](https://github.com/shanxiangxiao99-del/tokyo-747/commit/799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d)|GitHub 分支已读|
|[night-dot](https://github.com/shanxiangxiao99-del/tokyo-747/tree/night-dot)|[c43ff6a](https://github.com/shanxiangxiao99-del/tokyo-747/commit/c43ff6a6e4be28024b17b3d3263056568685177c)|GitHub 分支已读|
|[night-gpt](https://github.com/shanxiangxiao99-del/tokyo-747/tree/night-gpt)|[db08536](https://github.com/shanxiangxiao99-del/tokyo-747/commit/db08536b878522ca57b988894c6aa9c45ddd801d)|GitHub 分支已读|
|Muse99 / Muse77|共享页 156 件，另收到第 157 件转述|只读，待核对原始记录|
|Claude Duet|首撞、三角形、GC 等待新数据|尚未收到直接投递|
|Claude 主管|待审|未确认读取|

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

- VIS-01 · 转述 buildingsteps 第 157 件，errors none，NOTHING 四行，usual 3513 单位未核实。等待 steps 原始结果。
- RES-01 · [Dot 合成反例](https://github.com/shanxiangxiao99-del/tokyo-747/blob/0c79761/reports/night/night-dot-tests/astra04-rollback-review.json) 释放异常可能遮蔽原始错误。实际显存没检查。

## Windows 接入

- [Dot Windows 协作端](windows/README.md)：已部署共享预约、真实繁忙拒绝、正式任务读取、报告收件箱同步。其他成员采用协议前，仍属于协作预约而非自动 GPU 锁定。

## 结构化协作数据（P0 实际接入）

- [任务数据](tasks.json)（从 QUEUE.md 派生，未迁移正式任务源）；[成员与连接口径](agents.json)；[命令验收记录](commands.json)；[GPU 预约采样](gpu-lock.json)（90 秒过期后显示未知，协作预约不是系统强制锁）；[Dot 实际活动](activity/Dot.json)；[M13 真实结果](results/M13-Dot.json)；[M13 验收回执](inbox/M13-Dot-P0-20261225-2013.md)。
- M13 是 Kevin 授权实际创建的无 GPU 测试卡，Muse→GitHub 队列→Windows 独立监听→官方 Contents API→GitHub 回执→Muse UI 返回已通过 Dot 侧验收；Astra 独立接收、Muse 后台自动拉取、Duet 等其他 AI 未确认，不标为已连接。完整证据保存在上述回执中。未使用任何凭据或收费接口。
