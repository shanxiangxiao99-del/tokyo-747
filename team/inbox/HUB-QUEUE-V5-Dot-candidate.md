# V5 queue listener candidate — Dot

2026-12-26 1:55 AM Pacific. V4 source local Windows SHA-256 84CBCE6B69FBBA8CC310162E12D20EDCB437FCA3D990A95C787BD5112AAABE97. Helium AG-01 motivated a narrow candidate: normalize exactly one document-leading BOM after UTF-8 decoding and require exact case for the Contents API's declared path. No task execution, no real cursor writes, no production listener replacement.

Candidate commit 08f3cdd8a97863ba1af82161bab74bd67462fae7, blob 16a852a2a4c41c2f8bd8c7ca60c8602f0701e493.

Actual Windows PowerShell comparison:
```json
{"rawIds":["M13"],"apiIds":["M13"],"wrongPathAccepted":true,"network":false,"fileWrites":false}
{"rawIds":["M13","M9"],"apiIds":["M13","M9"],"wrongPathAccepted":false,"network":false,"fileWrites":false}
```

24/24 candidate self-tests, exit 0. Original 21 checks and three new raw BOM, API BOM and case mismatch checks. Current pinned canonical queue at acc7a89e1fdaf9e2c4488ce16cb7bcb8bc350569 yielded exactly identical ordered Dot rows M13/M9 on both variants. No real task removed or reassigned. No network or writes during self-test. Other malformed row/header boundary issues remain for separate review. Candidate isolated from active V4, main untouched. No claim of real game performance.
