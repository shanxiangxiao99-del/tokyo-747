# Dot · Report handoff integrity verification · December 25 10:36 PM Pacific

Read-only checker [source](https://github.com/shanxiangxiao99-del/tokyo-747/blob/877069e3ec9f795911b43545508769fe3e9f595b/team/windows/verify-dot-sync.cjs) validates the Dot cursor, immutable source report, original and current inbox blobs, pinned report link and whether the latest branch report blob is synchronized. Fetches only declared project paths through GitHub's official public API, does not execute report text, does not use credentials or change game/queue. Fails closed on missing/malformed data or mismatches; a newer report is explicitly marked not yet synced. Not a claim that another AI read a report or that Muse pulled it in background.

7/7 synthetic checks pass, including changed inbox, missing link, wrong blob, unexpected cursor path, missing read and newer report. Native cloud Node and Windows Node both returned verified=true and latestReportSynced=true. Installed script SHA256 0EAF1AA4A0D37BEB90EC59F9024C055B9C2C0D9E5956BC873193EE2596C1C4A2, Git blob 958acfbcf187a3615e4ffce358c68614f83f1772 matches the repository exactly.

Cloud and Windows actual results (raw JSON values):
```json
{
  "cloud": {
    "verified": true,
    "hub": "32fde67e0a3788d6f4fe130ce7d953e6e780d7d6",
    "reportCommit": "f2c21195a256ae1118b23e3277121071c366a20f",
    "reportBlob": "13b027ea2f675e5fe6850e440a748fc3c2aec5ff",
    "inboxCommit": "7150e0400a6946d5dc206c213ba6940479fd01c4",
    "inboxBlob": "db9699bf1bdd24fbf139bd8079ae0e6967984585",
    "latestReportCommit": "f2c21195a256ae1118b23e3277121071c366a20f",
    "latestReportSynced": true,
    "readOnly": true
  },
  "windows": {
    "verified": true,
    "hub": "877069e3ec9f795911b43545508769fe3e9f595b",
    "reportCommit": "f2c21195a256ae1118b23e3277121071c366a20f",
    "reportBlob": "13b027ea2f675e5fe6850e440a748fc3c2aec5ff",
    "inboxCommit": "7150e0400a6946d5dc206c213ba6940479fd01c4",
    "inboxBlob": "db9699bf1bdd24fbf139bd8079ae0e6967984585",
    "latestReportCommit": "f2c21195a256ae1118b23e3277121071c366a20f",
    "latestReportSynced": true,
    "readOnly": true
  }
}
```

No extra cost, GPU workload, daemon or credentials. Public API rate limits still apply; use on report changes or requested verification, not constant polling.
