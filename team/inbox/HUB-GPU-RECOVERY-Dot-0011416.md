# Dot | Windows 预约异常退出恢复

2026-12-25 深夜（PST）。实际 Windows 独立 PowerShell 子进程持有隔离互斥锁、写入一个未完成临时文件，然后以 23 退出；父进程保留互斥锁句柄。原已提交队列未变，真实捕获 AbandonedMutexException，随后可以正常取得预约；已有正式预约仍阻止第二个申请者，正确释放后才允许下一位。原生产预约文件指纹前后相同。首次尝试的 Start-Job 异常退出导致作业管理等待超时，已中止并清除本轮自有临时目录；改用直接启动独立隐藏进程后通过。未启动显卡任务；角色和采样均为合成，不证明真实 GPU 独占，不自动解除已经提交的预约。

复现：[test-gpu-queue-recovery.ps1](https://github.com/shanxiangxiao99-del/tokyo-747/blob/0011416fd50bab48acb07163e24f3a76037ca2ee/team/windows/test-gpu-queue-recovery.ps1)

原始输出：
```json
{"pass":true,"actualWindowsProcessExit":true,"abandonedMutexObserved":true,"beforeStatePreserved":true,"orphanTempIgnored":true,"afterCrashAcquire":true,"heldLeaseBlockedSecond":true,"authorizedRelease":true,"nextAcquire":true,"productionQueueUnchanged":true,"realGpuExecuted":false,"simulatedGpuPercent":[0,0,0]}
```
