# Southside Mobile (Flutter)

1. Copy `../../logo.jpg` to `assets/logo.jpg` (or add your own).
2. Ensure Flutter SDK is installed.
3. `flutter pub get`
4. Point the app at your **Docker-published API** (port `3000` by default), e.g. `http://YOUR_LAN_IP:3000` or `--dart-define=API_BASE=http://...`. Android emulator → host often uses `http://10.0.2.2:3000`.

On first machine setup, if platform folders are missing, run in this directory:

```bash
flutter create . --org com.southsiderealtors
```
