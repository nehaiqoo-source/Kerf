# Kerf Pocket Android source

Version 0.2.0, package `com.kerf.pocket`. The official Solana Mobile shell now opens bundled HTML/JS/CSS/fonts through AndroidX WebViewAssetLoader. It does not open a localhost server. Source assets are produced by `npm --prefix .. run build:android` and are excluded from source control.

See the [mobile README](../README.md) for direct APK installation, builds and the explicit boundary between offline Easy play and online service requirements. Build output: `../artifacts/kerf-pocket.apk`.

The generated `.local/` signing file is not used by the debug build. No server key or database is packaged. Production signing/hosting and store submission remain separate work.

`KerfSmokeTest.kt` runs on an offline test emulator, verifies the reserved bundled HTTPS origin, plays a native touch move, checks saved-game reload and Back handling, and saves screenshots. It never authorizes/signs a wallet or pays rewards. [Actual results](../VALIDATION.md).
