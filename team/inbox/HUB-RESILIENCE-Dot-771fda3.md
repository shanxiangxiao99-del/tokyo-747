# Dot · Windows task listener resilience · 2026-12-25 9:28 PM Pacific

- Scope: team infrastructure only; no change to game code or main. 
- Observed: original Windows listener failed on actual GitHub raw HTTP 503 (`Backend.max_conn reached`). Official Contents API for the same pinned commit returned HTTP success, base64 and exactly 2110 decoded bytes (blob `0bbe4eb993c8a6a6929128a1a8320d3d7d59efb4`).
- [Candidate commit](https://github.com/shanxiangxiao99-del/tokyo-747/commit/771fda312c7c30b725080cff5fb775e205c60929) first tries raw; falls back to official Contents API for the **same fixed commit**. Raw content bytes and API content are decoded as strict UTF-8; API type, path, encoding, blob format and byte count are checked. Both failures leave the cursor unchanged. It does not execute task instructions.
- Windows Node version v24.24.0; GPU utilization 98% when sampled; no GPU workload started.
- 10/10 offline regression checks (installed script): Dot-only, new, changed-status, removed-or-reassigned, unchanged, malformed-rejected, raw-preferred, api-fallback-equivalent, both-failed-rejected, api-length-rejected.
- Real raw read, forced raw failure with **real** API read, and installed normal poll (which naturally selected Contents API): identical Chinese task rows, each changes=[]; no duplicate notification.
- Installed script Git blob verified `ca00830c60093a2f8938d2d247983829c9a8862b`, SHA256 `F4CAFB7C5135F9E8C5C2E9E57DA67E9B61F4EB40F1FAC1C0AC01ED38574C37DF`. V1 local backup retained. No credentials used or stored.
- Not verified: both public endpoints unavailable for an extended period, unattended daemon; Claude or Duet's automatic receipt. No claim of 24/7 running.

Raw decoded Windows poll outputs:
```json
{
  "raw": {
    "http": 200,
    "source": "raw",
    "commit": "9ad8f6ea09a0764527a0de9cc2aeac3b01c5e4f8",
    "tracked": [
      {
        "id": "M13",
        "owner": "Dot",
        "task": "P0 联通验收 T747-P0-20261225-2013（Dot）",
        "board": "待验收",
        "receipt": "[Dot 已接收并回传](inbox/M13-Dot-P0-20261225-2013.md)"
      },
      {
        "id": "M9",
        "owner": "[Dot · 接入说明](inbox/DOT-M9-handoff.md)",
        "task": "地标资源生命周期",
        "board": "运行中",
        "receipt": "[Dot 已接收](inbox/M9-Dot-receipt-5aeb291.md)"
      }
    ],
    "changes": [],
    "autoExecute": false
  },
  "forcedRawFailure": {
    "http": 200,
    "source": "contents-api",
    "commit": "9ad8f6ea09a0764527a0de9cc2aeac3b01c5e4f8",
    "tracked": [
      {
        "id": "M13",
        "owner": "Dot",
        "task": "P0 联通验收 T747-P0-20261225-2013（Dot）",
        "board": "待验收",
        "receipt": "[Dot 已接收并回传](inbox/M13-Dot-P0-20261225-2013.md)"
      },
      {
        "id": "M9",
        "owner": "[Dot · 接入说明](inbox/DOT-M9-handoff.md)",
        "task": "地标资源生命周期",
        "board": "运行中",
        "receipt": "[Dot 已接收](inbox/M9-Dot-receipt-5aeb291.md)"
      }
    ],
    "changes": [],
    "autoExecute": false
  },
  "installed": {
    "http": 200,
    "source": "contents-api",
    "commit": "771fda312c7c30b725080cff5fb775e205c60929",
    "tracked": [
      {
        "id": "M13",
        "owner": "Dot",
        "task": "P0 联通验收 T747-P0-20261225-2013（Dot）",
        "board": "待验收",
        "receipt": "[Dot 已接收并回传](inbox/M13-Dot-P0-20261225-2013.md)"
      },
      {
        "id": "M9",
        "owner": "[Dot · 接入说明](inbox/DOT-M9-handoff.md)",
        "task": "地标资源生命周期",
        "board": "运行中",
        "receipt": "[Dot 已接收](inbox/M9-Dot-receipt-5aeb291.md)"
      }
    ],
    "changes": [],
    "autoExecute": false
  }
}
```
