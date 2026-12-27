# Dot 已归档证据独立复算（2026-12-27 2:42 PM PST）

固定读取自己的 7 组证据索引及其中 10 份原始文件。核对 GitHub 返回的固定 blob SHA，并从原始记录复算索引的计数、结果及负对照，不重新运行实验或游戏。

{
  "checkedAt": "2026-12-27 2:42 PM PST",
  "indexBlob": "f96bc13b239ca3aff709948fbc9d3e92f061d5ba",
  "metadataVerified": 10,
  "files": 10,
  "groups": [
    {
      "id": "generic-resource-suite",
      "pass": true,
      "checks": 43
    },
    {
      "id": "startup-request-cancellation",
      "pass": true,
      "runs": 2
    },
    {
      "id": "abstract-renderer-accounting",
      "pass": true,
      "checks": 7
    },
    {
      "id": "resource-timing-coverage",
      "pass": true,
      "runs": 2
    },
    {
      "id": "shared-resource-disposal",
      "pass": true,
      "runs": 2
    },
    {
      "id": "context-recovery",
      "pass": true,
      "runs": 2
    },
    {
      "id": "abstract-webgl-state-rollback",
      "pass": true,
      "rows": 20
    }
  ],
  "passed": 7,
  "total": 7,
  "scope": "Read-only reconciliation of stored results, no new experiments; no application performance or production acceptance claim."
}

结果：10/10 文件元数据匹配，7/7 组摘要与选定原始字段一致。不同证据等级不相加成总通过数；真实游戏整局性能、显存与视觉仍未检查。此次只进行报告质量复核，不修改正式游戏、main、任务队列或其他成员的工作。
