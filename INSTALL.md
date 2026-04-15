# FinFlow — Complete Android Install Guide

Step-by-step from zip to app on your phone.

---

## What you need (install these first)

### 1. Node.js 18+
- Download from **https://nodejs.org** → click "LTS" → install
- Verify: open Terminal and type `node -v` — should show v18 or higher

### 2. Android Studio
- Download from **https://developer.android.com/studio**
- Install it (drag to Applications on Mac, run installer on Windows/Linux)
- First launch: complete the setup wizard — install the default Android SDK when prompted
- This gives you: JDK 17, Android SDK, adb, and everything Gradle needs

### 3. Set environment variables (one time)

**Mac — add to `~/.zshrc`:**
```bash
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$PATH:$ANDROID_HOME/platform-tools"
```

**Linux — add to `~/.bashrc`:**
```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$PATH:$ANDROID_HOME/platform-tools"
```

**Windows — in System Properties → Environment Variables:**
```
ANDROID_HOME = C:\Users\YOUR_NAME\AppData\Local\Android\Sdk
Add to Path: %ANDROID_HOME%\platform-tools
```

After editing, restart Terminal (or run `source ~/.zshrc`).

---

## Build the APK

```bash
# 1. Unzip
unzip finflow-android.zip
cd finflow

# 2. Run the build script — does everything automatically
./build-android.sh       # Mac / Linux
```

**Windows:**
```cmd
npm install
npm run build
npx cap init FinFlow com.finflow.app --web-dir dist
npx cap add android
npx cap sync android
cd android
gradlew.bat assembleDebug
```

The script will print progress like this:
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    FinFlow  →  Android APK Builder
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

▶  Checking prerequisites...
✔  Node.js v20.11.0
✔  Java 17
✔  Android SDK: /Users/you/Library/Android/sdk
✔  Created android/local.properties

1/5  Installing npm dependencies...
✔  Dependencies installed

2/5  Building React web app → dist/...
✔  Web build complete (2.1M)

3/5  Capacitor setup...
✔  Capacitor already configured
✔  Android platform already present

4/5  Syncing web build into Android project...
✔  Capacitor sync complete

5/5  Building APK with Gradle...

  ╔══════════════════════════════════════╗
  ║       BUILD SUCCESSFUL  ✔            ║
  ╚══════════════════════════════════════╝

  APK:  android/app/build/outputs/apk/debug/app-debug.apk  (8.2M)
```

First build takes 3–5 minutes (downloading Gradle + dependencies). Subsequent builds take ~30 seconds.

---

## Install on your phone

### Method A — USB cable (fastest, recommended)

**Step 1: Enable Developer Options on your phone**

```
Settings
  └── About phone
        └── tap "Build number" SEVEN times quickly
              → "You are now a developer!" toast appears
```

**Step 2: Enable USB Debugging**
```
Settings
  └── Developer options    ← now visible at bottom
        └── USB debugging  → toggle ON
```

**Step 3: Connect and install**
```bash
# Plug phone into computer via USB
# On phone: tap "Allow USB debugging" when prompted → tick "Always allow"

adb install android/app/build/outputs/apk/debug/app-debug.apk
```

You should see:
```
Performing Streamed Install
Success
```

FinFlow now appears in your app drawer. 🎉

---

### Method B — Transfer the APK file (no cable needed)

**Step 1: Get the APK onto your phone**

Any of these work:
- Email it to yourself as an attachment
- Upload to Google Drive → open Drive app on phone → tap the file
- Use a file transfer app like LocalSend (wireless, same WiFi)
- Connect via USB in file transfer mode and copy to Downloads

The APK is at:
```
android/app/build/outputs/apk/debug/app-debug.apk
```
Size: ~8–12 MB

**Step 2: Allow installing from unknown sources**

When you tap the APK on your phone, Android may ask permission:
```
Settings
  └── Apps
        └── Special app access
              └── Install unknown apps
                    └── [your file manager or browser]
                          └── Allow from this source → ON
