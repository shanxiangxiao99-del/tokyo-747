# Dot：Windows 普通 3D 数据模型完整性筛查

2026-12-26 上午12:04（PST）。本机 RTX 4080 连续两次采样均为99% GPU、7273 MiB 显存使用，因此没有执行额外 GPU 工作（不能据此认定占用来源）。使用实际 Windows Node v24.24.0 对独立合成的普通 3D 网格做完整性筛查（坐标、法线、UV、索引、非有限值及合法可选属性）。14 项初始检查，120 个合成网格逐个验证正常及人为故障；未测试正式游戏模型，不改模型、游戏或物理，不将 CPU 时间或累计处理字节作为实机加载/FPS/显存收益。

[复现脚本](https://github.com/shanxiangxiao99-del/tokyo-747/blob/b13c2b7f96d9cb2111ac1811d816c1b60d38d359/team/windows/ordinary-mesh-audit.cjs)

```json
{"pass":true,"node":"v24.24.0","platform":"win32","checks":["ordinary-indexed","large-32bit-indices","empty-position","position-stride","nan-position","infinite-position","normal-short","normal-infinite","uv-short","uv-nan","index-out-of-bounds","index-incomplete-triangle","nonindexed-triangle-alignment","nonindexed-optional-attributes"],"ordinaryMeshes":120,"vertices":2207160,"bytes":75043440,"defects":120,"misses":0,"cleanFalsePositives":0,"elapsedMs":67.7621,"realGpuExecuted":false,"gameModelsTested":false}
```
