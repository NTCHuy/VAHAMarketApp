import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'vn.vahamarket.app',
  appName: 'VAHA Market',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    hostname: 'app.vahamarket.vn',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#FBFBFD',
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: '#090D16',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#FBFBFD',
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true,
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_vaha',
      iconColor: '#0071E3',
    },
  },
};

export default config;
