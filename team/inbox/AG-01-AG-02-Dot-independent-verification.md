# AG-01 / AG-02 — 两个 Antigravity 独立报告及 Dot 实机复核

2026-12-26 上午1:39 PST。已见两个独立本机项目各自 `REVIEW.md` 和工作树候选 diff。没有远程仓库或正式游戏修改；不直接执行外部生成脚本。Dot 使用已核对原始代码及自编隔离探针独立复现。

## AG-01 Helium：队列 UTF-8 BOM 边界
其报告发现文件若直接以带 UTF-8 BOM 的首个任务行为开头，原解析忽略首行并可能错误通知移除；它在独立 fixture 里补了一个候选处理与第22项测试，报告称22项通过。Dot 实际 Windows 对固定原始 V4 函数用两行合成队列复现：原来 M9 被误判移除；剥除单一文档首部 BOM 后 M13/M9 都保留、变化为空。正式队列目前以标题开头，不能由此声称真实用户任务已经丢失。候选还待生产环境整合审核，未安装或发布。

```json
{"pass":true,"originalIds":["M13"],"originalDiff":["M9:removed-or-reassigned"],"normalizedIds":["M13","M9"],"normalizedDiff":[],"noNetwork":true,"noWrites":true}
```

## AG-02 Hydrogen：资源批量异步拒绝与清理
其独立报告指出，`Promise.all` 提前拒绝时未进入结果释放段，其他读取可能仍在进行；提出 allSettled 后清理及失败重试测试。在该 Agent 沙箱内 Node 不可见，候选没有实际运行。Dot 在用户电脑真实 Node v24.24.0 独立写受控普通 Blob 探针，三项读取（一项拒绝）：提前返回时 active=1、逻辑 held=1024；所有读取完成后原模式逻辑 held=2048。等待全部完成再清理方案 active=0、held=0。此为逻辑计数而非真实进程泄漏/VRAM；AG-02 的具体全部候选回归还没检查。未改正式游戏。

```json
{"pass":true,"platform":"win32","node":"v24.24.0","early":{"mode":"early","atReturn":{"active":1,"held":1024,"read":1,"failed":true},"afterSettled":{"active":0,"held":2048,"read":2}},"settled":{"mode":"settled","atReturn":{"active":0,"held":0,"read":2,"failed":true},"afterSettled":{"active":0,"held":0,"read":2}},"realGpuExecuted":false,"gameAssetsTested":false,"heldIsLogicalCounter":true}
```

两项均可进入待验收，非生产补丁合并。模型实质贡献已独立核对；保留其静态/合成证据等级。