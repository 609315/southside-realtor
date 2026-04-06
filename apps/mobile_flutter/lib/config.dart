/// Use LAN IP or staging URL for physical device; 10.0.2.2 = Android emulator host.
const String apiBaseUrl = String.fromEnvironment(
  'API_BASE',
  defaultValue: 'http://10.0.2.2:3000',
);
