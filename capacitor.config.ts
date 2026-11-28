import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sixfin.bagajbandi',
  appName: 'Baggage Belt',
  webDir: 'dist',
  backgroundColor: '#0f1236',
  ios: {
    contentInset: 'never',
    scrollEnabled: false,
    backgroundColor: '#0f1236',
  },
  plugins: {
    SplashScreen: { launchAutoHide: false, backgroundColor: '#0f1236', showSpinner: false },
    NativePurchases: { autoFinishTransactions: false },
  },
};

export default config;
