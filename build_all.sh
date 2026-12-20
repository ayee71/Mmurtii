#!/usr/bin/env bash
# ==============================================================================
# SAI Ethio • SeeraAI All-in-One Termux Build & Environment Setup Script (v2.1)
#
# Usage:
#   ./build_all.sh            # fast rebuild (reuses node_modules & npm cache)
#   ./build_all.sh --clean    # full clean (removes node_modules, dist, caches)
#   ./build_all.sh --help     # show this help message
#
# Optional (non-interactive signing, Bubblewrap):
#   export BUBBLEWRAP_KEYSTORE_PASSWORD="..."
#   export BUBBLEWRAP_KEY_PASSWORD="..."
# ==============================================================================

set -Eeuo pipefail

CLEAN=0
for arg in "$@"; do
  case "$arg" in
    --clean) CLEAN=1 ;;
    -h|--help)
      sed -n '2,13p' "$0"
      exit 0
      ;;
    *)
      echo "❌ Unknown option: $arg (use --clean or --help)"
      exit 2
      ;;
  esac
done

# ------------------------------------------------------------------------------
# 0. Navigate to project root FIRST (so the log file lands in the project root)
# ------------------------------------------------------------------------------
SCRIPT_PATH="${BASH_SOURCE[0]:-$0}"
SCRIPT_DIR="$(cd "$(dirname "$SCRIPT_PATH")" && pwd -P)"
cd "$SCRIPT_DIR"

if [ ! -f "package.json" ]; then
  for dir in .. ../.. ../../..; do
    if [ -f "$dir/package.json" ]; then
      cd "$dir"
      break
    fi
  done
fi

if [ ! -f "package.json" ]; then
  echo "❌ ERROR: package.json not found! Please run this script from inside the project folder."
  exit 1
fi

PROJECT_ROOT="$(pwd -P)"

# Log all output to file and console (after cd, so the log lands in project root)
LOG_FILE="$PROJECT_ROOT/seeraai_build_all.log"
exec > >(tee -a "$LOG_FILE") 2>&1
trap 'echo "❌ ERROR: Script failed at line $LINENO (exit code $?). See log: $LOG_FILE"' ERR

echo "=================================================="
echo "🚀 SAI Ethio • SeeraAI Termux Build Started (v2.1)"
echo "Timestamp: $(date)"
echo "=================================================="
echo "📂 Working Directory: $PROJECT_ROOT"

# ------------------------------------------------------------------------------
# 1. Node.js and npm
# ------------------------------------------------------------------------------
echo "[1/6] Verifying Node.js and npm..."
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "❌ ERROR: Node.js or npm is missing. Install with: pkg install nodejs"
  exit 1
fi

NODE_VER="$(node -v)"
NODE_MAJOR="$(echo "$NODE_VER" | sed -E 's/^v([0-9]+).*/\1/')"
echo "Node version: $NODE_VER"
echo "npm version:  $(npm -v)"
if [ "$NODE_MAJOR" -lt 22 ]; then
  echo "⚠️  WARNING: package.json expects Node >= 22.12.0 (detected $NODE_VER)."
fi

# ------------------------------------------------------------------------------
# 2. Java (JDK 17+) — required by Bubblewrap / Gradle
# ------------------------------------------------------------------------------
echo "[2/6] Verifying Java (JDK 17+)..."
if ! command -v java >/dev/null 2>&1; then
  echo "❌ ERROR: Java not found in PATH. Install with: pkg install openjdk-17"
  echo "   (Bubblewrap cannot build the APK/AAB without a JDK.)"
  exit 1
fi
java -version 2>&1

if ! command -v javac >/dev/null 2>&1 || ! command -v keytool >/dev/null 2>&1; then
  echo "⚠️  WARNING: 'javac' or 'keytool' not found in PATH (a full JDK is required by Bubblewrap/Gradle)."
  echo "   Install with: pkg install openjdk-17"
fi

if [ -z "${JAVA_HOME:-}" ]; then
  JAVA_BIN="$(command -v java)"
  if command -v readlink >/dev/null 2>&1; then
    RESOLVED_JAVA="$(readlink -f "$JAVA_BIN" 2>/dev/null || echo "$JAVA_BIN")"
  else
    RESOLVED_JAVA="$JAVA_BIN"
  fi
  JAVA_HOME="$(dirname "$(dirname "$RESOLVED_JAVA")")"
  export JAVA_HOME
  echo "ℹ️  JAVA_HOME was not set; using: $JAVA_HOME"
fi
echo "✅ Java check passed."

# ------------------------------------------------------------------------------
# 3. Clean (only with --clean; default keeps node_modules for a fast rebuild)
# ------------------------------------------------------------------------------
echo "[3/6] Cleaning build artifacts..."
rm -rf dist dist-distribution .vite
if [ "$CLEAN" -eq 1 ]; then
  echo "   --clean: removing node_modules and npm cache..."
  rm -rf node_modules
  npm cache clean --force
fi
echo "✅ Cleanup done."

