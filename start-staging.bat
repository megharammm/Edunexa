@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\server.ps1" start staging
if errorlevel 1 (
    pause
    exit /b 1
)
exit /b 0
