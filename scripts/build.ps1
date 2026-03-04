param(
  [switch]$DebugBuild
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Write-Info($m){ Write-Host "[build] $m" -ForegroundColor Cyan }
function Write-Warn($m){ Write-Host "[build] $m" -ForegroundColor Yellow }
function Die($m){ Write-Host "[build] $m" -ForegroundColor Red; exit 1 }

function Require-Cmd($name){
  if (-not (Get-Command $name -ErrorAction SilentlyContinue)) { Die "$name not found. Please install it." }
}

$ROOT = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $ROOT

Require-Cmd node
Require-Cmd npm
Require-Cmd rustc
Require-Cmd cargo

if (-not (Test-Path "node_modules")) {
  Write-Info "Installing JS deps (node_modules missing)…"
  if (Test-Path "package-lock.json") { npm ci } else { npm i }
}

$ico = "tauri/icons/icon.ico"
$icns = "tauri/icons/icon.icns"
if (-not (Test-Path $ico) -or -not (Test-Path $icns)) {
  if (Test-Path "public/icon.png") {
    Write-Info "Generating Tauri icons from public/icon.png…"
    npm run tauri:icon | Out-Null
  } else {
    Write-Warn "No public/icon.png found; using default Tauri icons."
  }
}

if ($DebugBuild.IsPresent) {
  Write-Info "Building DEBUG bundle…"
  $env:TAURI_DEBUG = "1"
} else {
  Write-Info "Building RELEASE bundle…"
  Remove-Item Env:TAURI_DEBUG -ErrorAction SilentlyContinue
}

npm run tauri:build -- $args
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ""
Write-Info "Bundles:"
Get-ChildItem -Recurse -Directory | Where-Object { $_.Name -eq "bundle" } | ForEach-Object {
  Write-Host " - $($_.FullName)"
}

Write-Host ""
Write-Info "Tips:"
Write-Host " • Windows: tauri/target/release/bundle/msi/"
Write-Host " • macOS:   tauri/target/release/bundle/dmg/"
Write-Host " • Linux:   tauri/target/release/bundle/(appimage|deb|rpm)/"
