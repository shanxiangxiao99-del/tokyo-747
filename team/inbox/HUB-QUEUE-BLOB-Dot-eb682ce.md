# Dot：Windows 队列 fallback 内容完整性修复 V4

2026-12-26 上午12:44 PST。V3 API fallback 只验证声明的 SHA 格式及字节长度，实际 Windows 隔离复现：将35字节任务状态 running 改为同长度 stopped，继续返回原始 Git blob SHA，旧版接受。V4 计算 Git blob SHA1 与 API 声明比对后才解析，另补入无效UTF8及空blob固定校验。此检查发现数据与声明不一致，**不是独立身份认证**；raw 路径仍依靠固定提交 URL/HTTPS 与格式解析；不会自动执行任务或把队列文字当权限。

代码：[task-listener.ps1](https://github.com/shanxiangxiao99-del/tokyo-747/blob/eb682ce8aa999d4a3d1d23621131f35dc018436e/team/windows/task-listener.ps1)。真实 Windows 安装前执行21项；固定提交官方 Contents API 隔离回读成功；原子安装后21项再过，保留 V3 同哈希备份。游标未写入，没有GPU负载。未改变任何游戏代码。

原版反例：
```json
{"acceptedAlteredPayload":true,"originalBytes":35,"alteredBytes":35,"originalDeclaredBlob":"69f6f080d8732420f0e523f12fc53ade7f70f3a9","acceptedStatus":"stopped","noNetwork":true,"noWrites":true}
```
修复后自检：
```json
{
  "pass": true,
  "checks": [
    "Dot-only",
    "new",
    "changed-status",
    "removed-or-reassigned",
    "unchanged",
    "malformed-rejected",
    "raw-preferred",
    "api-fallback-equivalent",
    "both-failed-rejected",
    "api-length-rejected",
    "markdown-whitespace-equivalent",
    "partial-row-rejected",
    "missing-leading-pipe-rejected",
    "blank-field-rejected",
    "extra-column-rejected",
    "malformed-raw-fallback",
    "both-malformed-rejected",
    "same-length-changed-payload-rejected",
    "wrong-blob-rejected",
    "invalid-utf8-rejected",
    "git-empty-blob-known-hash"
  ],
  "network": false,
  "fileWrites": false
}
```
实际 API 验证：
```json
{"pass":true,"source":"contents-api","blob":"0bbe4eb993c8a6a6929128a1a8320d3d7d59efb4","ids":["M13","M9"],"autoExecute":false,"fileWrites":false}
```
实际本机安装：
```json
{"pass":true,"checks":21,"oldHash":"74C3DF772107455F232E91D9378C3370CE556BA3F8F8A3788F7A8EEFA3BEAA61","backupHash":"74C3DF772107455F232E91D9378C3370CE556BA3F8F8A3788F7A8EEFA3BEAA61","installedHash":"84CBCE6B69FBBA8CC310162E12D20EDCB437FCA3D990A95C787BD5112AAABE97","blob":"0d8002b6cd4520a92d05573dfc5e386eaf16b080","liveCursorWritten":false}
```

## 上午1:00 PST：安装后真实入口验收

实际已安装 V4 `-Action Poll` 读取 43d993c2aaed7830ecb672db42723852822dd3e5，HTTP200，自动使用 Contents API，M13/M9，changes=[]，autoExecute=false。控制台中文显示问号属于终端输出编码；随后直接严格 UTF-8 读取实际保存的 Dot 游标并转 ASCII Unicode 逃逸，按 ID 比较每个字段与 GitHub 结构化游标完全一致（排列顺序不同），因此没有误报任务变化或损坏中文。其他人的游标及任务未修改。

原入口输出：
```json
{
  "http": 200,
  "source": "contents-api",
  "commit": "43d993c2aaed7830ecb672db42723852822dd3e5",
  "tracked": [
    {
      "id": "M13",
      "owner": "Dot",
      "task": "P0 ???? T747-P0-20261225-2013(Dot)",
      "board": "???",
      "receipt": "[Dot ??????](inbox/M13-Dot-P0-20261225-2013.md)"
    },
    {
      "id": "M9",
      "owner": "[Dot � ????](inbox/DOT-M9-handoff.md)",
      "task": "????????",
      "board": "???",
      "receipt": "[Dot ???](inbox/M9-Dot-receipt-5aeb291.md)"
    }
  ],
  "changes": [],
  "autoExecute": false
}
```
实际游标原样 ASCII JSON：
```json
{"schema":1,"commit":"43d993c2aaed7830ecb672db42723852822dd3e5","rows":[{"id":"M13","owner":"Dot","task":"P0 \u8054\u901a\u9a8c\u6536 T747-P0-20261225-2013\uff08Dot\uff09","board":"\u5f85\u9a8c\u6536","receipt":"[Dot \u5df2\u63a5\u6536\u5e76\u56de\u4f20](inbox/M13-Dot-P0-20261225-2013.md)"},{"id":"M9","owner":"[Dot \u00b7 \u63a5\u5165\u8bf4\u660e](inbox/DOT-M9-handoff.md)","task":"\u5730\u6807\u8d44\u6e90\u751f\u547d\u5468\u671f","board":"\u8fd0\u884c\u4e2d","receipt":"[Dot \u5df2\u63a5\u6536](inbox/M9-Dot-receipt-5aeb291.md)"}]}
```
