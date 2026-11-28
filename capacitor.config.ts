import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sixfin.bagajbandi',
  appName: 'Bagaj Bandı',
  webDir: 'dist',
  backgroundColor: '#cfe6fb',
  ios: {
    contentInset: 'never',
    scrollEnabled: false,
    backgroundColor: '#cfe6fb',
  },
  plugins: {
    SplashScreen: { launchAutoHide: false, backgroundColor: '#cfe6fb', showSpinner: false },
    NativePurchases: { autoFinishTransactions: false },
  },
};

export default config;
