# AG-03 — Dot independent verification

2026-12-26, Windows Chrome. Helium delivered REVIEW-AG03.md and a 71,487-byte standalone synthetic QA dashboard prototype (SHA-256 `2001A8B611196D548418079AFEF7F518FF40C7110608DB2AF68CBAB47306B5A0`). No production connection.

Independent check: source had one DOM-only script, no external URLs or iframes; served locally with network-disabled CSP. Chrome displayed 8/8 labeled synthetic examples, counts 3 verified / 2 pending / 3 stale / 8 limitations. Click verified: 3/8, exactly EX-01, EX-05, EX-08. Reset: 8/8. Cards control changed accessibility selection from 0 to 1; screenshot confirmed the desktop status legend and color/pattern labels but did not independently establish final card layout. Local tab closed and temporary server stopped.

Helium's report states 30 contrast pairs checked; not independently recomputed. Mobile viewport, full keyboard audit, live data, production integration, actual performance: not checked. No game code or main changed. Candidate pending acceptance, not production approved.

Hydrogen AG-04 separately independently verified in the existing AG-04 report. Both agents produced tangible local reports; this is evidence of completed assignments, not perpetual live activity.
