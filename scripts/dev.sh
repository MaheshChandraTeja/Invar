set -Eeuo pipefail

info() { printf "\033[1;34m[dev]\033[0m %s\n" "$*"; }
warn() { printf "\033[1;33m[dev]\033[0m %s\n" "$*"; }
die()  { printf "\033[1;31m[dev]\033[0m %s\n" "$*\n"; exit 1; }

version_ge() {
  local IFS=.
  local min=($1) cur=($2)
  for ((i=${#min[@]}; i<3; i++)); do min[i]=0; done
  for ((i=${#cur[@]}; i<3; i++)); do cur[i]=0; done
  for i in 0 1 2; do
    if ((10#${cur[i]} > 10#${min[i]})); then return 0; fi
    if ((10#${cur[i]} < 10#${min[i]})); then return 1; fi
  done
  return 0
}

ROOT="$(cd -- "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

command -v node >/dev/null 2>&1 || die "Node.js not found. Install Node 18+."
command -v npm  >/dev/null 2>&1 || die "npm not found. Install Node 18+."
command -v rustc >/dev/null 2>&1 || die "rustc not found. Install Rust toolchain."
command -v cargo >/dev/null 2>&1 || die "cargo not found. Install Rust toolchain."

NODE_CUR="$(node -v 2>/dev/null | tr -d 'v')"
version_ge "18.0.0" "$NODE_CUR" || die "Node >= 18 required. Found $NODE_CUR"


if [[ ! -d node_modules ]]; then
  info "Installing JS deps (node_modules missing)…"
  if [[ -f package-lock.json ]]; then npm ci; else npm i; fi
fi

if [[ ! -d tauri/target ]]; then
  warn "First run may compile Rust crates; this can take a bit."
fi

info "Starting Tauri dev (desktop window)…"
npm run tauri:dev -- "$@"
