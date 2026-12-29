# Orrery

Orrery is an interactive astronomy visualization for the web, iOS, Android, and
WebXR headsets, from Earth to the Oort Cloud. It combines bundled catalogs and
live data with scaled distances and sizes.

**[orrery.solar](https://orrery.solar)**

[App Store](https://apps.apple.com/us/app/solar-orrery/id6768309076) ·
[Android download](https://dr.eamer.dev/downloads/apps/solar-orrery/) ·
[F-Droid](https://f-droid.org/packages/solar.orrery.android/)

---

## What's in it

- **41,487 stars** from the HYG Database down to magnitude 8, plotted by magnitude and B-V color index; screens 768 px wide or narrower load a 5,019-star naked-eye set instead
- **88 constellations** with stick figures from d3-celestial
- **8 planets + 3 dwarf planets** from JPL Keplerian elements (J2000, with secular rates for the planets)
- **30 moons** with real periods and directions on enlarged circular orbits; only Earth's Moon starts from its real place in its orbit
- **5,000 main-belt asteroids** from a synthetic model with Kirkwood gaps
- **95 comets** from the Minor Planet Center
- **113 meteor shower radiants** from the IAU Meteor Data Center
- **5 interstellar spacecraft** at their mid-2026 distances (Voyager 1 at 171 AU, Voyager 2 at 143 AU, New Horizons, Pioneer 10/11)
- **Oort Cloud** as a shell of mist all the way around the system (2,000-50,000 AU, drawn closer than it is once the orbits are in view)

### Live data

- **Near-Earth objects** updated daily from NASA NeoWs
- **Asteroid orbits on demand** from JPL Small-Body Database, in the iOS and Android apps (JPL's service does not accept requests from a web page, so the website shows each object at its miss distance from Earth instead)
- **Solar wind speed** from NOAA Space Weather Prediction Center

### Features

- WebXR immersive mode: an **Enter VR** button appears on WebXR headsets (Apple Vision Pro with Safari, Meta Quest, Pico, and PCVR) and drops you inside the system with motion controllers, hand tracking, or pinch-to-select, whichever the headset reports
- First-visit cinematic tour: one continuous 22-second flight from outside the Oort Cloud to Earth, with a Skip tour button and Replay cinematic tour in Explore
- Stargazer mode with immersive constellation + starfield emphasis
- Deep Space layer (Oort Cloud, spacecraft, nearby star markers, galaxy markers) can be toggled independently
- Click any planet to zoom in; click Sol or any moon to drill down
- Split HUD corners: info (`i`) upper-left, Sky mode (constellation icon) upper-right
- Subtle top-center area labels (Inner, Full System, Deep Space, etc.) stay visible above the canvas
- Persistent quick zoom controls (+/− step between scale presets), one-shot dice jumps, and a separately controlled ambient tour across presets, planets, moons, and active spacecraft
- Deep-space pick targets for spacecraft, nearby stars, and Local Group galaxies with jump-to-view actions
- Non-overlapping info panels for deep-space selections (left) vs constellation/spacecraft (right)
- Unified Sky-mode behavior across button and keyboard shortcut (`g`) for consistent immersive state transitions
- Touch-friendly HUD targets and improved keyboard accessibility for details navigation
- Real-time simulation clock (Space pauses and resumes)
- Mobile-first responsive design with touch controls
- 2K textures on mobile, 4K on desktop (Uranus and Neptune are 2K everywhere)
- Pre-gzipped data files (82% savings)

## Running locally

```bash
pnpm install
pnpm dev
```

Opens at http://localhost:5173

```bash
pnpm build    # TypeScript check + Vite build + gzip data
pnpm lint     # ESLint
pnpm test     # Vitest suite
pnpm preview  # Serve production build
```

## Tech

React 19, TypeScript 5.9, Three.js (r183) via @react-three/fiber + @react-three/drei, Vite 8. No backend. All data from public APIs and bundled catalogs.

## iOS and App Store

- iOS sync pipeline: `pnpm ios:sync`
- Optional compile gate: `pnpm ios:compile`
- UIScene life cycle: `ios/App/App/SceneDelegate.swift` and `UIApplicationSceneManifest`
  in `Info.plist`. Keep both: UIKit refuses to launch an app built with the iOS 27 SDK
  without them (Apple TN3187). Check a build on an iOS 27 simulator: the log must have
  no "UIScene life cycle is required" line
- iPad panel updates: safe-area aligned right drawer with explicit close button
- Launch stability note: the current build disables the Milky Way backdrop in deep space to avoid iPad streak artifacts
- App Store submission kit:
  - `app-store/APP_STORE_PACK.md`
  - `app-store/APP_STORE_CONNECT_PASTE_SHEET.md`
  - `app-store/app-store-listing.md`

## Android release

Android version **1.4.0 (791)** is available as a signed direct download. It has
been run on an Android 16 emulator, as an update over 1.3.3 and as a fresh
install, but not on a Fire tablet, and the drawn Oort cloud adds graphics work.
Version 1.3.3 (789) passed the one-hour Fire-tablet foreground memory observation
on November 26, 2026, with no recorded crash or ANR and thermal status 0. Offline
cold launch, sleep/wake, large text, reduced motion, VoiceView, and listing
screenshots were not rerun on those bytes. An Amazon Appstore record had not been
created as of November 29; store upload and submission remain manual steps.

Builds 781 and 782 failed the earlier memory-stability gate and remain blocked
from submission. See [`android/AMAZON-DEVICE-EVIDENCE.md`](android/AMAZON-DEVICE-EVIDENCE.md)
for current results, [`android/AMAZON-RELEASE.md`](android/AMAZON-RELEASE.md) for
release steps, and [`android/FIRE-GRAPHICS-INVESTIGATION.md`](android/FIRE-GRAPHICS-INVESTIGATION.md)
for the earlier tour-timer investigation.

The Capacitor Android shell uses the same marketing version (`1.4.0`) as
`package.json` and iOS, and the same positive native build number as iOS
`CURRENT_PROJECT_VERSION`. Gradle stops if those values drift. Android keeps the
existing low-GPU profile: Android WebViews use 2K textures, reduced blended star
point scaling, and the mobile star catalog.

Prerequisites are JDK 17–21 and Android SDK platform 36. Build and stage a
release with:

```bash
pnpm android:release
```

This builds the relative-path Capacitor bundle, syncs it into Android, runs
`assembleRelease` and `bundleRelease`, then stages versioned artifacts in
`dist/android/`:

```text
orrery-<version>-<build>-signed.apk
orrery-<version>-<build>-signed.aab
SHA256SUMS.txt
SIGNING.txt
```

Release signing is optional for local reproducibility. The portfolio workflow
injects these variables from macOS Keychain for one release process:

```text
ORRERY_ANDROID_STORE_FILE
ORRERY_ANDROID_STORE_PASSWORD
ORRERY_ANDROID_KEY_ALIAS
ORRERY_ANDROID_KEY_PASSWORD
```

Do not export passwords manually or save them in a shell profile. To configure
a pre-existing local identity without putting secrets in source control:

```bash
cp android/keystore.properties.example android/keystore.properties
# Fill in an absolute or android/-relative keystore path and credentials.
pnpm android:release
```

Both `android/keystore.properties` and `*.keystore`/`*.jks` are ignored by Git.
When signing is configured, staging verifies the APK with `apksigner` and the
AAB with `jarsigner -verify`. Without signing configuration, the same
command stages explicitly `-unsigned` APK/AAB files, records that state in
`SIGNING.txt`, and still writes `SHA256SUMS.txt`.

Useful development gates:

```bash
pnpm android:sync                         # Build web assets and sync Capacitor
pnpm android:apk                          # Existing debug APK path
cd android && ./gradlew test lint         # Android unit tests and lint
cd android && ./gradlew assembleRelease   # Raw signed/unsigned release APK
```

Do not upload unsigned artifacts. Store upload, submission, and publishing are
manual steps outside this pipeline.

## Data sources

| Source | What |
|--------|------|
| [JPL approximate planet positions](https://ssd.jpl.nasa.gov/planets/approx_pos.html) | Planetary orbital elements (valid 1800 to 2050) |
| [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) | Dwarf planet orbital elements |
| [HYG Database](https://astronexus.com/projects/hyg) | Star catalog (41K stars) |
| [d3-celestial](https://github.com/ofrohn/d3-celestial) | Constellation lines |
| [Minor Planet Center](https://minorplanetcenter.net/data) | Comets |
| [IAU MDC](https://www.ta3.sk/IAUC22DB/MDC2022/) | Meteor showers |
| [Solar System Scope](https://www.solarsystemscope.com/textures/) | Planet textures (CC BY 4.0) |
| [NASA NeoWs](https://api.nasa.gov/) | Live near-Earth objects |
| [JPL SBDB](https://ssd-api.jpl.nasa.gov/doc/sbdb.html) | Asteroid orbital elements |
| [NOAA SWPC](https://services.swpc.noaa.gov/) | Live solar wind |

## License

MIT for the source code, see [LICENSE](LICENSE). Bundled data and assets under `public/`
(star catalogs, textures, orbital catalogs and similar files) are not covered by it; see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for their licenses and attribution.
Planet textures are CC BY 4.0 (Solar System Scope). NASA/NOAA data is public domain.
