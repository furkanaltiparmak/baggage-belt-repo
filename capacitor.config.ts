import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sixfin.bagajbandi',
  appName: 'Tug & Tag',
  webDir: 'dist',
  backgroundColor: '#181A2E',
  android: {
    // The bundle needs Chrome 80 (vite.config.ts build.target): an older WebView gets Capacitor's
    // "update your WebView" page instead of a white screen.
    minWebViewVersion: 80,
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
