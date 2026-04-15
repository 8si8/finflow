# FinFlow — Personal Finance Dashboard + Android App

> Import bank CSVs, auto-categorise spending, track savings goals.
> Runs as a **web app** and as a **native Android APK** — all data stays on your device.

---

## Quick start

### Web app
```bash
unzip finflow.zip && cd finflow
npm install && npm run dev
# → http://localhost:5173
```

### Android APK — one command
```bash
unzip finflow.zip && cd finflow
./build-android.sh
# APK → android/app/build/outputs/apk/debug/app-debug.apk
```

---

## Android prerequisites

| Tool | Version | Download |
|------|---------|---------|
| Node.js | 18+ | [nodejs.org](https://nodejs.org) |
| Android Studio | Hedgehog+ | [developer.android.com/studio](https://developer.android.com/studio) |
| JDK 17 | bundled in Android Studio | via Android Studio |
| Android SDK | API 34 | via Android Studio → SDK Manager |

**Set your environment variables after installing Android Studio:**
```bash
# Mac
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$PATH:$ANDROID_HOME/platform-tools"

# Linux
export ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$PATH:$ANDROID_HOME/platform-tools"
```
Add those lines to your `~/.zshrc` or `~/.bashrc` so they persist.

---

## Build the APK

### Automated (recommended)
```bash
./build-android.sh
```
The script checks prerequisites, builds the web app, syncs Capacitor, and compiles the APK. If a phone is connected via USB with debugging enabled, it installs automatically.

### Manual
```bash
npm install
npm run build
npx cap init FinFlow com.finflow.app --web-dir dist   # first time only
npx cap add android                                    # first time only
npx cap sync android
cd android && ./gradlew assembleDebug
```

---

## Install on your phone

### Option A — USB (fastest)
1. Enable Developer Options: **Settings → About phone → tap Build Number 7×**
2. Enable **USB Debugging** in Developer Options
3. Connect phone, then:
```bash
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

### Option B — Transfer the file
1. Copy `android/app/build/outputs/apk/debug/app-debug.apk` to your phone
   (email, Google Drive, USB, LocalSend — any method works)
2. On phone: open the `.apk` file from Files/Downloads
3. If prompted: **Settings → Apps → Special app access → Install unknown apps → allow**
4. Tap Install — done

---

## Importing CSVs on Android

1. Download your bank CSV to your phone's Downloads folder
2. Open FinFlow → **Import** tab → **Choose Files**
3. Android file picker opens → select your CSV
4. Map columns if needed → Preview → Import

Supported: Monzo, Starling, Barclays, HSBC, Lloyds, NatWest, Chase UK, Revolut, Amex, Nationwide, and any standard CSV.

Sample CSVs for testing are bundled — download them from the Import screen.

---

## Updating after code changes

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

### Live reload during development
Edit `capacitor.config.ts` — uncomment and set `server.url` to your laptop's local IP:
```ts
server: {
  url: 'http://192.168.1.42:5173',
  cleartext: true,
}
```
Then `npm run dev` on your laptop, `npx cap sync android`, run the app on your phone — it loads live from your dev server with hot reload.

---

## Signing for distribution

The debug APK is fine for personal use. For a properly signed release APK:
```bash
keytool -genkey -v -keystore finflow.keystore -alias finflow -keyalg RSA -keysize 2048 -validity 10000

cd android
./gradlew assembleRelease \
  -Pandroid.injected.signing.store.file=../finflow.keystore \
  -Pandroid.injected.signing.store.password=YOUR_PASS \
  -Pandroid.injected.signing.key.alias=finflow \
  -Pandroid.injected.signing.key.password=YOUR_PASS
```
Release APK: `android/app/build/outputs/apk/release/app-release.apk`

---

## Project structure

```
finflow/
├── src/                     React/TypeScript source
│   ├── components/          Dashboard, Import, Transactions, Goals, Categories, Settings
│   ├── lib/                 CSV parser, analytics, categoriser, storage, platform utils
│   ├── store/               Zustand store (auto-persists to localStorage)
│   ├── data/                Default rules, categories, demo data generator
│   └── types/               All TypeScript interfaces
├── android/                 Capacitor Android project (Gradle)
│   └── app/src/main/
│       ├── AndroidManifest.xml
│       ├── java/.../MainActivity.java
│       └── res/             Icons (all densities), splash, styles, strings
├── public/                  Sample CSVs (Monzo, UK bank, credit card)
├── capacitor.config.ts      App ID, webDir, Android scheme
├── build-android.sh         One-command APK builder
├── vite.config.ts           base:'/' for Capacitor WebView
└── package.json             Includes @capacitor/core, android, filesystem, cli
```

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `ANDROID_HOME not set` | Set env var — see Prerequisites above |
| `SDK location not found` | Open Android Studio → SDK Manager → copy path → set `ANDROID_HOME` |
| `Unsupported class file major version` | Use Android Studio's bundled JDK: `export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"` |
| Blank white screen in app | `dist/` not synced — run `npx cap sync android` then rebuild |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | Uninstall the old version first: `adb uninstall com.finflow.app` |
| App crashes on open | Run `adb logcat | grep finflow` to see the error |

---

## Deploy as a web app (GitHub Pages)

```bash
git init && git add . && git commit -m "init"
git remote add origin https://github.com/YOUR_NAME/finflow.git
git push -u origin main
# Settings → Pages → Source: GitHub Actions → auto-deploys on push
```

---

## Tech stack

React 18 · TypeScript · Vite 5 · Capacitor 6 · Zustand · Recharts · Tailwind CSS · PapaParse · date-fns

MIT License
