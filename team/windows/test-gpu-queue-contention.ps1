# Independent Windows cross-process fixture. No real GPU or live queue operations.
$ErrorActionPreference='Stop'
$base=Join-Path $env:LOCALAPPDATA 'Tokyo747-TeamHub'
$production=Join-Path $base 'gpu-queue.ps1'
$liveState=Join-Path $base 'gpu-queue.json'
function Fingerprint($p){if(Test-Path -LiteralPath $p){(Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash}else{'absent'}}
$expected='2E3A70ED214717DCB75B6C9B8BC6E054781F125EAF914A6EDDCD0C2B54C0DDF9'
if((Fingerprint $production) -ne $expected){throw 'Unexpected source hash'}
$liveBefore=Fingerprint $liveState
$tag=[Guid]::NewGuid().ToString('N')
$dir=Join-Path $base ('queue-fixture-'+$tag)
if(Test-Path -LiteralPath $dir){throw 'Fixture already exists'}
[IO.Directory]::CreateDirectory($dir)|Out-Null
try {
  $source=[IO.File]::ReadAllText($production)
  $begin=$source.IndexOf('function Sample-Gpu {')
  $end=$source.IndexOf('# Public status',$begin)
  if($begin -lt 0 -or $end -le $begin){throw 'Sampling boundary not found'}
  $source=$source.Substring(0,$begin)+"function Sample-Gpu { return @(0,0,0) }"+[Environment]::NewLine+$source.Substring($end)
  $originalDir='$dir=Join-Path $env:LOCALAPPDATA ''Tokyo747-TeamHub'''
  $originalMutex='Local\Tokyo747-TeamHub-GPU-v1'
  if(!$source.Contains($originalDir) -or !$source.Contains($originalMutex)){throw 'Isolation substitutions missing'}
  $source=$source.Replace($originalDir,'$dir=$PSScriptRoot').Replace($originalMutex,('Local\Tokyo747-Fixture-'+$tag))
  if($source.Contains($originalDir) -or $source.Contains($originalMutex) -or $source.Contains('& nvidia-smi')){throw 'Unsafe fixture source'}
  $fixture=Join-Path $dir 'fixture.ps1'
  [IO.File]::WriteAllText($fixture,$source,[Text.UTF8Encoding]::new($false))
  function Race($phase,$action,$members,$ids) {
    $group=@(); $gate=Join-Path $dir ($phase+'-go')
    try {
      for($i=0;$i -lt $members.Count;$i++){
        $ready=Join-Path $dir ($phase+'-ready-'+$i)
        $j=Start-Job -ScriptBlock {
          param($script,$action,$member,$lease,$ready,$gate)
          $ErrorActionPreference='Stop'
          [IO.File]::WriteAllText($ready,'ready')
          $until=[DateTime]::UtcNow.AddSeconds(30)
          while(!(Test-Path -LiteralPath $gate)){if([DateTime]::UtcNow -gt $until){throw 'Start gate timeout'};Start-Sleep -Milliseconds 30}
          $output=& $script -Action $action -Member $member -LeaseId $lease
          [pscustomobject]@{worker=$PID;member=$member;result=($output|ConvertFrom-Json)}
        } -ArgumentList $fixture,$action,$members[$i],$ids[$i],$ready,$gate
        $group+= $j
      }
      $until=[DateTime]::UtcNow.AddSeconds(30)
      while(@(Get-ChildItem -LiteralPath $dir -Filter ($phase+'-ready-*') -File).Count -ne $members.Count){
        if([DateTime]::UtcNow -gt $until -or @($group|Where-Object State -eq 'Failed').Count){throw 'Worker startup failed'}
        Start-Sleep -Milliseconds 30
      }
      [IO.File]::WriteAllText($gate,'go')
      $null=Wait-Job -Job $group -Timeout 30
      if(@($group|Where-Object State -ne 'Completed').Count){throw 'Worker incomplete'}
      $results=@($group|Receive-Job -ErrorAction Stop)
      if($results.Count -ne $members.Count -or @($results.worker|Sort-Object -Unique).Count -ne $members.Count){throw 'Expected independent processes'}
      return $results
    } finally {
      foreach($j in $group){if($j.State -in @('Running','NotStarted')){Stop-Job -Job $j};Remove-Job -Job $j -Force}
    }
  }
  $members=@('Duet','Muse99','Muse77','Dot')
  $request=@(Race 'request' 'Request' $members @('','','',''))
  $state=Get-Content -Raw -LiteralPath (Join-Path $dir 'gpu-queue.json')|ConvertFrom-Json
  if(@($request|Where-Object {$_.result.ok}).Count -ne 4 -or $state.pending.Count -ne 4 -or $state.pending[0].member -ne 'Duet' -or $state.pending[-1].member -ne 'Dot'){throw 'Concurrent request lost or order wrong'}
  $requestOrder=@($state.pending.member)
  $acquire=@(Race 'acquire' 'Acquire' $members @('','','',''))
  $granted=@($acquire|Where-Object {$_.result.ok})
  $state=Get-Content -Raw -LiteralPath (Join-Path $dir 'gpu-queue.json')|ConvertFrom-Json
  if($granted.Count -ne 1 -or $granted[0].member -ne 'Duet' -or $state.lease.member -ne 'Duet' -or $state.pending.Count -ne 3){throw 'Concurrent acquire violated exclusivity'}
  $lease=$state.lease.id
  $release=@(Race 'release' 'Release' @('Muse99','Duet') @($lease,$lease))
  $released=@($release|Where-Object {$_.result.ok})
  $state=Get-Content -Raw -LiteralPath (Join-Path $dir 'gpu-queue.json')|ConvertFrom-Json
  if($released.Count -ne 1 -or $released[0].member -ne 'Duet' -or $state.lease){throw 'Concurrent release violated owner check'}
  $next=@(Race 'next' 'Acquire' @('Muse99','Muse77','Dot') @('','',''))
  $grantedNext=@($next|Where-Object {$_.result.ok})
  if($grantedNext.Count -ne 1 -or $grantedNext[0].member -ne $requestOrder[1]){throw 'Next queue owner wrong'}
  $liveUnchanged=(Fingerprint $liveState) -ceq $liveBefore
  [pscustomobject]@{pass=$true;isolatedFixture=$true;realGpuExecuted=$false;simulatedGpuPercent=@(0,0,0);realQueueUnchanged=$liveUnchanged;requestWorkers=$request.Count;requestOrder=$requestOrder;acquireWorkers=$acquire.Count;grants=@($granted.member);denials=@($acquire|Where-Object {!$_.result.ok}|ForEach-Object {$_.member});releaseWorkers=$release.Count;releaseSuccess=@($released.member);nextAcquireWorkers=$next.Count;nextGrant=@($grantedNext.member)}|ConvertTo-Json -Depth 5
} finally {
  $resolved=(Resolve-Path -LiteralPath $dir).Path
  $baseResolved=(Resolve-Path -LiteralPath $base).Path
  if($resolved.StartsWith($baseResolved+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase) -and [IO.Path]::GetFileName($resolved) -eq ('queue-fixture-'+$tag)){
    Remove-Item -LiteralPath $resolved -Recurse -Force
  }else{throw 'Fixture cleanup target not verified'}
}
