set -Eeuo pipefail

info() { printf "\033[1;34m[build]\033[0m %s\n" "$*"; }
warn() { printf "\033[1;33m[build]\033[0m %s\n" "$*"; }
die()  { printf "\033[1;31m[build]\033[0m %s\n" "$*\n"; exit 1; }

ROOT="$(cd -- "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

MODE="release"
ARGS=()
for a in "$@"; do
  case "$a" in
    --debug) MODE="debug" ;;
    *) ARGS+=("$a") ;;
  esac
done

command -v node >/dev/null 2>&1 || die "Node.js not found. Install Node 18+."
command -v npm  >/dev/null 2>&1 || die "npm not found. Install Node 18+."
command -v rustc >/dev/null 2>&1 || die "rustc not found. Install Rust toolchain."
command -v cargo >/dev/null 2>&1 || die "cargo not found. Install Rust toolchain."

if [[ ! -d node_modules ]]; then
  info "Installing JS deps (node_modules missing)…"
  if [[ -f package-lock.json ]]; then npm ci; else npm i; fi
fi

if [[ ! -f tauri/icons/icon.ico || ! -f tauri/icons/icon.icns ]]; then
  if [[ -f public/icon.png ]]; then
    info "Generating Tauri icons from public/icon.png…"
    npm run tauri:icon >/dev/null 2>&1 || warn "Icon generation failed; continuing."
  else
    warn "No public/icon.png; using default Tauri icons."
  fi
fi

if [[ "$MODE" == "debug" ]]; then
  info "Building DEBUG bundle…"
  export TAURI_DEBUG=1
else
  info "Building RELEASE bundle…"
  export TAURI_DEBUG=
fi

npm run tauri:build -- "${ARGS[@]}"

echo
info "Bundles:"
if command -v find >/dev/null 2>&1; then
  find tauri/target -type d -name bundle -maxdepth 4 -print 2>/dev/null || true
fi
echo
info "Tip: On macOS, check 'tauri/target/release/bundle/dmg/'. On Windows, 'tauri/target/release/bundle/msi/'. On Linux, 'tauri/target/release/bundle/appimage|deb|rpm'."
