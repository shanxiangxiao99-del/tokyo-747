# Small web server for the game. Needs nothing installed.
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = [IO.Path]::GetFullPath((Join-Path $here 'game'))
$port = 8747
while ($true) {
  try {
    $l = New-Object System.Net.HttpListener
    $l.Prefixes.Add("http://localhost:$port/")
    $l.Start()
    break
  } catch {
    $port++
    if ($port -gt 8767) { Write-Host 'No free port found.'; exit 1 }
  }
}
$types = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.json'='application/json; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.mp3'='audio/mpeg'; '.wav'='audio/wav'; '.png'='image/png'; '.jpg'='image/jpeg' }
Write-Host ''
Write-Host "  Tokyo 747 is running:  http://localhost:$port/"
Write-Host '  Keep this window open while you play. Close it to stop.'
Write-Host ''
Start-Process "http://localhost:$port/"
while ($l.IsListening) {
  $c = $l.GetContext()
  try {
    $p = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath).TrimStart('/')
    if ($p -eq '') { $p = 'index.html' }
    $f = [IO.Path]::GetFullPath((Join-Path $root $p))
    if ($f.StartsWith($root) -and [IO.File]::Exists($f)) {
      $b = [IO.File]::ReadAllBytes($f)
      $e = [IO.Path]::GetExtension($f).ToLower()
      if ($types.ContainsKey($e)) { $c.Response.ContentType = $types[$e] }
      $c.Response.Headers.Add('Cache-Control', 'no-store')
      $c.Response.ContentLength64 = $b.Length
      $c.Response.OutputStream.Write($b, 0, $b.Length)
    } else { $c.Response.StatusCode = 404 }
  } catch { } finally { try { $c.Response.Close() } catch { } }
}
