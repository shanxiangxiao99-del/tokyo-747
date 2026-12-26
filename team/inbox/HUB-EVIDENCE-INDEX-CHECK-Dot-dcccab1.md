# Dot 证据索引完整性校验（2026-12-26 上午11:41后，PST）

**环境**：独立 Dot 云电脑，Node v24.24.0。不是 Kevin 的 Windows，也不是实际游戏/显卡测试。只读取自己已有报告与公开固定证据路径，不执行证据中的内容、不运行游戏、不改 main。

**发现**：旧索引（blob `9ced4d88cb66b12415491ea71f9451b71d52cb51`）中11个独立引用，报告回执仅固定提交及路径，未记录 blob SHA；并非回执缺失。其余10个声明 SHA 与实际 GitHub Contents API 固定读取相同。本地将8个普通抽象浏览器 JSON 的实际字节用 Git blob SHA-1 算法重新计算；全部吻合。另3项仅凭官方响应的 SHA 和长度对账，未在本机重新哈希内容。

- [只读候选检查器](https://github.com/shanxiangxiao99-del/tokyo-747/blob/dcccab14a66e9b4e52608381fb36aa30aa6daa42/team/windows/candidates/evidence-index-check.cjs)，blob `67cfdad6be745643499f3a909663e92ac755a473`，不访问网络、不执行证据、输出错误和退出码。
- [已补齐自身回执 blob 的证据索引](https://github.com/shanxiangxiao99-del/tokyo-747/blob/49f2d6bcc9a743c6f826f1299e3da3c58b575303/team/results/RES-01-Dot.json)，blob `3423d1a125fdbef18a69b0ff7f329317b3317d63`，固定回读一致。仅新增 `reportReceipt.blob=ab19129e368951b3a6d087061205bcb2c8074ca8`，不改变原始测试记录或证据等级。
- CLI 自检18/18，通过缺失、错哈希、错误字节数、内容损坏、非规范 base64、未固定提交、路径遍历、重复记录、重复证据 ID、失败读取等人工反例。旧清单真实 exit=2，补齐后 exit=0；本地8个载荷哈希通过、3项仅元数据核对。此检查不证明性能或实际测试结果正确。

## 实际 CLI 输出（原样）

```json
{
  "pass": true,
  "tests": 18,
  "results": [
    {
      "name": "valid identical repeated reference",
      "expected": true,
      "actual": true,
      "passed": true
    },
    {
      "name": "missing observation",
      "expected": false,
      "actual": false,
      "passed": true
    },
    {
      "name": "wrong blob",
      "expected": false,
      "actual": false,
      "passed": true
    },
    {
      "name": "wrong bytes",
      "expected": false,
      "actual": false,
      "passed": true
    },
    {
      "name": "changed payload",
      "expected": false,
      "actual": false,
      "passed": true
    },
    {
      "name": "noncanonical base64",
      "expected": false,
      "actual": false,
      "passed": true
    },
    {
      "name": "missing receipt blob",
      "expected": false,
      "actual": false,
      "passed": true
    },
    {
      "name": "moving branch reference",
      "expected": false,
      "actual": false,
      "passed": true
    },
    {
      "name": "path traversal",
      "expected": false,
      "actual": false,
      "passed": true
    },
    {
      "name": "duplicate observation",
      "expected": false,
      "actual": false,
      "passed": true
    },
    {
      "name": "extra observation",
      "expected": false,
      "actual": false,
      "passed": true
    },
    {
      "name": "conflicting expected blob",
      "expected": false,
      "actual": false,
      "passed": true
    },
    {
      "name": "duplicate evidence id",
      "expected": false,
      "actual": false,
      "passed": true
    },
    {
      "name": "failed fetch",
      "expected": false,
      "actual": false,
      "passed": true
    },
    {
      "name": "metadata-only distinct from payload",
      "expected": true,
      "actual": true,
      "passed": true
    },
    {
      "name": "duplicate reference fills expected size",
      "expected": false,
      "actual": false,
      "passed": true
    },
    {
      "name": "invalid expected size",
      "expected": false,
      "actual": false,
      "passed": true
    },
    {
      "name": "invalid observation payload type",
      "expected": false,
      "actual": false,
      "passed": true
    }
  ]
}
{
  "pass": false,
  "uniqueReferences": 11,
  "uniqueObservations": 11,
  "verifiedPayloads": 8,
  "metadataOnly": 3,
  "errors": [
    {
      "code": "unsealed-reference",
      "id": "receipt"
    },
    {
      "code": "blob-mismatch",
      "id": "receipt"
    }
  ],
  "scope": "Integrity only; not test validity, correctness, or performance."
}
existing_exit=2
{
  "pass": true,
  "uniqueReferences": 11,
  "uniqueObservations": 11,
  "verifiedPayloads": 8,
  "metadataOnly": 3,
  "errors": [],
  "scope": "Integrity only; not test validity, correctness, or performance."
}
candidate_exit=0

```

## GitHub 固定读取观测（仅元数据；可由各固定路径重新读取）

```json
[
  {
    "commit": "bec678e27f5a9a3697499e2ee9d2773eb2993336",
    "path": "reports/night/Dot.md",
    "blob": "c31eb91125bf0064ec9ed4790b73c81fdd3d34b8",
    "bytes": 166164,
    "ok": true,
    "expectedBlob": "c31eb91125bf0064ec9ed4790b73c81fdd3d34b8",
    "payloadLocallyVerified": false
  },
  {
    "commit": "f2c21195a256ae1118b23e3277121071c366a20f",
    "path": "reports/night/night-dot-tests/night-dot-full-2138.txt",
    "blob": "d7230443823af32e09987e3bbab791ecc9556eb9",
    "bytes": 61432,
    "ok": true,
    "expectedBlob": "d7230443823af32e09987e3bbab791ecc9556eb9",
    "payloadLocallyVerified": false
  },
  {
    "commit": "f2c21195a256ae1118b23e3277121071c366a20f",
    "path": "reports/night/night-dot-tests/browser-startup-io-cancel-2106-first.json",
    "blob": "7a3614ac19e9711463ed69ad84139ddb5397701f",
    "bytes": 338,
    "ok": true,
    "expectedBlob": "7a3614ac19e9711463ed69ad84139ddb5397701f",
    "payloadLocallyVerified": true
  },
  {
    "commit": "f2c21195a256ae1118b23e3277121071c366a20f",
    "path": "reports/night/night-dot-tests/browser-startup-io-cancel-2106-reload.json",
    "blob": "7a3614ac19e9711463ed69ad84139ddb5397701f",
    "bytes": 338,
    "ok": true,
    "expectedBlob": "7a3614ac19e9711463ed69ad84139ddb5397701f",
    "payloadLocallyVerified": true
  },
  {
    "commit": "bec678e27f5a9a3697499e2ee9d2773eb2993336",
    "path": "reports/night/night-dot-tests/ordinary-frame-accounting-browser-0224.json",
    "blob": "e8b6f5638570b92c4beb875648c09443817eb644",
    "bytes": 10232,
    "ok": true,
    "expectedBlob": "e8b6f5638570b92c4beb875648c09443817eb644",
    "payloadLocallyVerified": true
  },
  {
    "commit": "bec678e27f5a9a3697499e2ee9d2773eb2993336",
    "path": "reports/night/night-dot-tests/ordinary-frame-accounting-v2-browser-0229.json",
    "blob": "ac8fc8dc9faf43f0ac7f7661bdcb846116d95bde",
    "bytes": 11477,
    "ok": true,
    "expectedBlob": "ac8fc8dc9faf43f0ac7f7661bdcb846116d95bde",
    "payloadLocallyVerified": true
  },
  {
    "commit": "bec678e27f5a9a3697499e2ee9d2773eb2993336",
    "path": "reports/night/night-dot-tests/startup-network-browser-0300.json",
    "blob": "56f747d872fcff1512c728f0c06ba3c7cd93b301",
    "bytes": 12707,
    "ok": true,
    "expectedBlob": "56f747d872fcff1512c728f0c06ba3c7cd93b301",
    "payloadLocallyVerified": true
  },
  {
    "commit": "bec678e27f5a9a3697499e2ee9d2773eb2993336",
    "path": "reports/night/night-dot-tests/shared-geometry-1733-first.json",
    "blob": "5af1d5c6010089eda8cd5b3be712b7af543b7623",
    "bytes": 1471,
    "ok": true,
    "expectedBlob": "5af1d5c6010089eda8cd5b3be712b7af543b7623",
    "payloadLocallyVerified": true
  },
  {
    "commit": "bec678e27f5a9a3697499e2ee9d2773eb2993336",
    "path": "reports/night/night-dot-tests/shared-geometry-1733-reload.json",
    "blob": "5af1d5c6010089eda8cd5b3be712b7af543b7623",
    "bytes": 1471,
    "ok": true,
    "expectedBlob": "5af1d5c6010089eda8cd5b3be712b7af543b7623",
    "payloadLocallyVerified": true
  },
  {
    "commit": "bec678e27f5a9a3697499e2ee9d2773eb2993336",
    "path": "reports/night/night-dot-tests/webgl-context-recovery-1928.json",
    "blob": "fdd440fd113e22a3b5b67678f82b501fbc53cdf9",
    "bytes": 895,
    "ok": true,
    "expectedBlob": "fdd440fd113e22a3b5b67678f82b501fbc53cdf9",
    "payloadLocallyVerified": true
  },
  {
    "commit": "961aaab299578c85e0fd75d7bdec0acb6fe43c0f",
    "path": "team/inbox/RES-01-Dot-bec678e27f5a9a3697499e2ee9d2773eb2993336.md",
    "blob": "ab19129e368951b3a6d087061205bcb2c8074ca8",
    "bytes": 933,
    "ok": true,
    "expectedBlob": null,
    "payloadLocallyVerified": false
  }
]
```

候选未安装为团队共享自动化，不更改他人的任务状态或权限。此项仅弥补报告的证据链缺口，供审核和未来复用。