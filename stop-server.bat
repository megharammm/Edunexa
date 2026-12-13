@echo off
powershell -NoProfile -ExecutionPolicy Bypass -Command "$p = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1; if (-not $p) { Write-Host 'EduNexa server is not running.' } else { $proc = Get-Process -Id $p.OwningProcess -ErrorAction SilentlyContinue; if ($proc -and $proc.ProcessName -in @('edunexa','node')) { Stop-Process -Id $proc.Id -Force; Write-Host 'EduNexa server stopped.' } else { Write-Host ('Port 3000 is busy with ' + $proc.ProcessName + ', not touching it.') } }"
timeout /t 3 >nul 2>&1
