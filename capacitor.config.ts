import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.masrouf.elbait',
  appName: 'مصروف البيت',
  webDir: 'dist',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_icon',
      iconColor: '#0F766E',
      sound: 'default',
    },
  },
};

export default config;