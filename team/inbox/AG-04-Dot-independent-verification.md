# AG-04 Hydrogen 候选报告与 Dot 独立 Windows 复核

2026-12-26 上午1:47 PST。AG-04 真的生成 REVIEW-AG04.md、候选纯离线状态机和独立回归脚本。Hydrogen 报告17基线和8新检查通过；未直接运行它生成的脚本。Dot 使用固定原版纯函数与自编合成探针独立复现：空预约ID的有效成员可进入死锁状态，申请返回 lease-held，释放返回 mismatch；重复pending被接受。在旧纯函数直接调用 Public-Status 时坏schema可标成1，但真实脚本 PublicStatus 先过 Transition，会拒绝坏 schema。因此不将后者误报为生产入口缺陷。候选新增统一状态检查，仍需独立审核、正常 JSON 重载/合法时间字符串与真实入口回归。未修改真实预约数据、未启动显卡、未修改正式游戏。

原样独立复现：
```json
{"malformedLeaseAccepted":true,"acquireReason":"lease-held; never auto-reassign","releaseReason":"lease-owner-or-id-mismatch","duplicatePendingAccepted":true,"pendingCount":2,"directPublicStatusSchema":1,"productionTransitionWouldReject":true,"simulated":true,"fileWrites":false}
```
