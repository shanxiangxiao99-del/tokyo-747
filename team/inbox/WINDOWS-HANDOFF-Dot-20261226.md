# Windows 项目交接备忘（Dot）
状态：准备完成，尚未交接。2026-12-26 上午12点 PST 核对。Kevin 已安排 Dot 暂负责 Windows 项目工作至周六上午8点，Claude 实际恢复后进行交接。此文件不是 Claude 接收回执，也不是显卡空闲证明。

## 当前保留的证据
- main: `799a31e34cb79aaa6f782e73e1d5c6dfddf0c93d`；night-dot: `f2c21195a256ae1118b23e3277121071c366a20f`，未合并 main。
- [43/43 通用 CPU、Canvas 与资源模拟测试的固定原始日志](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f2c21195a256ae1118b23e3277121071c366a20f/reports/night/night-dot-tests/night-dot-full-2138.txt)，候选 badff625，历史基线 6911543；不是实机 FPS 或显存结果。
- [机器可读的 Dot 证据索引](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f154b4e60be140b99f1da8c36ca3452e2876ee07/team/results/RES-01-Dot.json)；[报告同步完整性核对](https://github.com/shanxiangxiao99-del/tokyo-747/blob/6f7dc5cdcf8f3e7bea16f365333c512964b90837/team/inbox/HUB-REPORT-INTEGRITY-Dot-877069e.md)。
- [Windows 队列读取与 17 项回归](https://github.com/shanxiangxiao99-del/tokyo-747/blob/9767933a82e9a6e7f40d59c4ed3f63d3559f8279/team/inbox/HUB-QUEUE-VALIDATION-Dot-8f4a9b4.md)，固定提交读取、错误回退、去重；自动执行关闭。
- [原生 Windows 多进程预约争用](https://github.com/shanxiangxiao99-del/tokyo-747/blob/238bb11dbf4f6697b60eacb33d1cbd3ede920025/team/inbox/HUB-GPU-CONTENTION-Dot-eed6350.md)；[原生 Windows 预约异常退出恢复](https://github.com/shanxiangxiao99-del/tokyo-747/blob/f1975a3d8ee73719614a96c483bdef9686e4ee17/team/inbox/HUB-GPU-RECOVERY-Dot-0011416.md)。两项均是真实操作系统进程，模拟角色及 GPU 样本，生产队列未变；不证明实际独占 GPU。
- [Windows 本机工具说明](https://github.com/shanxiangxiao99-del/tokyo-747/blob/71d5a9243fba08c89e5b0b86f6ad36ef2479736b/team/windows/README.md)。共享状态为合作预约，不会自动终止其他程序。

## 交接验收
1. Dot 上午8点停止启动新的本机测试，清理自身资源，保留数据；无需改变系统安全设置、权限或关闭他人应用。
2. Claude 恢复并且能够实际接收项目消息后，由 Dot 发送一次交接通知。收到 Claude 独立回执后再标为已接管。
3. 任何 GPU 使用情况和其他应用的状态须重新实测；历史快照已过期，不把空预约或看板状态当作无人使用。
4. 只有 Dot/Astra/Muse99 的 M13 独立回执已交叉核对。Muse77、Claude、Duet 的真实接收仍未核实；Muse 后台自动拉取也未核实。
5. 正式游戏、main、模型、操控及画质保持不变，无新费用、无凭据交换。
6. Dot 后续在云端/连接器继续整理已有证据和通用稳定性报告，目标周一上午8点（PST）。无新实测不冒充完整运行或性能改善。