# ------------------------------------------------------------------------------
# 4. Install dependencies (fast reuse on normal runs; reproducible npm ci on clean)
# ------------------------------------------------------------------------------
echo "[4/6] Installing dependencies..."
if [ "$CLEAN" -eq 1 ] || [ ! -d "node_modules" ]; then
  if [ -f "package-lock.json" ]; then
    npm ci || {
      echo "⚠️  'npm ci' failed (lockfile out of sync?). Falling back to 'npm install'..."
      npm install --no-audit --no-fund
    }
  else
    npm install --no-audit --no-fund
  fi
elif [ -f "package-lock.json" ] && [ -f "node_modules/.package-lock.json" ] && [ "node_modules/.package-lock.json" -nt "package-lock.json" ] && [ "node_modules/.package-lock.json" -nt "package.json" ]; then
  echo "ℹ️  node_modules is already up to date with package-lock.json (skipping reinstall; pass --clean to force)."
else
  npm install --prefer-offline --no-audit --no-fund
fi
echo "✅ Dependencies ready."

# ------------------------------------------------------------------------------
# 5. Build web distribution
# ------------------------------------------------------------------------------
echo "[5/6] Building production distribution..."
has_script() {
  node -e '
    const fs = require("fs");
    const pkg = JSON.parse(fs.readFileSync("./package.json", "utf8"));
    const s = pkg.scripts || {};
    process.exit(Object.prototype.hasOwnProperty.call(s, process.argv[1]) ? 0 : 1);
  ' "$1"
}

if has_script "build:distribution"; then
  npm run build:distribution
elif has_script "build"; then
  echo "ℹ️  'build:distribution' script not found. Running 'npm run build'..."
  npm run build
else
  echo "❌ ERROR: Neither 'build:distribution' nor 'build' exists in package.json scripts."
  exit 1
fi
echo "✅ Distribution build completed."

# ------------------------------------------------------------------------------
# 6. Validate twa-manifest.json & run Bubblewrap APK/AAB build
# ------------------------------------------------------------------------------
echo "[6/6] Validating twa-manifest.json and building TWA APK/AAB with Bubblewrap..."
if [ ! -f "twa-manifest.json" ]; then
  echo "❌ ERROR: twa-manifest.json is missing!"
  exit 1
fi

# Warn on common Bubblewrap manifest issues (relative URLs / missing keystore)
node -e '
  const fs = require("fs");
  const m = JSON.parse(fs.readFileSync("./twa-manifest.json", "utf8"));
  const warnings = [];
  if (typeof m.iconUrl !== "string" || !m.iconUrl.startsWith("https://")) {
    warnings.push(`iconUrl must be an absolute https:// PNG URL (found: ${JSON.stringify(m.iconUrl)})`);
  }
  if (typeof m.webManifestUrl !== "string" || !m.webManifestUrl.startsWith("https://")) {
    warnings.push(`webManifestUrl must be an absolute https:// URL (found: ${JSON.stringify(m.webManifestUrl)})`);
  }
  if (m.signingKey && m.signingKey.path && !fs.existsSync(m.signingKey.path)) {
    warnings.push(`signingKey.path not found on disk: ${m.signingKey.path}`);
  }
  if (warnings.length) {
    console.log("⚠️  twa-manifest.json warnings:");
    for (const w of warnings) console.log("   - " + w);
  }
'

if command -v bubblewrap >/dev/null 2>&1; then
  BUBBLEWRAP=(bubblewrap)
else
  echo "⚠️  Bubblewrap CLI not found globally. Running via npx..."
  BUBBLEWRAP=(npx --yes @bubblewrap/cli)
fi

if [ -z "${BUBBLEWRAP_KEYSTORE_PASSWORD:-}" ] || [ -z "${BUBBLEWRAP_KEY_PASSWORD:-}" ]; then
  echo "ℹ️  Keystore passwords not set in environment; Bubblewrap may prompt for them."
fi

# Support both `bubblewrap build` (reads ./twa-manifest.json) and --manifest fallback
if "${BUBBLEWRAP[@]}" build --help 2>/dev/null | grep -q -- '--manifest'; then
  "${BUBBLEWRAP[@]}" build --manifest=twa-manifest.json
else
  "${BUBBLEWRAP[@]}" build
fi
echo "✅ Bubblewrap build completed."

# ------------------------------------------------------------------------------
# Result
# ------------------------------------------------------------------------------
echo "=================================================="
echo "🎉 SUCCESS: SeeraAI APK/AAB build completed successfully!"
echo "📦 Output files:"
found=0
shopt -s nullglob
for f in ./*.apk ./*.aab ./app/build/outputs/*/*/*.apk ./app/build/outputs/*/*/*.aab; do
  if [ -f "$f" ]; then
    echo "   - $f ($(du -h "$f" | cut -f1))"
    found=1
  fi
done
shopt -u nullglob
[ "$found" -eq 0 ] && echo "   (no .apk/.aab found in the usual locations — check the Bubblewrap output above)"
echo "📄 Detailed log saved to: $LOG_FILE"
echo "=================================================="
