$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
foreach ($action in 'start','stop') {
    foreach ($name in 'server','staging','both') {
        $bat = "$root\$action-$name.bat"
        if (!(Test-Path $bat) -or !(Select-String -Path $bat -SimpleMatch "server.ps1`" $action $name")) {
            throw "Missing or misrouted: $bat"
        }
    }
}
$helper = "$PSScriptRoot\server.ps1"
# Simulate listeners; no server, browser or build may be started here.
function Start-Process { throw 'Unexpected launch' }
function cargo { throw 'Unexpected build' }
function Get-NetTCPConnection { param($State) $global:listeners }
function Get-Process { param($Id) [pscustomobject]@{ Id=$Id; Path=$global:paths[$Id] } }
function Stop-Process { param($InputObject) $global:stopped += $InputObject.Id }
$global:paths = @{ 10='D:\EduNexa-releases\podium-username-20270101\production\edunexa.exe'; 11='D:\EduNexa-releases\podium-username-20270101\staging\edunexa.exe' }
$global:listeners = @([pscustomobject]@{LocalPort=3000;OwningProcess=10},[pscustomobject]@{LocalPort=3010;OwningProcess=11})
foreach ($name in 'server','staging','both') {
    $global:stopped = @()
    & $helper stop $name
    if (($global:stopped -join ',') -ne @{server='10';staging='11';both='10,11'}[$name]) { throw "Wrong stop: $name" }
}
$global:opened = @()
function Start-Process {
    param($FilePath)
    if ($FilePath -notmatch '^http://127\.0\.0\.1:(3000|3010)$') { throw 'Unexpected launch' }
    $global:opened += $FilePath
}
& $helper start both
if (($global:opened -join ',') -ne 'http://127.0.0.1:3000,http://127.0.0.1:3010') { throw 'Incorrect browser targets' }
$global:paths[10] = 'D:\other\edunexa.exe'
$global:stopped = @()
try { & $helper stop both } catch { if ($_ -notmatch '3000') { throw } }
if (($global:stopped -join ',') -ne '11') { throw 'Unsafe stop or skipped staging' }
$global:listeners = @()
$global:stopped = @()
& $helper stop both
if ($global:stopped.Count) { throw 'Stopped an absent server' }
'Launcher tests passed'