```

Or it may just show a prompt — tap "Install".

**Step 3: Install**

Open the APK from your Downloads or Files app → tap "Install" → tap "Open".

---

## First launch

1. Tap "Explore with demo data" to see a pre-filled 6-month dashboard
2. Or tap "Import My CSV" to load your own bank transactions

### Importing your bank CSV on Android

1. Download your bank's CSV export to your phone's Downloads folder
   - Most banks: website → Statements → Export/Download → CSV
2. In FinFlow: tap **Import** (bottom nav)
3. Tap **Choose Files** → Android file picker opens
4. Navigate to Downloads → tap your CSV file
5. Map any columns if needed → Preview → Import

---

## Troubleshooting

### `adb: command not found`
Android Studio's platform-tools aren't in your PATH.
```bash
# Mac
export PATH="$PATH:$HOME/Library/Android/sdk/platform-tools"

# Linux
export PATH="$PATH:$HOME/Android/Sdk/platform-tools"
```
Add this line to your `~/.zshrc` or `~/.bashrc` permanently.

### `ANDROID_HOME not set` / `SDK location not found`
```bash
# Find where Android Studio installed the SDK:
# Mac:   ~/Library/Android/sdk
# Linux: ~/Android/Sdk
# Windows: C:\Users\NAME\AppData\Local\Android\Sdk

export ANDROID_HOME="$HOME/Library/Android/sdk"   # adjust path
```

### `Unsupported class file major version`
Your Java version is too old. Use Android Studio's bundled JDK:
```bash
# Mac
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"

# Linux
export JAVA_HOME="$HOME/android-studio/jbr"
```

### `INSTALL_FAILED_UPDATE_INCOMPATIBLE`
A different version of FinFlow is already installed. Uninstall it first:
```bash
adb uninstall com.finflow.app
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

### App opens to a blank white screen
The web build wasn't synced into Android. Run:
```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```

### `No devices found` (adb)
- Make sure USB Debugging is ON
- Unplug and replug the cable
- Try a different USB cable (data cable, not charge-only)
- On phone: check for "Allow USB debugging" prompt and tap Allow

### Gradle build hangs / times out
Gradle downloads dependencies on first run (~200 MB). Give it 5–10 minutes on a slow connection. If it truly hangs, press Ctrl+C and run again — it will resume from cache.

---

## Updating the app

After making changes to the React source:

```bash
npm run build              # rebuild web app
npx cap sync android       # copy to Android project
cd android
./gradlew assembleDebug    # rebuild APK
adb install -r android/app/build/outputs/apk/debug/app-debug.apk  # -r = replace
```

Or just re-run the build script:
```bash
./build-android.sh
```

---

## Live reload during development

For hot-reload on your phone while you code:

1. Find your computer's local IP:
   ```bash
   # Mac
   ipconfig getifaddr en0
   # Linux
   hostname -I | cut -d' ' -f1
   ```

2. Edit `capacitor.config.ts`:
   ```ts
   server: {
     androidScheme: 'https',
     url: 'http://192.168.1.42:5173',  // ← your IP
     cleartext: true,
   }
   ```

3. Run:
   ```bash
   npm run dev &          # start dev server
   npx cap sync android   # sync config
   # Open Android Studio → Run → or: adb shell am start com.finflow.app/.MainActivity
   ```

4. App on phone now loads live from your dev server with instant hot reload.
   **Remember to remove `url:` from capacitor.config.ts before building for production.**

---

## Building a signed release APK

The debug APK works perfectly for personal use. If you ever want to share it or submit to Google Play:

```bash
# Generate a signing key (one time — keep this file safe!)
keytool -genkey -v \
  -keystore finflow-release.keystore \
  -alias finflow \
  -keyalg RSA -keysize 2048 \
  -validity 36500 \
  -storepass YOUR_PASSWORD \
  -keypass YOUR_PASSWORD \
  -dname "CN=FinFlow, OU=Personal, O=Personal, L=City, S=State, C=GB"

# Build signed release APK
cd android
./gradlew assembleRelease \
  -Pandroid.injected.signing.store.file=../finflow-release.keystore \
  -Pandroid.injected.signing.store.password=YOUR_PASSWORD \
  -Pandroid.injected.signing.key.alias=finflow \
  -Pandroid.injected.signing.key.password=YOUR_PASSWORD

# APK at:
# android/app/build/outputs/apk/release/app-release.apk
```

Keep your `.keystore` file backed up — you need the same key to update the app in future.
