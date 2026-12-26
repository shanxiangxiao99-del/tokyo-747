param(
  [ValidateSet('Status','Request','Acquire','Release','Cancel','ReadHub','PublicStatus','SelfTest')][string]$Action='Status',
  [ValidateSet('Duet','Muse99','Muse77','Dot')][string]$Member='Dot',
  [string]$LeaseId=''
)
$ErrorActionPreference='Stop'
$priority=@{Duet=0; Muse99=1; Muse77=1; Dot=2}
function Empty-State { [pscustomobject]@{schema=1; pending=@(); lease=$null} }
function Ordered($state) { @($state.pending | Sort-Object @{Expression={$priority[$_.member]}}, @{Expression={$_.requestedAt}}, @{Expression={$_.member}}) }
function Now-Utc { [DateTime]::UtcNow.ToString('o') }
function Result($ok,$reason,$state) { [pscustomobject]@{ok=$ok; reason=$reason; state=$state} }
function Transition($state,$action,$member,$leaseId,$samples) {
  if ($state.schema -ne 1) { throw 'Unknown queue format; do not overwrite' }
  if ($state.lease -and $state.lease.member -notin @('Duet','Muse99','Muse77','Dot')) { throw 'Invalid lease owner' }
  foreach ($p in @($state.pending)) { if ($p.member -notin @('Duet','Muse99','Muse77','Dot')) { throw 'Invalid pending member' } }
  switch ($action) {
    'Request' {
      if (($state.lease -and $state.lease.member -eq $member) -or @($state.pending | Where-Object member -eq $member).Count -gt 0) { return (Result $true 'already-requested' $state) }
      $state.pending=@($state.pending)+@([pscustomobject]@{member=$member; requestedAt=(Now-Utc)})
      $state.pending=@(Ordered $state)
      return (Result $true 'queued' $state)
    }
    'Cancel' {
      $state.pending=@($state.pending | Where-Object member -ne $member)
      return (Result $true 'pending-request-cancelled' $state)
    }
    'Acquire' {
      if ($state.lease) { return (Result $false 'lease-held; never auto-reassign' $state) }
      $ordered=@(Ordered $state)
      if ($ordered.Count -eq 0 -or $ordered[0].member -ne $member) { return (Result $false 'not-next-in-queue' $state) }
      if (@($samples).Count -ne 3 -or @($samples | Where-Object { $_ -isnot [int] -or $_ -lt 0 -or $_ -gt 10 }).Count -gt 0) { return (Result $false 'GPU-busy-or-unavailable' $state) }
      $state.lease=[pscustomobject]@{member=$member; id=[Guid]::NewGuid().ToString('N'); acquiredAt=(Now-Utc); samplePercent=@($samples)}
      $state.pending=@($state.pending | Where-Object member -ne $member)
      return (Result $true 'advisory-lease-granted' $state)
    }
    'Release' {
      if (!$state.lease -or $state.lease.member -ne $member -or !$leaseId -or $state.lease.id -cne $leaseId) { return (Result $false 'lease-owner-or-id-mismatch' $state) }
      $state.lease=$null
      return (Result $true 'released' $state)
    }
    default { return (Result $true 'status' $state) }
  }
}
function Sample-Gpu {
  $samples=@()
  for ($i=0; $i -lt 3; $i++) {
    try {
      $rows=@(& nvidia-smi --query-gpu=name,utilization.gpu --format=csv,noheader,nounits 2>$null | Where-Object { $_ -match 'RTX 4080' })
      if ($LASTEXITCODE -ne 0 -or $rows.Count -ne 1 -or $rows[0] -notmatch ',\s*(\d+)\s*$') { return @() }
      $samples+= [int]$Matches[1]
    } catch { return @() }
    if ($i -lt 2) { Start-Sleep -Milliseconds 500 }
  }
  return $samples
}
# Public status never exposes the ID needed to release a reservation.
function Public-Status($state,$samples,$sampledAt) {
  $valid=@($samples).Count -eq 3 -and @($samples | Where-Object { $_ -isnot [int] -or $_ -lt 0 -or $_ -gt 100 }).Count -eq 0
  [pscustomobject]@{
    schema=1; source='Windows cooperative reservation; actual three nvidia-smi samples'
    sampledAt=$sampledAt; freshForSeconds=90; sampleAvailable=$valid
    gpuPercent=@(if($valid){$samples})
    holder=$state.lease.member; acquiredAt=$state.lease.acquiredAt
    waiting=@($state.pending | ForEach-Object { $_.member })
    advisory=$true; actualProcessOwner=$null; exclusiveVerified=$false
    notes='Only participating agents are represented. After 90 seconds GPU usage and live owner are unknown. Public snapshots do not grant reservations.'
  }
}
function Assert-That($condition,$label) { if (!$condition) { throw "self-test failed: $label" }; $script:checks+= $label }
if ($Action -eq 'SelfTest') {
  $script:checks=@(); $s=Empty-State
  $null=Transition $s Request Dot '' @()
  $null=Transition $s Request Muse99 '' @()
  $null=Transition $s Request Duet '' @()
  $null=Transition $s Request Dot '' @()
  Assert-That (@($s.pending).Count -eq 3) 'deduplicated'
  Assert-That ($s.pending[0].member -eq 'Duet') 'priority-Duet'
  Assert-That (!(Transition $s Acquire Dot '' @(0,0,0)).ok) 'non-head-denied'
  Assert-That (!(Transition $s Acquire Duet '' @(0,99,0)).ok) 'busy-denied'
  Assert-That (!(Transition $s Acquire Duet '' @()).ok) 'unknown-denied'
  $r=Transition $s Acquire Duet '' @(0,5,10)
  Assert-That ($r.ok -and $s.lease.member -eq 'Duet') 'head-acquired'
  $id=$s.lease.id
  Assert-That (!(Transition $s Acquire Muse99 '' @(0,0,0)).ok) 'second-holder-denied'
  Assert-That (!(Transition $s Release Muse99 $id @()).ok) 'wrong-owner-denied'
  Assert-That (!(Transition $s Release Duet 'wrong' @()).ok) 'wrong-id-denied'
  Assert-That ((Transition $s Release Duet $id @()).ok -and !$s.lease) 'owner-releases'
  Assert-That ((Transition $s Acquire Muse99 '' @(0,0,0)).ok) 'next-acquires'
  $null=Transition $s Cancel Dot '' @()
  Assert-That (@($s.pending).Count -eq 0 -and $s.lease.member -eq 'Muse99') 'cancel-does-not-release'
  $stamp='2026-12-26T06:00:00.0000000Z'; $secret=$s.lease.id
  $pub=Public-Status $s @(99,50,80) $stamp
  Assert-That ($pub.sampleAvailable -and $pub.gpuPercent.Count -eq 3 -and $pub.sampledAt -eq $stamp -and $pub.freshForSeconds -eq 90) 'public-real-sample-shape'
  Assert-That ($pub.holder -eq 'Muse99' -and !$pub.exclusiveVerified -and !$pub.actualProcessOwner) 'public-advisory-not-exclusive'
  Assert-That (!($pub|ConvertTo-Json -Depth 6 -Compress).Contains($secret)) 'public-id-redacted'
  $invalid=Public-Status $s @(99,101,80) $stamp
  Assert-That (!$invalid.sampleAvailable -and @($invalid.gpuPercent).Count -eq 0) 'public-invalid-sample-unknown'
  $missing=Public-Status (Empty-State) @() $stamp
  Assert-That (!$missing.sampleAvailable -and !$missing.holder -and @($missing.waiting).Count -eq 0) 'public-empty-unknown'
  [pscustomobject]@{pass=$true; checks=$script:checks; simulatedGpu=$true; fileWrites=$false}|ConvertTo-Json -Depth 6
  return
}
if ($Action -eq 'ReadHub') {
  $base='https://raw.githubusercontent.com/shanxiangxiao99-del/tokyo-747/'
  $ProgressPreference='SilentlyContinue'
  $a=Invoke-WebRequest -UseBasicParsing -TimeoutSec 20 -Uri ($base+'main/TASKS.md')
  $b=Invoke-WebRequest -UseBasicParsing -TimeoutSec 20 -Uri ($base+'team-hub/team/README.md')
  [pscustomobject]@{tasksHttp=$a.StatusCode; hubHttp=$b.StatusCode; tasks=$a.Content; hub=$b.Content}|ConvertTo-Json -Depth 4
  return
}
$dir=Join-Path $env:LOCALAPPDATA 'Tokyo747-TeamHub'
$path=Join-Path $dir 'gpu-queue.json'
$m=[Threading.Mutex]::new($false,'Local\Tokyo747-TeamHub-GPU-v1')
$held=$false
try {
  try { $held=$m.WaitOne(10000) } catch [Threading.AbandonedMutexException] { $held=$true }
  if (!$held) { throw 'Queue lock timed out; retry later' }
  $state=if (Test-Path -LiteralPath $path) { Get-Content -Raw -LiteralPath $path | ConvertFrom-Json } else { Empty-State }
  $before=$state|ConvertTo-Json -Depth 6 -Compress
  $samples=if ($Action -in @('Status','Acquire','PublicStatus')) { @(Sample-Gpu) } else { @() }
  $r=Transition $state $Action $Member $LeaseId $samples
  if($Action -eq 'PublicStatus'){
    Public-Status $state $samples (Now-Utc)|ConvertTo-Json -Depth 6
    return
  }
  $after=$state|ConvertTo-Json -Depth 6 -Compress
  if ($before -cne $after) {
    [IO.Directory]::CreateDirectory($dir)|Out-Null
    $tmp=Join-Path $dir ('gpu-queue-'+[Guid]::NewGuid().ToString('N')+'.tmp')
    try {
      [IO.File]::WriteAllText($tmp,$after,[Text.UTF8Encoding]::new($false))
      if (Test-Path -LiteralPath $path) {
        $backup=$tmp+'.previous'
        try { [IO.File]::Replace($tmp,$path,$backup) } finally { if (Test-Path -LiteralPath $backup) { Remove-Item -LiteralPath $backup } }
      } else { [IO.File]::Move($tmp,$path) }
    } finally { if (Test-Path -LiteralPath $tmp) { Remove-Item -LiteralPath $tmp } }
  }
  $r|Add-Member -NotePropertyName gpuPercent -NotePropertyValue @($samples)
  $r|Add-Member -NotePropertyName advisory -NotePropertyValue $true
  $r|ConvertTo-Json -Depth 6
} finally { if ($held) { $m.ReleaseMutex() }; $m.Dispose() }
