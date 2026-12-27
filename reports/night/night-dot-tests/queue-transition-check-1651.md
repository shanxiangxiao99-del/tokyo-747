# 派工队列完整行截断防护：Dot 独立云端验证

时间：2026-12-26 下午4:50后 PST。Node v24.24.0，云端隔离运行，不用 Windows/GPU，不修改正式游戏或共享队列。仅自己的 night-dot 分支候选。

- 复现依据：[V6 固定脚本](https://github.com/shanxiangxiao99-del/tokyo-747/blob/3196a5b1370f71f407da0742c23e4ad158baee9e/team/windows/candidates/task-listener-v6.ps1)，[固定 canonical 队列](https://github.com/shanxiangxiao99-del/tokyo-747/blob/010247080dd0b42695f013e7f052cc57a2474c91/team/QUEUE.md) blob `0bc906f3774086e86e6bde89997265b44ff333fc`。
- 人为构造截断至 M4 完整行、保留换行的输入，blob `e081e5d7ece442b5901ec49622b685a897017348`。JS 镜像接受19→4行且 M9/M13 错误消失；如果将该坏状态持久化，恢复完整表会生成两个 new 事件。未观察到生产故障。
- 候选按完整前后内容哈希和消失/转派 ID 检测。未经核实的消失，保持原有效状态、零变更事件；合法保留行的显式取消仍显示 changed，确认数据必须同时匹配前后 blob 与准确 ID 集合。确认对象只是人工审核输入，不是权限证明。本工具仅预览，绝不写游标或自动派工，不授权外部指令。
- [候选源码](https://github.com/shanxiangxiao99-del/tokyo-747/blob/c12084c3eb8b7a27284655ad5e3307d978055a8c/reports/night/night-dot-tests/queue-transition-check.cjs)，blob `4aa923ca566b614cfb1804474763919163c75318`。实际 Node CLI 18/18，通过恢复零重复、真实显式变更、错版本确认、重复 ID 等反例；截断 exit2，恢复 exit0。云端没有安装 PowerShell，未运行原始 V6 PowerShell，也没有实际部署或修改 Windows。下一步须独立审核及隔离 PowerShell 实测，不能把本镜像当正式 V6 已修复。

## 实际输出（原样）

```json
{
  "pass": true,
  "tests": 18,
  "fullBlob": "0bc906f3774086e86e6bde89997265b44ff333fc",
  "prefixBlob": "e081e5d7ece442b5901ec49622b685a897017348",
  "originalMirror": {
    "priorRows": 19,
    "nextRows": 4,
    "oldTracked": [
      "M13",
      "M9"
    ],
    "newTracked": [],
    "changes": [
      {
        "id": "M13",
        "kind": "removed-or-reassigned"
      },
      {
        "id": "M9",
        "kind": "removed-or-reassigned"
      }
    ]
  },
  "candidate": {
    "state": "hold-pending-confirmation",
    "requires": [
      "M10",
      "M11",
      "M12",
      "M13",
      "M14",
      "M15",
      "M16",
      "M17",
      "M18",
      "M19",
      "M5",
      "M6",
      "M7",
      "M8",
      "M9"
    ],
    "effectiveTracked": [
      "M13",
      "M9"
    ],
    "changes": [],
    "autoExecute": false
  },
  "recovery": {
    "legacyIfBadCursorPersisted": [
      {
        "id": "M13",
        "kind": "new"
      },
      {
        "id": "M9",
        "kind": "new"
      }
    ],
    "guardWithRetainedCursor": []
  },
  "results": [
    {
      "name": "clean complete-row truncation held",
      "state": "hold-pending-confirmation",
      "events": 0,
      "pass": true
    },
    {
      "name": "hypothetical old cursor would repeat two new events",
      "state": "preview-accepted",
      "events": 2,
      "pass": true
    },
    {
      "name": "restore previous effective table no duplicate event",
      "state": "preview-accepted",
      "events": 0,
      "pass": true
    },
    {
      "name": "truncation plus new input is still held",
      "state": "hold-pending-confirmation",
      "events": 0,
      "pass": true
    },
    {
      "name": "confirmed explicit removal accepted",
      "state": "preview-accepted",
      "events": 1,
      "pass": true
    },
    {
      "name": "unconfirmed removal held",
      "state": "hold-pending-confirmation",
      "events": 0,
      "pass": true
    },
    {
      "name": "stale confirmation held",
      "state": "hold-pending-confirmation",
      "events": 0,
      "pass": true
    },
    {
      "name": "wrong confirmation set held",
      "state": "hold-pending-confirmation",
      "events": 0,
      "pass": true
    },
    {
      "name": "same confirmation cannot authorize different content",
      "state": "hold-pending-confirmation",
      "events": 0,
      "pass": true
    },
    {
      "name": "duplicate confirmation IDs rejected",
      "state": "hold-pending-confirmation",
      "events": 0,
      "pass": true
    },
    {
      "name": "reassignment held until separately confirmed",
      "state": "hold-pending-confirmation",
      "events": 0,
      "pass": true
    },
    {
      "name": "confirmed reassignment preview",
      "state": "preview-accepted",
      "events": 1,
      "pass": true
    },
    {
      "name": "explicit cancellation row preserved as changed",
      "state": "preview-accepted",
      "events": 1,
      "pass": true
    },
    {
      "name": "normal new assignment preview",
      "state": "preview-accepted",
      "events": 1,
      "pass": true
    },
    {
      "name": "malformed row held",
      "state": "hold-invalid",
      "events": 0,
      "pass": true
    },
    {
      "name": "repeated identical new snapshot no re-dispatch",
      "state": "preview-accepted",
      "events": 0,
      "pass": true
    },
    {
      "name": "case-insensitive duplicate ID rejected",
      "state": "hold-invalid",
      "events": 0,
      "pass": true
    },
    {
      "name": "mid-document BOM rejected",
      "state": "hold-invalid",
      "events": 0,
      "pass": true
    }
  ]
}
{
  "state": "hold-pending-confirmation",
  "priorBlob": "0bc906f3774086e86e6bde89997265b44ff333fc",
  "nextBlob": "e081e5d7ece442b5901ec49622b685a897017348",
  "priorRows": 19,
  "nextRows": 4,
  "priorTracked": [
    "M13",
    "M9"
  ],
  "nextTracked": [],
  "absent": [
    "M10",
    "M11",
    "M12",
    "M13",
    "M14",
    "M15",
    "M16",
    "M17",
    "M18",
    "M19",
    "M5",
    "M6",
    "M7",
    "M8",
    "M9"
  ],
  "reassigned": [],
  "requires": [
    "M10",
    "M11",
    "M12",
    "M13",
    "M14",
    "M15",
    "M16",
    "M17",
    "M18",
    "M19",
    "M5",
    "M6",
    "M7",
    "M8",
    "M9"
  ],
  "legacyChanges": [
    {
      "id": "M13",
      "kind": "removed-or-reassigned"
    },
    {
      "id": "M9",
      "kind": "removed-or-reassigned"
    }
  ],
  "effectiveBlob": "0bc906f3774086e86e6bde89997265b44ff333fc",
  "effectiveTracked": [
    "M13",
    "M9"
  ],
  "changes": [],
  "autoExecute": false,
  "scope": "Read-only preview; confirmation is input, not authentication."
}
prefix_exit=2
{
  "state": "preview-accepted",
  "priorBlob": "0bc906f3774086e86e6bde89997265b44ff333fc",
  "nextBlob": "0bc906f3774086e86e6bde89997265b44ff333fc",
  "priorRows": 19,
  "nextRows": 19,
  "priorTracked": [
    "M13",
    "M9"
  ],
  "nextTracked": [
    "M13",
    "M9"
  ],
  "absent": [],
  "reassigned": [],
  "requires": [],
  "legacyChanges": [],
  "effectiveBlob": "0bc906f3774086e86e6bde89997265b44ff333fc",
  "effectiveTracked": [
    "M13",
    "M9"
  ],
  "changes": [],
  "autoExecute": false,
  "scope": "Read-only preview; confirmation is input, not authentication."
}
recovery_exit=0

```
