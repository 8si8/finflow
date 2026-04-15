#!/usr/bin/env bash
# =============================================================================
# FinFlow — Android APK Builder
# Usage: ./build-android.sh [--skip-build] [--install]
# =============================================================================
set -e

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
CYAN='\033[0;36m'; BOLD='\033[1m'; NC='\033[0m'

log()  { echo -e "${CYAN}▶  $1${NC}"; }
ok()   { echo -e "${GREEN}✔  $1${NC}"; }
warn() { echo -e "${YELLOW}⚠  $1${NC}"; }
fail() { echo -e "${RED}✖  $1${NC}\n"; exit 1; }
sep()  { echo -e "${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"; }

SKIP_BUILD=false
AUTO_INSTALL=false
for arg in "$@"; do
  case $arg in
    --skip-build) SKIP_BUILD=true ;;
    --install)    AUTO_INSTALL=true ;;
  esac
done

sep
echo -e "${BOLD}    FinFlow  →  Android APK Builder${NC}"
sep; echo ""

# ── Prerequisites ─────────────────────────────────────────────────────────────
log "Checking prerequisites..."

command -v node >/dev/null 2>&1 || fail "Node.js not found — install from https://nodejs.org (v18+)"
NODE_VER=$(node -v | sed 's/v//' | cut -d. -f1)
[ "$NODE_VER" -ge 18 ] || fail "Node.js v18+ required (you have $(node -v))"
ok "Node.js $(node -v)"

command -v npm >/dev/null 2>&1 || fail "npm not found"
ok "npm $(npm -v)"

# Locate Java 17+
find_java() {
    local candidates=(
        "$JAVA_HOME/bin/java"
        "/Applications/Android Studio.app/Contents/jbr/Contents/Home/bin/java"
        "/Applications/Android Studio.app/Contents/jre/Contents/Home/bin/java"
        "$HOME/android-studio/jbr/bin/java"
        "/usr/lib/jvm/java-17-openjdk-amd64/bin/java"
    )
    for c in "${candidates[@]}"; do
        if [ -x "$c" ]; then echo "$c"; return 0; fi
    done
    command -v java >/dev/null 2>&1 && echo "$(command -v java)" || echo ""
}

JAVA_BIN=$(find_java)
if [ -z "$JAVA_BIN" ]; then
    warn "Java not found. Install Android Studio (includes JDK 17) or:"
    warn "  Mac:   brew install --cask android-studio"
    warn "  Linux: sudo apt install openjdk-17-jdk"
else
    JAVA_VER=$("$JAVA_BIN" -version 2>&1 | grep -oP '(?<=version ")[0-9]+' || echo "0")
    if [ "$JAVA_VER" -ge 17 ]; then
        ok "Java $JAVA_VER ($JAVA_BIN)"
        # Ensure JAVA_HOME is set for Gradle
        export JAVA_HOME="$(dirname "$(dirname "$JAVA_BIN")")"
    else
        warn "Java $JAVA_VER found — Java 17+ recommended. Gradle may fail."
    fi
fi

# Locate Android SDK
detect_sdk() {
    local candidates=(
        "$ANDROID_HOME"
        "$ANDROID_SDK_ROOT"
        "$HOME/Library/Android/sdk"
        "$HOME/Android/Sdk"
        "/opt/android-sdk"
    )
    for c in "${candidates[@]}"; do
        [ -d "$c" ] && echo "$c" && return 0
    done
    echo ""
}

SDK=$(detect_sdk)
if [ -n "$SDK" ]; then
    export ANDROID_HOME="$SDK"
    export ANDROID_SDK_ROOT="$SDK"
    export PATH="$PATH:$SDK/platform-tools:$SDK/tools/bin"
    ok "Android SDK: $SDK"

    # Write local.properties so Gradle can find the SDK
    if [ ! -f "android/local.properties" ]; then
        echo "sdk.dir=$SDK" > "android/local.properties"
        ok "Created android/local.properties"
    fi
else
    warn "Android SDK not found. Install Android Studio and set:"
    warn "  export ANDROID_HOME=\"\$HOME/Library/Android/sdk\"   # Mac"
    warn "  export ANDROID_HOME=\"\$HOME/Android/Sdk\"           # Linux"
    warn "Continuing — Gradle will report a clearer error if SDK is missing."
