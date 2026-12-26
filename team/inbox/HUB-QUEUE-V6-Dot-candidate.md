# V6 task listener fail-closed candidate — Dot

2026-12-26 2:17 AM Pacific. Windows PowerShell isolated in-memory test; no cursor writes, network during fixtures, game changes, or production listener replacement. Based on V5 candidate 08f3cdd8a97863ba1af82161bab74bd67462fae7. V6 candidate 3196a5b1370f71f407da0742c23e4ad158baee9e, blob e355723e3be496185dbb9278c7e3c52e12988606.

A header-only table with the generic English five-column header was accepted as a valid empty task selection; a long ID, digit-leading ID and middle-of-document BOM row were silently skipped. These could make a truncated or malformed queue look like a reassignment. Actual canonical queue was not damaged.

Candidate recognizes the exact canonical and English headers plus valid five-column Markdown separators without counting them as records, rejects malformed row-shaped input, preserves legitimate other-owner-only queues. Conservative fail-closed behavior intentionally rejects unsupported row formats.

Actual old/new results (raw, after correcting a first attempt's test construction syntax; that attempt performed no writes):
```json
[{"case":"headerOnly","accepted":true,"count":0,"ids":[]},{"case":"longId","accepted":true,"count":1,"ids":["M13"]},{"case":"digitId","accepted":true,"count":1,"ids":["M13"]},{"case":"midBom","accepted":true,"count":1,"ids":["M13"]},{"case":"validEnglish","accepted":true,"count":2,"ids":["M13","M9"]},{"case":"otherOwner","accepted":true,"count":0,"ids":[]}]
[{"case":"headerOnly","accepted":false,"count":0,"ids":[]},{"case":"longId","accepted":false,"count":0,"ids":[]},{"case":"digitId","accepted":false,"count":0,"ids":[]},{"case":"midBom","accepted":false,"count":0,"ids":[]},{"case":"validEnglish","accepted":true,"count":2,"ids":["M13","M9"]},{"case":"otherOwner","accepted":true,"count":0,"ids":[]}]
```

30/30 Windows self-tests exit 0 (24 V5 plus 6). Fixed canonical team-hub queue at 7f195a4dbae4c2b22b7ebcba85e6c3f049eb3033:
```json
{"equal":true,"rows":["M13","M9"],"fileWrites":false}
```

Active installed V4 remains unchanged. This is a candidate for later acceptance, not a production fix or a security authentication claim. No actual task cancellation, GPU benchmark or full game performance claim.
