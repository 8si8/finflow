import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.finflow.app',
  appName: 'FinFlow',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // Remove this block for production builds
    // url: 'http://192.168.1.x:5173',   // ← uncomment & set your IP for live reload during dev
    // cleartext: true,
  },
  android: {
    buildOptions: {
      // keystorePath: 'release.keystore',  // set for signed release builds
      // keystoreAlias: 'finflow',
    },
  },
  plugins: {
    // Filesystem plugin for reading CSVs from device storage
    Filesystem: {},
  },
}

export default config
