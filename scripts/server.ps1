param(
    [ValidateSet('start','stop')][string]$Action,
    [ValidateSet('server','staging','both')][string]$Target,
    [switch]$CheckOnly
)
$ErrorActionPreference = 'Stop'
$app = Join-Path (Split-Path $PSScriptRoot) 'frontend\leptos-app'
# Update only after approval of a new production release.
$release = 'D:\EduNexa-releases\podium-username-20270101'
$approvedHash = '10096B0644FA80C85BA2568523646471B763479622124B85849F063FD869E438'

function Find-Server($port, $allowed) {
    $owners = @(Get-NetTCPConnection -State Listen | Where-Object LocalPort -eq $port |
        Select-Object -ExpandProperty OwningProcess -Unique)
    if (!$owners.Count) { return }
    if ($owners.Count -ne 1) { throw "Multiple listeners on $port. Leaving them alone." }
    $process = Get-Process -Id $owners[0]
    if ($process.Path -notin $allowed) { throw "Unknown application on port $port. Leaving it alone." }
    return $process
}

function Invoke-Server($name) {
    $stage = $name -eq 'staging'
    if ($stage) {
        $port = 3010
        $dir = $app
        $exe = "$app\target\release\edunexa.exe"
        $allowed = @($exe, "$release\staging\edunexa.exe")
        $assets = Join-Path (Split-Path $app) 'static\assets'
    } else {
        $port = 3000
        $dir = "$release\production"
        $exe = "$dir\edunexa.exe"
        $allowed = @($exe)
        $assets = "$dir\assets"
    }
    $url = "http://127.0.0.1:$port"
    $running = Find-Server $port $allowed
    if ($Action -eq 'stop') {
        if (!$running) { Write-Host "$port already stopped."; return }
        if ($CheckOnly) { Write-Host "$port would stop: $($running.Path)"; return }
        Stop-Process -InputObject $running -Force
        Write-Host "$port stop: $($running.Path)"
        return
    }

    if (!(Test-Path $assets -PathType Container)) { throw "Missing assets: $assets" }
    if ($stage) {
        $config = "$app\.env.staging"
        if (!(Test-Path $config)) { $config = 'D:\EduNexa-preview-1cbb013\frontend\leptos-app\.env.staging' }
        $lines = Get-Content -LiteralPath $config
        if (!($lines -match '^EDUNEXA_SUPABASE_URL=https://xdamlrvffgywbxwhacsv\.supabase\.co/?$') -or
            !($lines -match '^EDUNEXA_SUPABASE_PUBLISHABLE_KEY=\S+$')) {
            throw "Check the staging URL and publishable key in $config"
        }
    } else {
        if ((Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash -ne $approvedHash) {
            throw 'Production executable differs from the approved release.'
        }
        foreach ($item in 'Cargo.toml','target\site\pkg\edunexa.js','target\site\pkg\edunexa.wasm') {
            if (!(Test-Path "$dir\$item")) { throw "Incomplete production release: $item" }
        }
    }
    if ($CheckOnly) { Write-Host "$port validated: $exe"; return }
    if ($running) {
        Write-Host "$port already running. Stop it first to load a new build."
        Start-Process $url
        return
    }

    $env:LEPTOS_SITE_ADDR = "127.0.0.1:$port"
    $env:LEPTOS_OUTPUT_NAME = 'edunexa'
    $env:LEPTOS_SITE_ROOT = 'target/site'
    $env:EDUNEXA_STATIC_DIR = $assets
    $env:EDUNEXA_ENV = if ($stage) { 'staging' } else { 'production' }
    $env:EDUNEXA_ENV_FILE = if ($stage) { $config } else { $null }
    $env:EDUNEXA_SUPABASE_URL = $null
    $env:EDUNEXA_SUPABASE_PROJECT_REF = $null
    $env:EDUNEXA_SUPABASE_PUBLISHABLE_KEY = $null
    if ($stage) {
        $free = (Get-PSDrive -Name D).Free
        if ($free -lt 15GB) { throw 'Staging build needs at least 15 GiB free on D:.' }
        if ($free -lt 20GB) { Write-Warning 'Under 20 GiB free on D:.' }
        Push-Location $app
        try {
            $env:CARGO_TARGET_DIR = "$app\target"
            cargo leptos build --release
            if ($LASTEXITCODE) { throw 'Staging build failed.' }
        } finally { Pop-Location }
    }
    $log = Join-Path $env:LOCALAPPDATA "EduNexa\$port"
    New-Item -ItemType Directory -Force -Path $log | Out-Null
    $child = Start-Process -FilePath $exe -WorkingDirectory $dir -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput "$log\out.log" -RedirectStandardError "$log\error.log"
    $deadline = (Get-Date).AddSeconds(30)
    while (!$child.HasExited -and (Get-Date) -lt $deadline) {
        Start-Sleep -Milliseconds 400
        if ((Find-Server $port $allowed).Id -eq $child.Id) {
            Start-Process $url
            return
        }
    }
    throw "Server on $port did not become ready. See $log\error.log"
}

$targets = if ($Target -eq 'both') { 'server','staging' } else { $Target }
$failures = foreach ($name in $targets) {
    try { Invoke-Server $name | Out-Host }
    catch { "$name`: $($_.Exception.Message)" }
}
if ($failures) { throw ($failures -join "`n") }