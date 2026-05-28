# Usage: .\scripts\kill-port.ps1 5000
param([int]$Port = 5000)

$connections = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if (-not $connections) {
  Write-Host "Port $Port is free."
  exit 0
}

$pids = $connections | Select-Object -ExpandProperty OwningProcess -Unique
foreach ($pid in $pids) {
  Write-Host "Stopping PID $pid on port $Port..."
  Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
}
Write-Host "Done. Port $Port should be free."