fi

echo ""

# ── Step 1: npm install ───────────────────────────────────────────────────────
sep; log "1/5  Installing npm dependencies..."; sep
npm install
ok "Dependencies installed"
echo ""

# ── Step 2: Build web app ─────────────────────────────────────────────────────
if [ "$SKIP_BUILD" = false ]; then
    sep; log "2/5  Building React web app → dist/..."; sep
    npm run build
    ok "Web build complete ($(du -sh dist 2>/dev/null | cut -f1))"
else
    ok "2/5  Skipping web build (--skip-build)"
fi
echo ""

# ── Step 3: Capacitor init ────────────────────────────────────────────────────
sep; log "3/5  Capacitor setup..."; sep

# Check if cap config already done
if [ ! -f "capacitor.config.json" ] && [ ! -f "capacitor.config.ts" ]; then
    npx cap init FinFlow com.finflow.app --web-dir dist
    ok "Capacitor initialised"
else
    ok "Capacitor already configured"
fi

# Add Android platform if not present (checks for MainActivity)
MAIN_ACTIVITY="android/app/src/main/java/com/finflow/app/MainActivity.java"
if [ ! -f "$MAIN_ACTIVITY" ]; then
    log "Adding Android platform via Capacitor..."
    npx cap add android
    ok "Android platform added"
else
    ok "Android platform already present"
fi
echo ""

# ── Step 4: Cap sync ──────────────────────────────────────────────────────────
sep; log "4/5  Syncing web build into Android project..."; sep
npx cap sync android
ok "Capacitor sync complete"
echo ""

# ── Step 5: Gradle build ──────────────────────────────────────────────────────
sep; log "5/5  Building APK with Gradle..."; sep
cd android
chmod +x gradlew 2>/dev/null || true
./gradlew assembleDebug --no-daemon --stacktrace 2>&1 | \
    grep -E "^(BUILD|FAILURE|ERROR|> Task|Exception|Caused)" | head -40 || true
# Re-run to capture exit code properly
./gradlew assembleDebug --no-daemon
BUILD_EXIT=$?
cd ..

if [ $BUILD_EXIT -ne 0 ]; then
    sep
    fail "Gradle build failed. Common fixes:
  • Java 17 not found → Install Android Studio (includes JDK 17)
  • ANDROID_HOME not set → export ANDROID_HOME=\$HOME/Library/Android/sdk
  • SDK 34 not installed → Android Studio → SDK Manager → API 34
  • Run again: ./build-android.sh"
fi

APK="android/app/build/outputs/apk/debug/app-debug.apk"
APK_SIZE=$(du -sh "$APK" 2>/dev/null | cut -f1 || echo "?")

sep
echo -e "${GREEN}${BOLD}"
echo "  ╔══════════════════════════════════════╗"
echo "  ║       BUILD SUCCESSFUL  ✔            ║"
echo "  ╚══════════════════════════════════════╝"
echo -e "${NC}"
echo -e "  APK:  ${BOLD}$APK${NC}  (${APK_SIZE})"
echo ""
echo -e "${BOLD}How to install on your phone:${NC}"
echo ""
echo -e "  ${CYAN}USB (fastest):${NC}"
echo "    1. Settings → About → tap Build Number 7×  (enables Developer Options)"
echo "    2. Settings → Developer Options → USB Debugging → ON"
echo "    3. Plug in phone, then run:"
echo -e "       ${BOLD}adb install $APK${NC}"
echo ""
echo -e "  ${CYAN}Wireless file transfer:${NC}"
echo "    Copy the APK to your phone (email / Drive / USB)"
echo "    Open it from Files app → tap Install"
echo "    (Allow 'Install unknown apps' if prompted)"
echo ""

# Auto-install if device connected
if command -v adb >/dev/null 2>&1; then
    DEVICES=$(adb devices 2>/dev/null | grep -c "device$" || true)
    if [ "$DEVICES" -gt 0 ] || [ "$AUTO_INSTALL" = true ]; then
        log "Android device detected — installing now..."
        if adb install -r "$APK"; then
            ok "Installed on device! Open FinFlow from your app drawer."
        else
            warn "Auto-install failed. Use one of the manual methods above."
        fi
    fi
fi
