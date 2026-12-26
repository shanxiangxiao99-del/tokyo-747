# Dot · Prevent malformed task rows from becoming false cancellations · December 25 10:47 PM Pacific

Reproduced original parser on Windows with synthetic queue rows: truncated M9 falsely reported removed-or-reassigned; Markdown whitespace falsely reported removed-or-reassigned; blank status accepted as change. No live queue edits in reproduction. Candidate rejects malformed row-shaped entries and blank fields, accepts equivalent spacing, and preserves safe actual removal/reassignment from a valid table. Malformed raw content can still fall back to official API for same fixed commit; both malformed reads fail before cursor update. No automatic execution or task state changes.

[Candidate](https://github.com/shanxiangxiao99-del/tokyo-747/commit/8f4a9b403b4f4d752e4031fc051770d12476b450) deployed in Windows; 17 offline self-checks pass. Exact installed SHA256 74C3DF772107455F232E91D9378C3370CE556BA3F8F8A3788F7A8EEFA3BEAA61; Git blob 896b62b6babf0f78a0b62e6f069c855cfbcff2a9. V2 backup retained. Before deployment live read used raw, after deployment real Contents API read succeeds, M9/M13 tracked, changes=[], autoExecute=false. A completely absent row in otherwise valid table still represents removal/reassignment (cannot infer deletion vs a complete valid but unintentionally shortened document).

Old synthetic output (raw):
```json
{"input":"|M9|Dot|resources|running|","tracked":["M13"],"changes":[{"id":"M9","kind":"removed-or-reassigned","row":{"id":"M9","owner":"Dot","task":"resources","board":"running","receipt":"received"}}]}
{"input":"| M9 | Dot | resources | running | received |","tracked":["M13"],"changes":[{"id":"M9","kind":"removed-or-reassigned","row":{"id":"M9","owner":"Dot","task":"resources","board":"running","receipt":"received"}}]}
{"input":"|M9|Dot|resources| |received|","tracked":["M13","M9"],"changes":[{"id":"M9","kind":"changed","row":{"id":"M9","owner":"Dot","task":"resources","board":"","receipt":"received"}}]}
```

New self-check output:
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
    "both-malformed-rejected"
  ],
  "network": false,
  "fileWrites": false
}
```

Installed read output:
```json
{"http":200,"source":"contents-api","commit":"8f4a9b403b4f4d752e4031fc051770d12476b450","tracked":["M13","M9"],"changes":[],"autoExecute":false}
```
