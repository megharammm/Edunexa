@echo off
setlocal
cd /d "%~dp0frontend\leptos-app"

netstat -ano | findstr /R /C:":3000 .*LISTENING" >nul 2>&1
if not errorlevel 1 (
  start "" "http://127.0.0.1:3000"
  exit /b 0
)

echo Building EduNexa Rust server (incremental, usually seconds)...
cargo leptos build --release
if errorlevel 1 exit /b 1

set LEPTOS_OUTPUT_NAME=edunexa
set LEPTOS_SITE_ADDR=127.0.0.1:3000
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%~dp0frontend\leptos-app\target\release\edunexa.exe' -WorkingDirectory '%~dp0frontend\leptos-app' -WindowStyle Hidden -RedirectStandardOutput '%~dp0frontend\leptos-app\rust-server.log' -RedirectStandardError '%~dp0frontend\leptos-app\rust-server.err.log'"

powershell -NoProfile -ExecutionPolicy Bypass -Command "for ($i = 0; $i -lt 20; $i++) { try { Invoke-WebRequest -Uri 'http://127.0.0.1:3000' -UseBasicParsing -TimeoutSec 1 | Out-Null; exit 0 } catch { Start-Sleep -Milliseconds 250 } }"
start "" "http://127.0.0.1:3000"
exit /b 0
