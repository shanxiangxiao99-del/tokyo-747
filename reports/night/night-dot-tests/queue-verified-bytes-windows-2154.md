# Independent Windows synthetic byte-integrity fixture

Windows PowerShell 7.7.0, Dec 26 evening Pacific. This is an offline, in-memory fixture and a candidate guard, not a running production listener. Uses the V6 candidate Parse-Queue and Git-BlobSha definitions (fixed commit `3196a5b1370f71f407da0742c23e4ad158baee9e`) and requires separately pinned expected bytes metadata before parsing. Actual run exit 0, 13/13. Full-row prefix with full expected metadata rejected, even if byte length is claimed to match the prefix; same length altered bytes rejected. If a newly authored shorter table has genuinely matching metadata it can be parsed, but transition approval must be separate (no automatic actions). No network or writes on Windows. The authoritative metadata source and live integration remain untested. GPU busy 99–100%, no GPU task.

## Reproducible code
```powershell
$ErrorActionPreference='Stop'
function Parse-Queue($text) {
  # Normalize a single document-leading UTF-8 BOM only after decoding.
  if ($text.Length -gt 0 -and $text[0] -eq [char]0xFEFF) { $text=$text.Substring(1) }
  $rows=@(); $seen=@{}
  if ($text -notmatch '\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|') { throw 'Queue is not a five-column table' }
  foreach ($rawLine in ($text -split '\r?\n')) {
    $line=$rawLine.Trim()
    # Recognize the canonical five-column header (and its exact English equivalent)
    # and Markdown delimiter, but do not count either as a task.
    if ($line -match '^\|\s*(?:卡号\s*\|\s*负责人\s*\|\s*任务\s*\|\s*看板状态\s*\|\s*接收|ID\s*\|\s*Owner\s*\|\s*Task\s*\|\s*Status\s*\|\s*Receipt)\s*\|$') { continue }
    if ($line -match '^\|\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*){4}\|$') { continue }
    if ($line -notmatch '^\|\s*([A-Za-z][A-Za-z0-9_-]{0,31})\s*\|([^|]+)\|([^|]+)\|([^|]+)\|([^|]+)\|$') {
      # A row-shaped parse failure must not look like a removed task.
      if($line -match '^(?:\uFEFF)*\|' -or $line -match '^[A-Za-z0-9_-]+\s*\|'){throw 'Malformed task row; previous cursor retained'}
      continue
    }
    $id=$Matches[1]; $owner=$Matches[2].Trim(); $task=$Matches[3].Trim(); $status=$Matches[4].Trim(); $receipt=$Matches[5].Trim()
    if(!$owner -or !$task -or !$status -or !$receipt){throw 'Empty task field; previous cursor retained'}
    if ($seen.ContainsKey($id)) { throw "Duplicate task ID: $id" }; $seen[$id]=$true
    if ($owner -match '^(?:\[)?Dot(?:\b|[\s·\]])' -or $owner -match '^(?:All|Everyone|全员|全体)(?:$|[\s·])') {
      $rows += [pscustomobject]@{id=$id;owner=$owner;task=$task;board=$status;receipt=$receipt}
    }
  }
  if ($seen.Count -eq 0) { throw 'No valid task rows; previous cursor retained' }
  return @($rows | Sort-Object id)
}
function Compare-QueueRows($old,$new) {
  $previous=@{}; $current=@{}; $changes=@()
  foreach($r in @($old)){ if($r){$previous[$r.id]=$r}}
  foreach($r in @($new)){ if($r){$current[$r.id]=$r}}
  foreach($id in @($current.Keys|Sort-Object)){
    $r=$current[$id]
    if(!$previous.ContainsKey($id)){$changes += [pscustomobject]@{id=$id;kind='new';row=$r}}
    elseif(($previous[$id]|ConvertTo-Json -Compress) -cne ($r|ConvertTo-Json -Compress)){$changes += [pscustomobject]@{id=$id;kind='changed';row=$r}}
  }
  foreach($id in @($previous.Keys|Sort-Object)){if(!$current.ContainsKey($id)){$changes += [pscustomobject]@{id=$id;kind='removed-or-reassigned';row=$previous[$id]}}}
  return $changes
}
# Match Git's content identifier before parsing API fallback. This checks
# accidental payload/metadata mismatch, not independent sender authenticity.
function Git-BlobSha([byte[]]$bytes) {
  $prefix=[Text.Encoding]::ASCII.GetBytes("blob $($bytes.Length)"+[char]0)
  $sha=[Security.Cryptography.SHA1]::Create()
  try { return [BitConverter]::ToString($sha.ComputeHash([byte[]]($prefix+$bytes))).Replace('-','').ToLowerInvariant() }
  finally { $sha.Dispose() }
}

# Read-only, supplied byte array and separately pinned metadata.
# Integrity checks do not establish authorization. No cursor changes or dispatch.
function Read-VerifiedQueueBytes([byte[]]$bytes,[string]$expectedBlob,[long]$expectedLength) {
  if($expectedBlob -cnotmatch '^[0-9a-f]{40}$'){throw 'Invalid expected blob'}
  if($expectedLength -lt 0 -or $bytes.LongLength -ne $expectedLength){throw 'Byte length mismatch'}
  if((Git-BlobSha $bytes) -cne $expectedBlob){throw 'Git blob mismatch'}
  $text=[Text.UTF8Encoding]::new($false,$true).GetString($bytes)
  [pscustomobject]@{blob=$expectedBlob;length=$bytes.LongLength;rows=@(Parse-Queue $text);autoExecute=$false}
}

$utf8=[Text.UTF8Encoding]::new($false,$true)
$full=("|Q1|Dot|ordinary fixture|queued|none|"+"`n"+"|Q2|Other|ordinary fixture|queued|none|"+"`n"+"|Q3|Dot|ordinary fixture|queued|none|"+"`n")
$prefix=("|Q1|Dot|ordinary fixture|queued|none|"+"`n")
$bytes=$utf8.GetBytes($full);$hash=Git-BlobSha $bytes;$prefixBytes=$utf8.GetBytes($prefix);$prefixHash=Git-BlobSha $prefixBytes
function C([string]$name,[byte[]]$b,[string]$h,[long]$n,[bool]$accept,[int]$count=0){
  $result=$null;$caught=$null
  try{$result=Read-VerifiedQueueBytes $b $h $n}catch{$caught=$_.Exception.Message}
  $actual=$null -ne $result
  if($actual -ne $accept -or ($actual -and ($result.rows.Count -ne $count -or $result.autoExecute -ne $false))){throw "Unexpected result: $name"}
  [pscustomobject]@{name=$name;accepted=$actual;rowCount=if($actual){$result.rows.Count}else{$null};error=$caught;pass=$true}
}
$altered=$utf8.GetBytes($full.Replace('queued','active'))
$broken=$utf8.GetBytes($prefix+'|Q2|Dot|incomplete|')
$invalid=[byte[]]$bytes.Clone();$invalid[0]=255
$bom=$utf8.GetBytes([string][char]0xFEFF+$full)
$unicode=$utf8.GetBytes($full.Replace('ordinary fixture','ordinary fixture '+[char]0x6D4B+[char]0x8BD5))
$empty=[byte[]]@()
$cases=@(
  (C 'exact full bytes' $bytes $hash $bytes.LongLength $true 2)
  (C 'complete row prefix versus full length' $prefixBytes $hash $bytes.LongLength $false)
  (C 'complete row prefix versus full blob despite claimed prefix length' $prefixBytes $hash $prefixBytes.LongLength $false)
  (C 'same length altered bytes' $altered $hash $bytes.LongLength $false)
  (C 'unmatched expected blob' $bytes ('0'*40) $bytes.LongLength $false)
  (C 'invalid expected blob format' $bytes 'abc' $bytes.LongLength $false)
  (C 'negative expected length' $bytes $hash -1 $false)
  (C 'valid blob of malformed partial table' $broken (Git-BlobSha $broken) $broken.LongLength $false)
  (C 'valid blob of invalid UTF8' $invalid (Git-BlobSha $invalid) $invalid.LongLength $false)
  (C 'leading BOM accounted in hash' $bom (Git-BlobSha $bom) $bom.LongLength $true 2)
  (C 'multibyte characters' $unicode (Git-BlobSha $unicode) $unicode.LongLength $true 2)
  (C 'empty valid blob not valid table' $empty (Git-BlobSha $empty) 0 $false)
  (C 'new separately pinned complete table parses, no dispatch' $prefixBytes $prefixHash $prefixBytes.LongLength $true 1)
)
[pscustomobject]@{scope='synthetic byte arrays; independently supplied metadata; no network, cursor, execution or file writes';powershell=$PSVersionTable.PSVersion.ToString();testCount=$cases.Count;pass=$true;fullBlob=$hash;prefixBlob=$prefixHash;results=$cases}|ConvertTo-Json -Depth 5

