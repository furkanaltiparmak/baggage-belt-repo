import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sixfin.bagajbandi',
  appName: 'Tug & Tag',
  webDir: 'dist',
  backgroundColor: '#181A2E',
  android: {
    // The bundle needs Chrome 80 (vite.config.ts build.target). Below it Capacitor only logs an error and opens
    // server.errorPath, when there is one.
    minWebViewVersion: 80,
  },
  server: {
    // public/webview-update.html (ES5, 16 languages): "update Android System WebView" with a Google Play link on
    // an old WebView; otherwise (a page that failed to load, either platform) "could not open, try again".
    errorPath: 'webview-update.html',
  },
  ios: {
    contentInset: 'never',
    scrollEnabled: false,
    backgroundColor: '#181A2E',
  },
  plugins: {
    SplashScreen: { launchAutoHide: false, backgroundColor: '#181A2E', showSpinner: false },
    NativePurchases: { autoFinishTransactions: false },
  },
};

export default config;
