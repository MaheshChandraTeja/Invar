Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Write-Info($m){ Write-Host "[dev] $m" -ForegroundColor Cyan }
function Write-Warn($m){ Write-Host "[dev] $m" -ForegroundColor Yellow }
function Die($m){ Write-Host "[dev] $m" -ForegroundColor Red; exit 1 }

function Require-Cmd($name){
  if (-not (Get-Command $name -ErrorAction SilentlyContinue)) { Die "$name not found. Please install it." }
}

$ROOT = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $ROOT

Require-Cmd node
Require-Cmd npm
Require-Cmd rustc
Require-Cmd cargo

$nodeVerStr = (& node -p "process.versions.node") -as [string]
if (-not $nodeVerStr) { Die "Could not determine Node.js version." }
try {
  $nodeVer = [Version]$nodeVerStr
} catch {
  $nodeVer = [Version]($nodeVerStr -replace '[^\d\.]','')
}
$minNode = [Version]"18.0.0"
if ($nodeVer -lt $minNode) { Die "Node >= 18 required. Found $nodeVerStr" }

if (-not (Test-Path "node_modules")) {
  Write-Info "Installing JS deps (node_modules missing)…"
  if (Test-Path "package-lock.json") { npm ci } else { npm i }
}

if (-not (Test-Path "tauri/target")) {
  Write-Warn "First run may compile Rust crates; this can take a bit."
}

Write-Info "Starting Tauri dev (desktop window)…"
npm run tauri:dev -- $args
exit $LASTEXITCODE
