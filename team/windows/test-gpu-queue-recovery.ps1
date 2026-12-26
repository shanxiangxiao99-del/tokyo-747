# Isolated Windows process-exit fixture. Run in ordinary Windows PowerShell with the installed TeamHub script; no real GPU work or live queue changes.
$ErrorActionPreference='Stop'
$base=Join-Path $env:LOCALAPPDATA 'Tokyo747-TeamHub'
$production=Join-Path $base 'gpu-queue.ps1'
$live=Join-Path $base 'gpu-queue.json'
function Fingerprint($p){if(Test-Path -LiteralPath $p){(Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash}else{'absent'}}
if((Fingerprint $production) -ne '2E3A70ED214717DCB75B6C9B8BC6E054781F125EAF914A6EDDCD0C2B54C0DDF9'){throw 'Source mismatch'}
$before=Fingerprint $live
$tag=[Guid]::NewGuid().ToString('N'); $dir=Join-Path $base ('queue-recovery-'+$tag)
$mutex='Local\Tokyo747-Recovery-'+$tag
$keeper=[Threading.Mutex]::new($false,$mutex)
$child=$null
[IO.Directory]::CreateDirectory($dir)|Out-Null
try {
  $source=[IO.File]::ReadAllText($production)
  $begin=$source.IndexOf('function Sample-Gpu {'); $end=$source.IndexOf('# Public status',$begin)
  if($begin -lt 0 -or $end -le $begin){throw 'Sampling boundary not found'}
  $source=$source.Substring(0,$begin)+"function Sample-Gpu { return @(0,0,0) }"+[Environment]::NewLine+$source.Substring($end)
  $oldDir='$dir=Join-Path $env:LOCALAPPDATA ''Tokyo747-TeamHub'''
  $oldMutex='Local\Tokyo747-TeamHub-GPU-v1'
  if(!$source.Contains($oldDir) -or !$source.Contains($oldMutex)){throw 'Isolation substitutions missing'}
  $source=$source.Replace($oldDir,'$dir=$PSScriptRoot').Replace($oldMutex,$mutex)
  $needle='catch [Threading.AbandonedMutexException] { $held=$true }'
  if(!$source.Contains($needle)){throw 'Recovery catch not found'}
  $source=$source.Replace($needle,'catch [Threading.AbandonedMutexException] { $held=$true; [IO.File]::WriteAllText((Join-Path $PSScriptRoot ''abandoned-seen''),''yes'') }')
  if($source.Contains($oldDir) -or $source.Contains($oldMutex) -or $source.Contains('& nvidia-smi')){throw 'Unsafe fixture'}
  $fixture=Join-Path $dir 'fixture.ps1'; [IO.File]::WriteAllText($fixture,$source,[Text.UTF8Encoding]::new($false))
  $null=& $fixture -Action Request -Member Dot
  $statePath=Join-Path $dir 'gpu-queue.json'; $seed=Fingerprint $statePath
  $childCode='$m=[Threading.Mutex]::new($false,'''+$mutex+'''); if(!$m.WaitOne(10000)){exit 24}; [IO.File]::WriteAllText('''+(Join-Path $dir 'orphan.tmp')+''',''{truncated''); [IO.File]::WriteAllText('''+(Join-Path $dir 'child-acquired')+''',''yes''); [Environment]::Exit(23)'
  $encoded=[Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($childCode))
  $exe=(Get-Process -Id $PID).Path
  $child=Start-Process -FilePath $exe -ArgumentList @('-NoProfile','-NonInteractive','-EncodedCommand',$encoded) -WindowStyle Hidden -PassThru
  if(!$child.WaitForExit(20000)){throw 'Child did not exit on schedule'}
  if($child.ExitCode -ne 23 -or !(Test-Path -LiteralPath (Join-Path $dir 'child-acquired'))){throw 'Worker did not actually exit after acquisition'}
  $seedPreserved=(Fingerprint $statePath) -ceq $seed
  $r=(& $fixture -Action Acquire -Member Dot)|ConvertFrom-Json
  $abandoned=(Test-Path -LiteralPath (Join-Path $dir 'abandoned-seen'))
  if(!$seedPreserved -or !$abandoned -or !$r.ok -or $r.state.lease.member -ne 'Dot'){throw 'Recovery failed'}
  $lease=$r.state.lease.id
  $null=& $fixture -Action Request -Member Muse99
  $r2=(& $fixture -Action Acquire -Member Muse99)|ConvertFrom-Json
  $denied=(!$r2.ok -and $r2.reason -eq 'lease-held; never auto-reassign')
  $r3=(& $fixture -Action Release -Member Dot -LeaseId $lease)|ConvertFrom-Json
  $r4=(& $fixture -Action Acquire -Member Muse99)|ConvertFrom-Json
  $same=(Fingerprint $live) -ceq $before
  if(!$denied -or !$r3.ok -or !$r4.ok -or !$same){throw 'Conservative lease behavior failed'}
  [pscustomobject]@{pass=$true;actualWindowsProcessExit=$true;abandonedMutexObserved=$abandoned;beforeStatePreserved=$seedPreserved;orphanTempIgnored=(Test-Path -LiteralPath (Join-Path $dir 'orphan.tmp'));afterCrashAcquire=$r.ok;heldLeaseBlockedSecond=$denied;authorizedRelease=$r3.ok;nextAcquire=$r4.ok;productionQueueUnchanged=$same;realGpuExecuted=$false;simulatedGpuPercent=@(0,0,0)}|ConvertTo-Json -Compress
} finally {
  if($child){if(!$child.HasExited){$child.Kill();$child.WaitForExit()};$child.Dispose()}
  $keeper.Dispose()
  $resolved=(Resolve-Path -LiteralPath $dir).Path; $baseResolved=(Resolve-Path -LiteralPath $base).Path
  if($resolved.StartsWith($baseResolved+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase) -and [IO.Path]::GetFileName($resolved) -eq ('queue-recovery-'+$tag)){Remove-Item -LiteralPath $resolved -Recurse -Force}else{throw 'Cleanup target not verified'}
}