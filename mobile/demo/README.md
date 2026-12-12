# Kerf v0.4 full narrated walkthrough

This workflow records the actual Kotlin app on an Android emulator, then adds synthetic English narration and English chapter labels. It does not generate fake app screens or inject a game score. The source takes are edited and paced for a video under three minutes.

The walkthrough covers touch/arrow controls, Easy practice, local score/best, the CoinGecko market mission and provider/retrieval timestamps, native camera opening, pasted-mint evidence, devnet/mainnet selection, official Fake Wallet connection and message verification, an automated real Hard game, and a sponsored **actual devnet** token/NFT claim. Physical QR decoding and mainnet payouts are not demonstrated.

The opt-in recording test spends issuer **test SOL** and consumes one campaign claim slot for a fresh test wallet. Never target a personal phone. Do not rerun casually.

Tools: Android SDK/JDK, macOS `say` with the stock Samantha US English voice, Swift/AppKit for code-drawn English title cards, and FFmpeg for composition and audio normalization. No real person's voice is cloned. No third-party music is used.

1. `python3 mobile/demo/prepare-narration.py` writes local AIFF narration and stage metadata.
2. `swift mobile/demo/render-cards.swift /absolute/path/to/Kerf/mobile/artifacts/demo-v04-en` renders the chapter backgrounds.
3. Run the native test with explicit arguments:

```sh
JAVA_HOME=$(/usr/libexec/java_home) \
ANDROID_HOME="$HOME/Library/Android/sdk" \
mobile/native/gradlew -p mobile/native :app:connectedDebugAndroidTest \
-Pandroid.testInstrumentationRunnerArguments.class=com.kerf.pocket.KerfDemoRecordingTest \
-Pandroid.testInstrumentationRunnerArguments.kerfRecordDemo=true
```

The default test suite skips this recording unless explicitly enabled. `kerfDemoFrom` can select a later chapter for a retake; retain earlier successful clips. This is ordinary editing across genuine live takes, not evidence of an uninterrupted recording.

4. Pull the completed `/sdcard/kerf-demo-{chapter}.mp4` files to `mobile/artifacts/demo-v04/{chapter}-raw.mp4`.
5. `python3 mobile/demo/compose-video.py --english` produces the MP4, English chapter-caption SRT and transcript. It normalizes audio and limits the final timeline to about 175 seconds. Existing rendered chapter files are reused; remove a chapter render after changing its source or narration.

Final artifact: `mobile/artifacts/kerf-v04-full-demo-english.mp4`.

Raw captures, intermediate audio and graphics are ignored by Git. The submitted video must still be uploaded by the operator to an accepted public-link host (YouTube, Loom or X). Publishing a GitHub asset does not submit the hackathon form.

The primary hackathon cut uses `narration.en.json` and `TRANSCRIPT.en.md`. The previous Hinglish source is retained for reference; `prepare-narration.py --hinglish` selects it explicitly. The English correction reuses the recorded gameplay and real devnet claim, so it consumes no additional campaign slots.
