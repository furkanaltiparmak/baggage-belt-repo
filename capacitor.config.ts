import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sixfin.bagajbandi',
  appName: 'Tug & Tag',
  webDir: 'dist',
  backgroundColor: '#181A2E',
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
