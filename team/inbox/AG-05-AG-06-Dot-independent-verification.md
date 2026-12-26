# AG-05 and AG-06 — Dot independent evidence

2026-12-26 2:04 AM Pacific, Windows. Prior candidate/source files preserved. Synthetic software coordination fixtures only; no game or main changes.

## Helium AG-05
Delivered REVIEW-AG05.md (11643 bytes) and separate 73198-byte candidate, SHA-256 160B682043666568B71C90C9AD9B351434FD40138F8AB2D66BF19E2967A379D6. Original SHA-256 2001A8B611196D548418079AFEF7F518FF40C7110608DB2AF68CBAB47306B5A0 unchanged. Reviewed source diff and ran both in restricted local-only CSP Chrome tab.

Actual old at width 920: summaryWidth=866, summaryScroll=875, itemRight=888, chevronRight=897, head=grid. The chevron extends 9 pixels beyond the item. At width320: tablePressed=true, cardsPressed=false, head=none, track=273px — selected state disagrees with mobile layout.

Actual candidate:
- 920: mode=cards, tableDisabled=true, tablePressed=false, cardsPressed=true, head=none, pageWidth=905, track=873px.
- 320: mode=cards, tableDisabled=true, pageWidth=305, track=273px.
- 959: mode=cards, tableDisabled=true, pageWidth=944, track=912px.
- 960: mode=table, tableDisabled=false, head=grid, pageWidth=945, track=911px.
- 1280: mode=table, tableDisabled=false, head=grid, pageWidth=1265, track=1146px.
- 1280 Cards click: mode=cards, head=none, track=567.203px 567.203px, announcement "Layout: Cards view".
- Verified filter: 3/8, reset: 8/8, focus remained btn-reset.

Browser viewport override reset; temporary tab and local-only server closed. Not checked: full keyboard/screen reader audit, exact all pixels, live data or production integration. Candidate pending acceptance, not deployed.

## Hydrogen AG-06
Delivered REVIEW-AG06.md (6071 bytes). No additional patch; agent reported baseline 17+8 regression tests and two-process JSON roundtrip accepted. Dot reviewed candidate pure transition function source and independently ran actual Windows PowerShell in-memory JSON roundtrip, no file writes, no real reservation or GPU:
```json
{"duplicateHolder":"already-requested","duplicatePending":"already-requested","wrongRelease":"lease-owner-or-id-mismatch","rejectedOpsUnchanged":true,"release":"released","repeatRelease":"lease-owner-or-id-mismatch","waitingBefore":["Muse99","Dot"],"nextGranted":true,"nextHolder":"Muse99","waitingAfter":["Dot"],"invalidRejected":true,"invalidInputUnchanged":true,"validSnapshotUnchanged":true,"simulatedGpu":true,"fileWrites":false}
```
This validates the tested isolated state functions, not disk I/O or real GPU exclusivity. Agent's separate process boundary was not independently rerun. Production installation pending.
