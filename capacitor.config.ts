import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sixfin.bagajbandi',
  appName: 'Baggage Belt',
  webDir: 'dist',
  backgroundColor: '#161B26',
  ios: {
    contentInset: 'never',
    scrollEnabled: false,
    backgroundColor: '#161B26',
  },
  plugins: {
    SplashScreen: { launchAutoHide: false, backgroundColor: '#161B26', showSpinner: false },
    NativePurchases: { autoFinishTransactions: false },
  },
};

export default config;
