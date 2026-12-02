# Amazon Appstore: Orrery Fire tablet

## Identity

| Field | Value |
|---|---|
| Package | `solar.orrery.android` |
| Version | `1.3.3 (789)` |
| Device family | Fire tablets only |
| Console state | No record as of 2026-11-29 |
| Direct-download state | 1.3.3 (789), the same signed file (November 26, 2026) |

The earlier signed 777 artifact did not explicitly require a touchscreen.
Build 778 introduced that filtering boundary; 779 preserved readable names
inside the two WebView toggle buttons after 778 exposed them as unnamed controls
on Android. Fire testing then showed that hardware Back left the app while the
controls panel was open. Build 780 routes Back through the web UI first and only
leaves the app when there is no dismissible in-app state. Build 781 fixes
overlapping controls and overflowing scale buttons at 200% system text. Its
60-minute Fire observation completed without crash or thermal escalation but
failed because graphics memory grew from 436 MB to 1.40 GB without settling.
Evidence tied to any predecessor cannot be reused; 781 must not be uploaded.

The September 5 investigation reproduced a tour scheduling feedback loop and
separated its timer lifetime from selection-dependent callbacks. See
`FIRE-GRAPHICS-INVESTIGATION.md` for the debug comparison. Signed build 782 contains
that fix without diagnostic flags. Its completed September 5 hour still failed
memory stability: PSS rose from 479,768 to 931,087 KB with no plateau. Keep 782
private; investigate residual graphics growth and cropped close-up labels before
a higher-code replacement earns fresh device and listing evidence.

Build 789 (1.3.3, November 26, 2026) is that replacement. It is the signed file
published as the direct download and on GitHub, built from `1c440a3` with the
tour rework, screen-space picking, narrow-screen framing and capped scene labels.
It passed the one-hour Fire observation: one process, awake and in the foreground
throughout, ten-minute mean PSS between 540 and 580 MB (782 climbed from 540 to
863 MB), no crash or ANR, thermal status 0. Details and what was not rerun are in
`AMAZON-DEVICE-EVIDENCE.md`. No Amazon record exists yet; creating one is the
owner's call.

## Build and verification

Before building, preserve existing native artifacts outside `dist/`: Vite clears
that directory during web assembly. Do not set `VITE_ORRERY_GRAPHICS_PROBE` for
a release; its fixed tour shuffle and route logs are diagnostic-only.

From the repository root, set `JAVA_HOME` to a JDK 17-21 installation and
`ANDROID_HOME` to an Android SDK installation with platform 36. Configure signing
with the ignored local properties file:

```sh
cp android/keystore.properties.example android/keystore.properties
# Fill in the keystore path and signing credentials locally.
pnpm android:release
```

The build also accepts `ORRERY_ANDROID_STORE_FILE`, `ORRERY_ANDROID_STORE_PASSWORD`,
`ORRERY_ANDROID_KEY_ALIAS`, and `ORRERY_ANDROID_KEY_PASSWORD` from the environment.
Without signing configuration it stages unsigned artifacts, which cannot be
uploaded. See the README for signing and artifact staging details.

The device recorders resolve ADB from `ANDROID_ADB` first, then the
`platform-tools` directory under `ANDROID_HOME` or `ANDROID_SDK_ROOT`, then `adb`
on `PATH`. Set `ANDROID_ADB` to override the executable location.

Before device testing, verify APK and AAB signatures and checksums, package
`solar.orrery.android`, version code 789, required touchscreen targeting, and
absence of Google Play Services.

Listing copy and asset provenance are tracked in
`android/amazon-listing/ASSET-MAP.md`.

## Physical Fire gate

Record the exact APK hash, certificate, tablet model, Fire OS version, and date.
Verify:

- cold launch and bundled scene without a network connection;
- planet textures, mobile star catalog, labels, and touch navigation;
- graceful live-data fallback for NASA, JPL, and NOAA sources;
- portrait/landscape reflow, Home/resume, sleep/wake, and Back;
- VoiceView focus and labels, large text, touch targets, and reduced motion;
- WebGL frame stability, memory, temperature, and battery behavior over a
  60-minute foreground session.

## Human console checkpoint

After a replacement candidate passes, create a standard tablet-only Amazon
record, upload the APK, inspect the generated supported-device list, complete
the listing/privacy/rating/reviewer fields, and submit. Repository tooling never
logs into Amazon.
