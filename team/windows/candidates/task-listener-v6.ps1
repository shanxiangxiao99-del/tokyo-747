param([ValidateSet('Poll','SelfTest')][string]$Action='Poll')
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
function Read-Queue($commit,[scriptblock]$rawRequest,[scriptblock]$apiRequest) {
  try {
    $raw=& $rawRequest $commit
    if($raw.StatusCode -ne 200){throw 'Raw queue read failed'}
    return [pscustomobject]@{source='raw';rows=@(Parse-Queue $raw.Content)}
  } catch {
    $rawError=$_.Exception.Message
    try {
      $file=& $apiRequest $commit
      if($file.type -ne 'file' -or $file.path -cne 'team/QUEUE.md' -or $file.encoding -ne 'base64' -or $file.sha -notmatch '^[0-9a-f]{40}$'){throw 'Unexpected Contents API response'}
      $bytes=[Convert]::FromBase64String($file.content)
      if($bytes.Length -ne $file.size){throw 'Contents API length mismatch'}
      if((Git-BlobSha $bytes) -cne $file.sha){throw 'Contents API blob mismatch'}
      $text=[Text.UTF8Encoding]::new($false,$true).GetString($bytes)
      return [pscustomobject]@{source='contents-api';rows=@(Parse-Queue $text);blob=$file.sha}
    } catch {throw "Both queue reads failed; cursor retained. Raw: $rawError; Contents API: $($_.Exception.Message)"}
  }
}
if($Action -eq 'SelfTest'){
  $a='|M9|[Dot / connection](inbox/x.md)|resources|running|unknown|'+[Environment]::NewLine+'|M4|Duet|performance|running|unknown|'
  $b='|M9|[Dot / connection](inbox/x.md)|resources|cancelled|unknown|'+[Environment]::NewLine+'|M13|Dot|test|done|received|'
  $old=@(Parse-Queue $a); $new=@(Parse-Queue $b); $d=@(Compare-QueueRows $old $new)
  if($old.Count -ne 1 -or $d.Count -ne 2 -or $d[0].kind -ne 'new' -or $d[1].kind -ne 'changed') {throw 'new/changed parsing failed'}
  $removed=@(Compare-QueueRows $old @(Parse-Queue '|M4|Duet|performance|running|unknown|'))
  if($removed.Count -ne 1 -or $removed[0].kind -ne 'removed-or-reassigned'){throw 'removed detection failed'}
  if(@(Compare-QueueRows $old $old).Count -ne 0){throw 'duplicate detection failed'}
  $bad=$false; try{$null=Parse-Queue 'bad input'}catch{$bad=$true};if(!$bad){throw 'invalid input accepted'}
  $fixture='|M9|Dot|resources|running|received|'
  $bytes=[Text.UTF8Encoding]::new($false).GetBytes($fixture)
  $api={param($c) [pscustomobject]@{type='file';path='team/QUEUE.md';encoding='base64';sha=(Git-BlobSha $bytes);size=$bytes.Length;content=[Convert]::ToBase64String($bytes)}}
  $raw={param($c) [pscustomobject]@{StatusCode=200;Content=$fixture}}
  $failure={param($c) throw 'simulated 503'}
  $one=Read-Queue ('b'*40) $raw $failure
  $two=Read-Queue ('b'*40) $failure $api
  if($one.source -ne 'raw' -or $two.source -ne 'contents-api' -or ($one.rows|ConvertTo-Json -Compress) -cne ($two.rows|ConvertTo-Json -Compress)){throw 'fallback mismatched raw'}
  $invalid={param($c) $f=& $api $c; $f.size++; $f}
  foreach($badApi in @($failure,$invalid)) {
    $rejected=$false
    try{$null=Read-Queue ('b'*40) $failure $badApi}catch{$rejected=$true}
    if(!$rejected){throw 'failed fallback accepted'}
  }
  $stable=@(Parse-Queue ('|M9|Dot|resources|running|received|'+[Environment]::NewLine+'|M13|Dot|sync|done|received|'))
  $spaced=@(Parse-Queue ('| M9 | Dot | resources | running | received |'+[Environment]::NewLine+'| M13 | Dot | sync | done | received |'))
  if(@(Compare-QueueRows $stable $spaced).Count -ne 0){throw 'Markdown whitespace changed task identity'}
  foreach($badLine in @('|M9|Dot|resources|running|','M9|Dot|resources|running|received|','|M9|Dot|resources| |received|','|M9|Dot|resources|running|received|extra|')){
    $rejected=$false
    try{$null=Parse-Queue ($badLine+[Environment]::NewLine+'|M13|Dot|sync|done|received|')}catch{$rejected=$true}
    if(!$rejected){throw 'Malformed task row was accepted'}
  }
  $badRaw={param($c) [pscustomobject]@{StatusCode=200;Content='|M9|Dot|resources|running|'+[Environment]::NewLine+'|M13|Dot|sync|done|received|'}}
  $badApi={param($c) $bytesBad=[Text.UTF8Encoding]::new($false).GetBytes((& $badRaw $c).Content); [pscustomobject]@{type='file';path='team/QUEUE.md';encoding='base64';sha=(Git-BlobSha $bytesBad);size=$bytesBad.Length;content=[Convert]::ToBase64String($bytesBad)}}
  if((Read-Queue ('b'*40) $badRaw $api).source -ne 'contents-api'){throw 'Malformed raw did not use valid API'}
  $rejected=$false
  try{$null=Read-Queue ('b'*40) $badRaw $badApi}catch{$rejected=$true}
  if(!$rejected){throw 'Both malformed sources accepted'}
  # Same-sized different status with stale metadata must not be accepted.
  $sameLength={param($c) $f=& $api $c; $altered=[Text.UTF8Encoding]::new($false).GetBytes($fixture.Replace('running','stopped')); $f.content=[Convert]::ToBase64String($altered); $f}
  $wrongSha={param($c) $f=& $api $c; $f.sha=('0'*40); $f}
  $badUtf8={param($c) $f=& $api $c; $altered=[byte[]]$bytes.Clone(); $altered[0]=255; $f.content=[Convert]::ToBase64String($altered); $f.sha=Git-BlobSha $altered; $f}
  foreach($bad in @($sameLength,$wrongSha,$badUtf8)){
    $rejected=$false
    try{$null=Read-Queue ('b'*40) $failure $bad}catch{$rejected=$true}
    if(!$rejected){throw 'Invalid fallback payload was accepted'}
  }
  if((Git-BlobSha ([Text.Encoding]::UTF8.GetBytes('')))-cne 'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391'){throw 'Incorrect Git blob hashing'}
  $bom=[string][char]0xFEFF+$fixture
  $bomBytes=[Text.UTF8Encoding]::new($false).GetBytes($bom)
  $bomRaw={param($c) [pscustomobject]@{StatusCode=200;Content=$bom}}
  $bomApi={param($c) [pscustomobject]@{type='file';path='team/QUEUE.md';encoding='base64';sha=(Git-BlobSha $bomBytes);size=$bomBytes.Length;content=[Convert]::ToBase64String($bomBytes)}}
  if((Read-Queue ('b'*40) $bomRaw $failure).rows[0].id -cne 'M9'){throw 'Raw leading BOM dropped first row'}
  if((Read-Queue ('b'*40) $failure $bomApi).rows[0].id -cne 'M9'){throw 'API leading BOM dropped first row'}
  $wrongCase={param($c) $f=& $api $c;$f.path='TEAM/QUEUE.md';$f}
  $rejected=$false
  try{$null=Read-Queue ('b'*40) $failure $wrongCase}catch{$rejected=$true}
  if(!$rejected){throw 'Incorrect API path case accepted'}
  $header='|ID|Owner|Task|Status|Receipt|'+[Environment]::NewLine+'|---|---|---|---|---|'
  foreach($badTable in @($header, ('|'+('X'*33)+'|Dot|resources|running|received|'+[Environment]::NewLine+'|M13|Dot|sync|done|received|'), ('|123|Dot|resources|running|received|'+[Environment]::NewLine+'|M13|Dot|sync|done|received|'), ('|M13|Dot|sync|done|received|'+[Environment]::NewLine+[char]0xFEFF+$fixture))){
    $rejected=$false
    try{$null=Parse-Queue $badTable}catch{$rejected=$true}
    if(!$rejected){throw 'Header-only or malformed table accepted'}
  }
  $withHeader=@(Parse-Queue ($header+[Environment]::NewLine+$fixture))
  if($withHeader.Count -ne 1 -or $withHeader[0].id -cne 'M9'){throw 'Valid English header rejected'}
  if(@(Parse-Queue '|M4|Duet|performance|running|unknown|').Count -ne 0){throw 'Legitimate empty Dot selection rejected'}
  [pscustomobject]@{pass=$true;checks=@('Dot-only','new','changed-status','removed-or-reassigned','unchanged','malformed-rejected','raw-preferred','api-fallback-equivalent','both-failed-rejected','api-length-rejected','markdown-whitespace-equivalent','partial-row-rejected','missing-leading-pipe-rejected','blank-field-rejected','extra-column-rejected','malformed-raw-fallback','both-malformed-rejected','same-length-changed-payload-rejected','wrong-blob-rejected','invalid-utf8-rejected','git-empty-blob-known-hash','raw-leading-bom-preserved','api-leading-bom-preserved','incorrect-api-path-case-rejected','header-only-rejected','oversize-id-rejected','digit-leading-id-rejected','mid-document-bom-rejected','valid-English-header','valid-other-owner-only');network=$false;fileWrites=$false}|ConvertTo-Json -Depth 6
  return
}
$dir=Join-Path $env:LOCALAPPDATA 'Tokyo747-TeamHub'
$path=Join-Path $dir 'dot-task-cursor.json'
$m=[Threading.Mutex]::new($false,'Local\Tokyo747-TeamHub-TaskListener-v1')
$held=$false
try {
  try{$held=$m.WaitOne(10000)}catch [Threading.AbandonedMutexException]{$held=$true}
  if(!$held){throw 'Cursor lock timed out'}
  $remote='https://github.com/shanxiangxiao99-del/tokyo-747.git'
  $ProgressPreference='SilentlyContinue'
  $ref=@(& git ls-remote $remote refs/heads/team-hub)
  if($LASTEXITCODE -ne 0 -or $ref.Count -ne 1 -or $ref[0] -notmatch '^([0-9a-f]{40})\s+refs/heads/team-hub$'){throw 'Cannot resolve team-hub; retry later'}
  $commit=$Matches[1]
  $read=Read-Queue $commit {
    param($c)
    $response=Invoke-WebRequest -UseBasicParsing -TimeoutSec 20 -Uri "https://raw.githubusercontent.com/shanxiangxiao99-del/tokyo-747/$c/team/QUEUE.md"
    [pscustomobject]@{StatusCode=$response.StatusCode;Content=[Text.UTF8Encoding]::new($false,$true).GetString($response.RawContentStream.ToArray())}
  } {
    param($c)
    Invoke-RestMethod -TimeoutSec 20 -Uri "https://api.github.com/repos/shanxiangxiao99-del/tokyo-747/contents/team/QUEUE.md?ref=$c" -Headers @{Accept='application/vnd.github+json'}
  }
  $rows=@($read.rows)
  
  $prior=if(Test-Path -LiteralPath $path){Get-Content -Raw -LiteralPath $path|ConvertFrom-Json}else{[pscustomobject]@{schema=1;commit=$null;rows=@()}}
  if($prior.schema -ne 1){throw 'Unknown cursor format'}
  $changes=@(Compare-QueueRows @($prior.rows) $rows)
  $next=[pscustomobject]@{schema=1;commit=$commit;rows=$rows}
  if($prior.commit -cne $commit -or $changes.Count -gt 0){
    [IO.Directory]::CreateDirectory($dir)|Out-Null
    $tmp=Join-Path $dir ('task-cursor-'+[Guid]::NewGuid().ToString('N')+'.tmp')
    $backup=$tmp+'.previous'
    try{
      [IO.File]::WriteAllText($tmp,($next|ConvertTo-Json -Depth 6),[Text.UTF8Encoding]::new($false))
      if(Test-Path -LiteralPath $path){[IO.File]::Replace($tmp,$path,$backup)}else{[IO.File]::Move($tmp,$path)}
    }finally{if(Test-Path -LiteralPath $tmp){Remove-Item -LiteralPath $tmp};if(Test-Path -LiteralPath $backup){Remove-Item -LiteralPath $backup}}
  }
  [pscustomobject]@{http=200;source=$read.source;commit=$commit;tracked=$rows;changes=$changes;autoExecute=$false}|ConvertTo-Json -Depth 8
}finally{if($held){$m.ReleaseMutex()};$m.Dispose()}