```

## Original output
```json
{
  "scope": "synthetic byte arrays; independently supplied metadata; no network, cursor, execution or file writes",
  "powershell": "7.7.0",
  "testCount": 13,
  "pass": true,
  "fullBlob": "253297b81bd9aeadd1e072a0642d5f2fdc04e8dd",
  "prefixBlob": "c2091ba849002b175c17d22e66956cd2cdb79318",
  "results": [
    {
      "name": "exact full bytes",
      "accepted": true,
      "rowCount": 2,
      "error": null,
      "pass": true
    },
    {
      "name": "complete row prefix versus full length",
      "accepted": false,
      "rowCount": null,
      "error": "Byte length mismatch",
      "pass": true
    },
    {
      "name": "complete row prefix versus full blob despite claimed prefix length",
      "accepted": false,
      "rowCount": null,
      "error": "Git blob mismatch",
      "pass": true
    },
    {
      "name": "same length altered bytes",
      "accepted": false,
      "rowCount": null,
      "error": "Git blob mismatch",
      "pass": true
    },
    {
      "name": "unmatched expected blob",
      "accepted": false,
      "rowCount": null,
      "error": "Git blob mismatch",
      "pass": true
    },
    {
      "name": "invalid expected blob format",
      "accepted": false,
      "rowCount": null,
      "error": "Invalid expected blob",
      "pass": true
    },
    {
      "name": "negative expected length",
      "accepted": false,
      "rowCount": null,
      "error": "Byte length mismatch",
      "pass": true
    },
    {
      "name": "valid blob of malformed partial table",
      "accepted": false,
      "rowCount": null,
      "error": "Malformed task row; previous cursor retained",
      "pass": true
    },
    {
      "name": "valid blob of invalid UTF8",
      "accepted": false,
      "rowCount": null,
      "error": "Exception calling \"GetString\" with \"1\" argument(s): \"Unable to translate bytes [FF] at index 0 from specified code page to Unicode.\"",
      "pass": true
    },
    {
      "name": "leading BOM accounted in hash",
      "accepted": true,
      "rowCount": 2,
      "error": null,
      "pass": true
    },
    {
      "name": "multibyte characters",
      "accepted": true,
      "rowCount": 2,
      "error": null,
      "pass": true
    },
    {
      "name": "empty valid blob not valid table",
      "accepted": false,
      "rowCount": null,
      "error": "Queue is not a five-column table",
      "pass": true
    },
    {
      "name": "new separately pinned complete table parses, no dispatch",
      "accepted": true,
      "rowCount": 1,
      "error": null,
      "pass": true
    }
  ]
}
```
