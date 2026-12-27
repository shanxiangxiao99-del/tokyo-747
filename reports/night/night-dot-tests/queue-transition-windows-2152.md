# Windows independent queue boundary replay

Date: Dec 26, 2026, evening Pacific. Scope: synthetic ordinary task table, no actual task dispatch, no production listener deployment, no cursor modification. Existing V6 candidate functions were extracted verbatim from `3196a5b1370f71f407da0742c23e4ad158baee9e` (blob `e355723e3be496185dbb9278c7e3c52e12988606`) from `function Parse-Queue` up to `if($Action -eq 'SelfTest')`. The Node candidate is `c12084c3eb8b7a27284655ad5e3307d978055a8c` (blob `4aa923ca566b614cfb1804474763919163c75318`), its selfTest executed with an equivalent synthetic table (M1–M19, M9/M13 owned by Dot, all other owners Other, task ordinary fixture, status queued, receipt none), built in memory. Both commands exit 0. No actual network or file writes during the tests. The V6 raw path accepts an injected HTTP 200 complete-row prefix, while the partial-row injection is properly rejected. This is now an actual Windows PowerShell function-level reproduction, not merely the prior JS mirror. A retained-cursor preview does not emit removal events or duplicate new events after recovery. No production incident implied; candidate remains read-only and uninstalled. GPU was busy (41–42% three samples); no GPU experiment was launched.

## Unmodified PowerShell output
```json
{
  "fixture": "synthetic 19 rows; no real queue or cursor",
  "powershell": "7.7.0",
  "fullRows": 19,
  "prefixRows": 4,
  "fullTracked": [
    "M13",
    "M9"
  ],
  "prefixTracked": [],
  "rawAccepted": "raw",
  "lost": [
    {
      "id": "M13",
      "kind": "removed-or-reassigned"
    },
    {
      "id": "M9",
      "kind": "removed-or-reassigned"
    }
  ],
  "restored": [
    {
      "id": "M13",
      "kind": "new"
    },
    {
      "id": "M9",
      "kind": "new"
    }
  ],
  "partialLineRejected": true,
  "network": false,
  "fileWrites": false,
  "autoExecute": false
}
```

## Unmodified Node output
```json
{
  "node": "v24.24.0",
  "fixture": "synthetic 19 rows; no network or writes",
  "pass": true,
  "tests": 18,
  "fullBlob": "ae31b3fb67cdaab0153af018006a7ef0f9bbc889",
  "prefixBlob": "429e5bd0a70a5d70f19fe31eeed0635c3cd4224b",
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
```
