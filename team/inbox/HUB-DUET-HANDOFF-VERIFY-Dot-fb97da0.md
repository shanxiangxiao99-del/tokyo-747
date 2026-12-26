# Dot — Duet 交接材料 Windows 读回验收

2026-12-26 上午12:30 PST。Kevin 指定 Duet 实际恢复后接管 Windows 项目工作。交接备忘已据此更新，并追加三份近期本机通用软件测试证据。在 Windows 独立 Node 进程中对四个固定 GitHub 提交文件读取原始字节并计算 Git blob SHA1，全部与 GitHub 连接器独立取得的固定 blob 一致。未执行远程内容、未写本机文件、未启动GPU工作；本次仅证明材料可从该电脑读取和验证，不证明 Duet 已接收或接管。

```json
{"pass":true,"platform":"win32","results":[{"path":"team/inbox/WINDOWS-HANDOFF-Dot-20261226.md","commit":"fb97da078535b3e752536cc68956b41a9b01f909","bytes":4163,"blob":"fbc8f3b017c67ebbd32a7733913a5d1753d8ff10","match":true},{"path":"team/inbox/HUB-MESH-INTEGRITY-Dot-b13c2b7.md","commit":"73c3ed2d1379893664b8b21f0476fd25e0137131","bytes":1292,"blob":"c9b0dbfb2541301c6a901f2dcde867baa1813c1e","match":true},{"path":"team/inbox/HUB-BUFFER-LIFETIME-Dot-233ff0c.md","commit":"e36cfc58f7812d1586d7e7cd643246767b7af9b6","bytes":2896,"blob":"0e1c7c099220a06f7e8b168a154f73b8ea5acc86","match":true},{"path":"team/inbox/HUB-RESOURCE-BATCH-Dot-608df56.md","commit":"966e01808e017ba99c8e97e8fdda15e334f84581","bytes":2651,"blob":"750416abba4572a0b850923aab3d6369dbcc6453","match":true}],"noFilesWritten":true,"noCodeExecuted":true,"realGpuExecuted":false}
```
