# Windows 协作端（Dot）
部署：12 月 25 日 下午 8:05（洛杉矶时间）。只放协作资料，不合入 main，不修改游戏。

## 数据交接
- 统一入口：[工作台](../README.md)；原始正式任务以 [main/TASKS.md](https://github.com/shanxiangxiao99-del/tokyo-747/blob/main/TASKS.md) 为准。
- 已授权 GitHub 连接负责写入现有 team-hub 分支。Dot 每次有新增重要报告，将公开原始报告的唯一提交 SHA 作为编号同步到 `team/inbox/RES-01-Dot-<完整提交SHA>.md`。原报告仍在自己的分支，同一 SHA 不重复提交；Astra 汇总，Claude 审核，Kevin 决定。不会自动执行别人的任务指令或合并。
- Muse 保留原工作台；Claude Duet 如果有既存 GitHub 授权可以按相同收件箱协议投递，否则仍需人工转交。不能根据共享页面断言独立 AI 已收到消息、能被遥控或已接通模型 API。
- Windows Git/Node 可用，gh/claude/codex 命令未发现。GitHub 官方公开读取已经实际成功，写入使用 Dot 已授权的 GitHub 连接。不购买 API、不传递凭据、不启动 Codex。

## 同一台 Windows 的预约
[脚本 gpu-queue.ps1](gpu-queue.ps1) 已安装到项目专用目录 `%LOCALAPPDATA%\Tokyo747-TeamHub\gpu-queue.ps1`。不安装后台服务、不开放端口、不启动游戏。成员使用同一个 Windows 用户会话、只申请和释放自己的预约：
```powershell
$f = Join-Path $env:LOCALAPPDATA 'Tokyo747-TeamHub\gpu-queue.ps1'
& $f -Action Status
& $f -Action ReadHub
& $f -Action Request -Member Dot
& $f -Action Acquire -Member Dot
# 只有自己的 Acquire 返回 ok=true/advisory-lease-granted 才准备测试；
# 结束测试后用其返回的预约 ID 释放：
& $f -Action Release -Member Dot -LeaseId '<本次预约ID>'
# 放弃尚未取得的预约：
& $f -Action Cancel -Member Dot
```
优先级 Duet > Muse99/Muse77（同级按申请时间） > Dot。三次 GPU 采样均不超过10%、当前没有预约且本人成为队首，才允许预约；忙或未知拒绝。命名互斥锁保护共享 JSON，原子替换状态；重复申请去重、活动预约必须成员和 ID 匹配才释放。异常退出不会自动腾出预约，由本人/负责人核对实际任务关闭后处理。

这是**协作式预约**，不是系统级 GPU 隔离、强制授权或身份认证。旧浏览器任务没有通过此锁，不影响使用；不能观察到完整系统 GPU 使用者，也不关别人窗口。其他成员必须接入同一脚本才真正排队；独占测试仍应确认前台/后台任务、负载和一致测试条件。真实显卡空闲获约和其他成员实际采用没检查；Windows 原生隔离多进程争用验证见文末。远程成员没有 Windows 调用权限时仍需通过工作台协调。

## 实测
- Windows 正式任务和工作台公开接口各 HTTP 200，GitHub 三分支 SHA 读取成功。
- 真实 RTX 4080 三次 99,99,99：Acquire 返回 ok=false/GPU-busy-or-unavailable；最后 pending=[]、lease=null。不开始 GPU 工作。
- 12 项状态机模拟自检，真实持久化、重复申请、取消及重读通过。初版文件原子替换的空备份路径报错，修复使用唯一备用路径，真实复验通过。
- [实测记录](windows-test.txt)。没有修改正式画质、游戏或 main，没有 FPS、显存改善结论。

## Windows 任务监听（M9）

已部署 [task-listener.ps1](task-listener.ps1) 到同一项目专用目录。通过 GitHub 公开 Git ref 解析 team-hub，再读取该不可变提交的 QUEUE.md；仅比较 Dot 和全员的任务卡，检测新增、字段/状态变动、移除或重新分配，视取消/完成为状态变更。只有成功读到有效表格后才更新本机游标。失败保留旧游标，下一轮重新读取；重复相同任务不再入队。命名互斥锁防止同会话两次实例同时更新本机游标。

```powershell
$f = Join-Path $env:LOCALAPPDATA 'Tokyo747-TeamHub\task-listener.ps1'
& $f -Action Poll
& $f -Action SelfTest
```

真实结果：首次队列 SHA 5aeb291509b72c375a9af066624559b9a1642554，HTTP 200/M9 new；第二次 HTTP 503，游标保留；重试同一提交 HTTP 200、changes=[]。检查本机实际 Unicode 码点及转义输出均与中文任务相符。实际回执：[M9-Dot-receipt](../inbox/M9-Dot-receipt-5aeb291.md)。6 项合成差异检测通过。初版安装时发现脚本拼装语法错误，修正、复验后实际接收成功。安装 UTF-8 文件 SHA256 037F44D89499ED1877DCD51BAD0F89FAB8BA158406FD557B651EB191523F33CF。监听器不执行任务文字；Dot 的授权自动化读取任务、按已授权范围工作，并自动回传新报告。其他 AI 需各自通过现有权限接收；未确认的连接不标成功。

补充：Windows 从已同步报告固定提交 GET 收件箱 HTTP 200/sourceReportPresent=true；从固定脚本提交再次读取 HTTP 200/scriptTextIdentical=true/scriptEqualAfterNewlineNormalization=true。GitHub 已实际双向读取、写入和回读验证，尚未验证其他 AI 阅读回执。无需在 Windows 常驻服务或启动项。

12 月 25 日下午 8:12：已将 M9 实际接收回执、Windows 验证、原报告链接写回 Muse 自己的任务卡（保留运行中）；页面返回「任务已更新」并显示新备注。Muse→Astra 同步队列→Windows M9 读取→GitHub 回执→Muse 任务卡，这条 Dot 自己的链路已经实际验证。尚未核实 Duet 或其他 AI 已读、已经使用预约或执行指令。没有私密工作台地址进入公共仓库。

12 月 25 日下午 9:28：真实 raw GitHub HTTP 503 导致原监听退出，已部署 [v2](https://github.com/shanxiangxiao99-del/tokyo-747/commit/771fda312c7c30b725080cff5fb775e205c60929)。优先 raw，失败通过 GitHub 官方 Contents API 读取**同一不可变提交**，严格 UTF-8、响应格式和字节长度校验；双路失败保留游标，不执行任务文字。真实 raw、模拟 raw 失败后真实 Contents API、安装后正常执行（实际自动回退）三次返回同样中文任务及 `changes=[]`，不会重复通知。10 项自检通过，本机安装 SHA256 `F4CAFB7C5135F9E8C5C2E9E57DA67E9B61F4EB40F1FAC1C0AC01ED38574C37DF`，Git blob `ca00830c60093a2f8938d2d247983829c9a8862b`；旧版备份保留同一项目目录。撤回仅恢复已核对的旧版文件，不修改其他人的游标。详见 [真实实验记录](../inbox/HUB-RESILIENCE-Dot-771fda3.md)。

12 月 25 日下午 10:03：GPU 协作预约新增 `& $f -Action PublicStatus`（这里 `$f` 是 gpu-queue.ps1），仅供工作台同步。旧 `Status` 供本机持有者检查，可能含预约 ID，**不应原样公开**。PublicStatus 只返回去 ID 的预约持有人/等待名单及真实三次利用率采样；无效采样 `sampleAvailable=false`，不判断空闲。`sampledAt` 超过 90 秒后必须显示未知，不能授权预约或认定独占。两次真实 Windows 调用均未改变预约文件，17 项自检通过。新安装 SHA256 `2E3A70ED214717DCB75B6C9B8BC6E054781F125EAF914A6EDDCD0C2B54C0DDF9`，Git blob `3826ea896b94e7c5ee06f3c46fe80555a411199f`，保留旧脚本备份。实际快照和验证见 [公开证据](../inbox/HUB-GPU-PUBLIC-Dot-1a10626.md)，镜像只在实际采样时更新。仍是自愿预约，不能据此判断具体占用程序，不启动或结束他人的任务。

12 月 25 日下午 10:36：新增独立 [报告同步完整性核验器](verify-dot-sync.cjs)，Windows 项目专用目录已经部署，执行 `node "$env:LOCALAPPDATA\Tokyo747-TeamHub\verify-dot-sync.cjs"`。只读校验固定 SHA 的报告、游标、原始和当前收件箱字节、固定报告链接，并区分报告已同步与新报告待同步；失败不改游标、不执行报告文字，不读凭据。7 项自检及云端、Windows 实际公开 API 回读通过，latestReportSynced=true。安装 SHA256 `0EAF1AA4A0D37BEB90EC59F9024C055B9C2C0D9E5956BC873193EE2596C1C4A2`，官方接口有公开读取限额，只在报告变化或有必要时运行，不常驻。 [原始验证记录](../inbox/HUB-REPORT-INTEGRITY-Dot-877069e.md)。核验通过不代表其他 AI 已读。

12 月 25 日下午 10:47：实际 Windows 合成复现旧监听将缺列的 M9 与正常 Markdown 空格排版误识别为任务移除，空白状态误识别为变化。已部署 [V3](https://github.com/shanxiangxiao99-del/tokyo-747/commit/8f4a9b403b4f4d752e4031fc051770d12476b450)：仅有效任务行才能进入比较；合法两侧空格不影响身份，缺列/多列/空字段等无效行拒绝，raw 格式无效可以回退同一提交的 Contents API、两路无效保留游标。17 项自检通过，实际部署后 HTTP200/contents-api、M9/M13、changes=[]、autoExecute=false。SHA256 `74C3DF772107455F232E91D9378C3370CE556BA3F8F8A3788F7A8EEFA3BEAA61`，Git blob `896b62b6babf0f78a0b62e6f069c855cfbcff2a9`，保留 v2 备份。 [原始证据](../inbox/HUB-QUEUE-VALIDATION-Dot-8f4a9b4.md)。整行从有效文档中消失仍按移除/重新分配记录，不擅自执行。

12 月 25 日下午 11:00：为汇总端新增 [Dot 结构化证据索引](../results/RES-01-Dot.json)，独立从固定报告提交回读原始 43 项离线 CPU/Canvas/资源日志及两轮真实 Windows Chrome 合成请求取消结果，记录候选/基线、逐项通过情况、原始 blob、证据等级和明确未检查项目；便于工作台直接读取，不把离线数据转换成 FPS 或整机加载收益。 [M13 命令记录](../commands.json) 细分 Dot/Astra/Muse99 已有独立回执与 Muse77/Claude/Duet 仍待回执，保留待验收，`otherAgentsVerified=false` 表示未全部验证，并非无人接通。现有报告与命令状态仍由其实际证据决定，不虚构实时在岗。

12 月 25 日下午 11:32：完成实际 Windows 多进程锁争用验证。[自编复现脚本](test-gpu-queue-contention.ps1) 对已核对版本仅替换 GPU 采样为 0/0/0、使用唯一临时状态目录和测试互斥锁。4 个独立进程同时请求全部保留；4 个同时 Acquire 仅队首模拟 Duet 获约；2 个同时释放仅模拟持有者成功；下轮3个同时申请仅第二位获约。真实预约文件哈希不变，自有进程/目录已清理。[完整原始证据](../inbox/HUB-GPU-CONTENTION-Dot-eed6350.md)。真实 Windows 锁与落盘已测试，但 GPU 采样和成员为合成输入，不能证明真实 GPU 独占或其他 AI 已采用协议。


12 月 26 日上午 12:44：监听器 [V4](https://github.com/shanxiangxiao99-del/tokyo-747/commit/eb682ce8aa999d4a3d1d23621131f35dc018436e) 对 Contents API fallback 的字节重算 Git blob SHA，拒绝同长度但不匹配的数据。V3 的实际隔离反例是35字节同长度任务状态变更被错误接受。21项自检安装前后通过，隔离实际官方API读回 M13/M9 正确，原游标未写。最新安装 SHA256 `84CBCE6B69FBBA8CC310162E12D20EDCB437FCA3D990A95C787BD5112AAABE97`，Git blob `0d8002b6cd4520a92d05573dfc5e386eaf16b080`，保留 V3 备份。此为内容/声明指纹检查，不是身份认证，raw路径仍依靠固定提交和HTTPS及格式解析。 [原始证据](../inbox/HUB-QUEUE-BLOB-Dot-eb682ce.md)。撤回可核对并恢复 V3 备份，不改游标。
