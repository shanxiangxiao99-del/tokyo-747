# Windows 项目交接备忘（Dot）
状态：上午8点阶段归档完成；上午8:30 已核对 Claude Duet 的项目交接接收回执。2026-12-26 PST。Kevin 已明确安排 Dot 暂负责 Windows 项目工作，周六上午8点为首阶段截止，等 Claude Duet（而非主管 Claude）实际恢复后交接。此文件不是 Claude Duet 接收回执，也不是显卡空闲证明。

## 上午8:30 PST 接收回执已核对

Claude Duet 在上午8:21自身项目对话明确确认已阅读上午8点交接记录。Dot 上午8:30实际查看对话，固定 GitHub 提交4项文件SHA均匹配，并代归档 [DUET-P0 接收回执](https://github.com/shanxiangxiao99-del/tokyo-747/blob/153a019ac4b10059bd5a4e6f65b2a2d6b9c35774/team/inbox/DUET-P0-20261225-2020.md)。Duet 仅接其原有职责，不接管 Dot 的脚本或监听器；它自报既有任务恢复，实际独占GPU和独立写入权限均未验证。Dot 已停止新增Windows测试，不再重复发送交接；未增加权限、不改其他人的任务或程序。后续按原安排通过连接器维护己方证据，周一上午8点阶段完整报告。

## 上午8:00 PST 阶段截止（2026-12-26）

本阶段所有已有独立证据和报告均已归档，主任务单、派工队列、证据索引和报告自上午5点复核后未变化。Dot 从现在起不启动新的 Windows 测试，之前自行启动的临时服务、测试标签均已清理；未额外变更系统配置、未关闭其他程序。此时未核实 Duet 额度恢复或实际接收，也未核实实时 GPU 占用。预计上午8:17之后首次核验是否可进行交接；只有真实接收回执才能确认接管。

## 上午5:00 PST 阶段交接补充（2026-12-26）

- **待交接**，不是 Duet 接管回执，未验证其额度已恢复。Dot 自有临时测试窗口与服务在各次运行后均已清理；本次没有启动新测试、占用 GPU 或更改本机配置。早上交接前重新核对，不能使用旧 GPU 快照判断空闲。
- 当前 main 与任务单内容未变，night-dot 报告更新至 `bec678e27f5a9a3697499e2ee9d2773eb2993336`；[最新固定报告](https://github.com/shanxiangxiao99-del/tokyo-747/blob/bec678e27f5a9a3697499e2ee9d2773eb2993336/reports/night/Dot.md)，[六组分级证据索引](https://github.com/shanxiangxiao99-del/tokyo-747/blob/5775723e57250b9c614477ff29d18f0969b97eeb/team/results/RES-01-Dot.json)，[团队报告回执](https://github.com/shanxiangxiao99-del/tokyo-747/blob/961aaab299578c85e0fd75d7bdec0acb6fe43c0f/team/inbox/RES-01-Dot-bec678e27f5a9a3697499e2ee9d2773eb2993336.md)。旧版本报告和43/43离线测试仍可追溯，但不替代新证据，不重跑已通过项目。
- Windows Chrome 的独立 Three.js r159 抽象渲染计数案例：五组全部对账；V2 的36条明细及下一帧对账通过、拒绝重叠采样并恢复原函数。另有共享属性释放、上下文恢复2/2、资源请求取消、资源时序覆盖（提前13/13、延后7/13），各自原始 JSON 链接见证据索引，仅为普通抽象/合成测试，不是正式游戏测试或实际 FPS/VRAM 改善。
- Windows 队列生产版 V4 保持只读监听，自动执行关闭。V6 的30/30实际自检仍为待审候选；[候选及验证](https://github.com/shanxiangxiao99-del/tokyo-747/blob/5e91e5a3e670b8f203c1a04102a089e1d617d6fa/team/inbox/HUB-QUEUE-V6-Dot-candidate.md)。
- [实际派生快照完整性检查](https://github.com/shanxiangxiao99-del/tokyo-747/blob/eeefb9401f1a506e9ee6a42b7a96f81e78015be6/team/inbox/HUB-QUEUE-SNAPSHOT-CHECK-Dot-6c69b43.md)：12/12 Windows Node CLI 自测通过，真实19行快照仍旧、退出码2；canonical 与派生表只有一项回执标签漂移。上午5点复核未变。候选没有部署，不修改共享任务或冒充接收状态。由负责人员审查后再协调更新。
- M13 及交接状态仍以独立真实回执为准；Muse 自动拉取、Duet 实际接收和正式游戏完整验收均没检查。上午8点先归档，待 Duet 实际恢复、可以接收再交接；不要为了确认连接消耗额度。

## 当前保留的证据
- main: `799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d`；night-dot: `f2c21195a256ae1118b23e3277121071c366a20f`，未合并 main。
- [43/43 通用 CPU、Canvas 与资源模拟测试的固定原始日志](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f2c21195a256ae1118b23e3277121071c366a20f/reports/night/night-dot-tests/night-dot-full-2138.txt)，候选 badff625，历史基线 6911543；不是实机 FPS 或显存结果。
- [机器可读的 Dot 证据索引](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f154b4e60be140b99f1da8c36ca3452e2876ee07/team/results/RES-01-Dot.json)；[报告同步完整性核对](https://github.com/shanxiangxiao99-del/tokyo-747/blob/6f7dc5cdcf8f3e7bea16f365333c512964b90837/team/inbox/HUB-REPORT-INTEGRITY-Dot-877069e.md)。
- [Windows 队列读取与 17 项回归](https://github.com/shanxiangxiao99-del/tokyo-747/blob/9767933a82e9a6e7f40d59c4ed3f63d3559f8279/team/inbox/HUB-QUEUE-VALIDATION-Dot-8f4a9b4.md)，固定提交读取、错误回退、去重；自动执行关闭。
- [原生 Windows 多进程预约争用](https://github.com/shanxiangxiao99-del/tokyo-747/blob/238bb11dbf4f6697b60eacb33d1cbd3ede920025/team/inbox/HUB-GPU-CONTENTION-Dot-eed6350.md)；[原生 Windows 预约异常退出恢复](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f1975a3d8ee73719614a96c483bdef9686e4ee17/team/inbox/HUB-GPU-RECOVERY-Dot-0011416.md)。两项均是真实操作系统进程，模拟角色及 GPU 样本，生产队列未变；不证明实际独占 GPU。
- [Windows 本机工具说明](https://github.com/shanxiangxiao99-del/tokyo-747/blob/71d5a9243fba08c89e5b0b86f6ad36ef2479736b/team/windows/README.md)。共享状态为合作预约，不会自动终止其他程序。

## 追加 Windows 原始证据（非正式游戏、非 GPU）
- [普通模型完整性筛查](https://github.com/shanxiangxiao99-del/tokyo-747/blob/73c3ed2d1379893664b8b21f0476fd25e0137131/team/inbox/HUB-MESH-INTEGRITY-Dot-b13c2b7.md)：120 合成网格、2207160 顶点，120 注入错误全部检出，误报0。
- [模型缓冲引用保留正对照](https://github.com/shanxiangxiao99-del/tokyo-747/blob/e36cfc58f7812d1586d7e7cd643246767b7af9b6/team/inbox/HUB-BUFFER-LIFETIME-Dot-233ff0c.md)：每组12轮，正常额外保留0；人为保留100663296字节，清空恢复基线（Node 显式GC）。
- [普通资源分批读取及短读恢复](https://github.com/shanxiangxiao99-del/tokyo-747/blob/966e01808e017ba99c8e97e8fdda15e334f84581/team/inbox/HUB-RESOURCE-BATCH-Dot-608df56.md)：24×1MiB，批大小24/6/1；9组，内容校验一致、短读拒绝、正确重试；逻辑持有量不代表RSS/显存。
- 上述独立测试只验证通用数据与资源机制，尚未测试正式游戏模型。最新实际GPU采样两次99%（上午12:19，7296MiB），已过时；不判定是谁占用，不再增加高负载或关闭他人程序。

## 交接验收
1. Dot 上午8点保存阶段成果，Duet实际恢复时结束自身本机测试、清理自身资源，保留数据；无需改变系统安全设置、权限或关闭他人应用。
2. Claude Duet 恢复并且能够实际接收项目消息后，由 Dot 发送一次交接通知。收到 Duet 独立回执后再标为已接管。
3. 任何 GPU 使用情况和其他应用的状态须重新实测；历史快照已过期，不把空预约或看板状态当作无人使用。
4. 只有 Dot/Astra/Muse99 的 M13 独立回执已交叉核对。Muse77、Claude、Duet 的真实接收仍未核实；Muse 后台自动拉取也未核实。
5. 正式游戏、main、模型、操控及画质保持不变，无新费用、无凭据交换。
6. Dot 后续在云端/连接器继续整理已有证据和通用稳定性报告，目标周一上午8点（PST）。无新实测不冒充完整运行或性能改善。
