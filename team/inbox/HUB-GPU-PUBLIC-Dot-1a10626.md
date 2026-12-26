# Dot · GPU cooperative reservation public snapshot (2026-12-25 10:03 PM Pacific)

Existing private Status includes a lease ID necessary to release a reservation. The new PublicStatus intentionally never outputs that ID, never changes reservations, never proves actual process ownership or GPU exclusivity, and uses a 90-second sample freshness window. Invalid/absent utilization samples are unknown, not idle. All original reservation behavior remains unchanged. No GPU workload, no game code, no main changes.

Candidate [1a10626](https://github.com/shanxiangxiao99-del/tokyo-747/commit/1a10626af05aef81227bce9df49ab4625e9fc68d) deployed on Windows, SHA256 2E3A70ED214717DCB75B6C9B8BC6E054781F125EAF914A6EDDCD0C2B54C0DDF9, installed Git blob 3826ea896b94e7c5ee06f3c46fe80555a411199f. Prior script retained for rollback. 17 checks passed (12 old + 5 new).

Two native read-only calls verified queue file hash unchanged, no reservation ID in output. Actual installed sample was 99,99,99, no advisory holder. This does not imply no other application is using the GPU. The read-only sample was mirrored in team/gpu-lock.json; after 90 seconds it is historical and the live status is unknown. No actual multiprocess contention or exclusive reservation grant tested.

Original decoded check results and snapshots:
```json
{
  "selfTest": {
    "pass": true,
    "checks": [
      "deduplicated",
      "priority-Duet",
      "non-head-denied",
      "busy-denied",
      "unknown-denied",
      "head-acquired",
      "second-holder-denied",
      "wrong-owner-denied",
      "wrong-id-denied",
      "owner-releases",
      "next-acquires",
      "cancel-does-not-release",
      "public-real-sample-shape",
      "public-advisory-not-exclusive",
      "public-id-redacted",
      "public-invalid-sample-unknown",
      "public-empty-unknown"
    ],
    "simulatedGpu": true,
    "fileWrites": false
  },
  "candidateNative": {
    "stateUnchanged": true,
    "snapshot": {
      "schema": 1,
      "source": "Windows cooperative reservation; actual three nvidia-smi samples",
      "sampledAt": "2026-12-26T06:02:56.1211283Z",
      "freshForSeconds": 90,
      "sampleAvailable": true,
      "gpuPercent": [
        99,
        99,
        99
      ],
      "holder": null,
      "acquiredAt": null,
      "waiting": [],
      "advisory": true,
      "actualProcessOwner": null,
      "exclusiveVerified": false,
      "notes": "Only participating agents are represented. After 90 seconds GPU usage and live owner are unknown. Public snapshots do not grant reservations."
    }
  },
  "installed": {
    "schema": 1,
    "source": "Windows cooperative reservation; actual three nvidia-smi samples",
    "sampledAt": "2026-12-26T06:03:20.6998848Z",
    "freshForSeconds": 90,
    "sampleAvailable": true,
    "gpuPercent": [
      99,
      99,
      99
    ],
    "holder": null,
    "acquiredAt": null,
    "waiting": [],
    "advisory": true,
    "actualProcessOwner": null,
    "exclusiveVerified": false,
    "notes": "Only participating agents are represented. After 90 seconds GPU usage and live owner are unknown. Public snapshots do not grant reservations."
  }
}
```
