# Changelog

All notable changes to Orrery are documented here.

## Unreleased

### Changed

- The opening tour plays again when it has been an hour or more since Orrery
  was last opened. It used to play on the first visit only. Coming back to an
  app or a tab that sat in the background for an hour plays it too. Time spent
  looking at Orrery does not count, so it never cuts in. Reduced motion still
  keeps it from starting by itself. This and the Pale Blue Dot fix below have
  been on orrery.solar since December 30, 2026. No app build has them yet: they
  are held for the version after iOS 1.4.0, on iPhone, iPad and Android
  together, with native build number 794 or higher.

### Fixed

- The Pale Blue Dot line goes away after nine seconds, and at once when the tour
  starts. Moving the camera while it was up canceled its timer, so it stayed on
  screen until Orrery was opened again.
- Replaying the opening tour shows the whole Oort cloud. The camera pulls back
  to the first frame, outside the cloud, and only then does the flight begin.
  The two used to run together, so a replay turned around at the edge of the
  mist, and a replay is all that people updating from an earlier version see.
  On a phone the tour also opens as far out as it was meant to: the limit on
  zooming by hand held it closer in.
- The Explore panel keeps its full width on an iPhone held sideways and on an
  iPhone Duo. The space beside the screen's edge came out of the panel's 320
  points, which broke words such as "constellations" in two.
- Folding an iPhone Duo shut from half open no longer leaves the planets
  stretched until it is opened again.
- The Explore panel fits a phone screen without scrolling and is as tall as
  its contents instead of the whole window. Views are five across; the
  random destination, the tour, the eight things to show and About are two
  across, each an outlined button that fills in while it is on. It was one
  full-width row per item, 912 pixels of content in a full-height drawer. Its
  title reads Explore, matching the tile that opens it.
- The Explore tile's glyph is a compass. It was a settings gear.
- The Pale Blue Dot line sits clear of the control bar. On a phone its
  attribution ran into the top of the bar.
- The controls at the bottom are one set of six, each a glyph over its name in
  the same face as the rest of the interface, with no strip, outline or fill
  around them. One that is on takes the accent color and a hairline under its
  name. Zoom out and in had no names, Hide was a text button in another style,
  and the names were in the system font. The phone's details button, the
  buttons on a body's card and the tour's Skip button are plain text too. When
  the tour lands, the Sky button's star glows; it was a white box blinking.
- The scene no longer slides sideways when a body's button takes keyboard
  focus while that body is off screen. The browser scrolled the canvas's
  wrapper to show the button, and the view stayed shifted (by up to most of
  the window's width) until something else was selected.
- The opening tour starts outside the Oort cloud. It began about 1,650 units
  from the Sun, inside the cloud's inner edge, and was among the planets
  within two seconds. Now it starts 150,000 units out with the Sun a point of
  light, drifts in for three seconds while the cloud's title comes up, then
  falls through to the planets and on to Earth: 22 seconds in all, 15 before.
- The Oort cloud is drawn, as a shell of uneven mist all the way around the
  solar system. The tour starts outside it, where it is a ball; it opens around
  the camera, and the planets' orbits come up in the clear middle with the
  cloud on every side. The Oort view shows the same thing. Near the Sun the
  shell is drawn closer than it is: at true scale it is a thousand times wider
  than the orbits, so the two could never share a frame. It was 5,000 particles
  far smaller than a pixel, so it showed nothing.
- The iPhone, iPad and Android apps bundle the interface's typeface, Cormorant
  Garamond. They drop the website's request to Google Fonts and had nothing in
  its place, so Android showed its plain system serif.
- On a narrow screen every overview stands further back, so it shows the same
  width of the system as on a wide one. On a phone the System view stopped at
  Saturn and the Outer view cut off Neptune. The tour does the same, the +/-
  ladder, layer fades and the label at the top follow, and nothing changes on
  screens wider than 5:4.
- A planet's close-up on a narrow screen stands far enough back that its
  moons' orbits fit across it, without letting the planet drop under a fifth
  of the screen's width. The Moon's name used to clip at the edge of Earth's
  close-up on a phone.
- Moons other than Earth's have a surface. No map of their own is bundled, so
  they wear the generic cratered surface the dwarf planets use, tinted their
  own color, in place of a flat colored ball. Titan stays smooth under its
  haze.
- Today's near-Earth objects are requested when the Near-Earth objects layer
  is first turned on, not at launch, and the list is kept on the device for
  the rest of the day. The shared NASA demo key answers 30 requests an hour
  per network address, and every launch used to spend one. When the feed is
  over its limit the message says so, and turning the layer off and on asks
  again.
- A tap within 8 pixels (mouse) or 10 (finger) of the Sun or a planet is a tap
  on it, whatever smaller body is nearer still, and a body within 6 pixels of
  a more important one counts as part of it. The earlier rule compared only
  the distance between the two bodies, which on a phone standing further back
  made Jupiter unreachable at the Outer scale.
- Rotating the device re-frames the current view for the new shape. A small
  change of height, such as a phone's address bar sliding away, does not.
- An accuracy pass against JPL Horizons, the IAU and NASA fact sheets, 27
  December 2026:
  - Comets on hyperbolic orbits were placed with an angle in degrees where
    radians were needed, which put six of them in the wrong part of the sky.
  - Moons orbit in their real direction. All 30 used to run clockwise seen
    from the north; nineteen now run the other way, and the five large moons
    of Uranus, Triton and Pluto's five stay clockwise. Earth's Moon starts
    from its real longitude.
  - Ceres and Eris use their J2000 orbital elements.
  - Every asterism corner sits on the star it names, and the count is 18.
  - Saturn's rings tilt toward Saturn's real pole. They had the right amount
    of tilt in the wrong direction.
  - Near-Earth objects are drawn near Earth, and one whose orbit cannot be
    fetched no longer gets an invented orbit line. The dots stay small on
    screen, so none looks like a moon beside Earth.
  - The Moon's phase name is centered on its phase.
  - The five spacecraft are at their mid-2026 distances and directions.
  - Moon counts: Jupiter 115, Saturn 293, Uranus 29.
  - Fifty meteor showers had an invented window of five degrees either side
    of the peak. They now use the windows published in the IAU list, the
    Draconids' window is marked as an estimate, and the Sun's longitude is
    measured from the J2000 equinox as the list is.
  - The clock catches up after the tab has been hidden.
  - An empty or slow near-Earth object feed no longer leaves the layer stuck,
    and a solar wind reading more than an hour old is not shown as live.
  - The button on a stalled loading screen reloads the page.
  - Three periodic comets are no longer called long-period.
  - The Sun card gives 5,772 K and 1.988e30 kg; Apus is best in northern
    summer; Julian dates before 1582 round-trip.
  - The README, About box and Android listing say only what the app does.

### Changed

- Version 1.4.1, shared native build 793, for Android: the replayed tour, the
  phone's opening distance and the Explore panel's width, listed first under
  Fixed. The same fixes, with the iPhone Duo one, are in iOS 1.4.0 (792), an
  iOS-only build sent to App Review on December 29, 2026.
- Version 1.4.0, shared native build 791 (790 is an iOS-only build of 1.3.3):
  the opening tour from outside the Oort cloud and the plainer controls in the
  iPhone, iPad and Android apps. Android 1.4.0 (791) was released December 29,
  2026: GitHub release v1.4.0, the direct download and the hosted F-Droid
  repository. iOS 1.4.0 (791) was uploaded to TestFlight the same day and was
  replaced by 792 before App Review.
- Version 1.3.3, shared native build 789: the first app build with the
  opening tour, picking, narrow-screen and near-Earth feed changes listed
  under Fixed below. Android 1.3.3 (789) was released November 26, 2026: GitHub release v1.3.3, the
  direct download and the hosted F-Droid repository. iOS 1.3.3 (789) went to TestFlight
  the same day (internal group) and to the App Store on December 1. The Android build
  passed a one-hour run on a Fire HD 8 (memory steady near 550 MB); it has no Amazon
  listing.
- The privacy page is dated November 25, 2026: NASA NeoWs is contacted when
  the Near-Earth objects layer is turned on (app versions 1.3.2 and earlier
  still ask at launch), and today's list is kept in localStorage.

### Fixed

- The opening tour is one continuous flight. The camera used to lunge at four
  fixed viewpoints, coast to a stop at each, wait for a timer and lunge again,
  and its clock started while the page was still loading, so the first move
  happened behind the title card. Now it spirals in from deep space to Earth
  in 15 seconds without stopping, circling about 80 degrees on the way, and
  starts when the scene is ready. The titles change when the camera reaches
  each region, and fade instead of swapping.
- The tour lands on Earth's sunlit side wherever Earth is in its orbit, passes
  beside the Sun instead of over it, and the view no longer shifts when the
  tour hands over.
- Skipping the tour leaves the view where it is. A tap used to send the camera
  to the Sun and a key press to Earth.
- One Skip tour button replaces the Exit button and the separate "tap to
  explore" line, and neither it nor the tour title shows over the loading
  card any more. Tapping anywhere still skips.
- Mercury is no longer a blank white disc. The Sun's light fell off with the
  square of distance, which gave Mercury about 55 times Earth's light and left
  Neptune nearly black. Every body is now lit like Earth.
- Closing a planet's card leaves the camera where it is, as its Close button
  says. It used to drift back out to the whole system.
- Replaying the tour pulls back from wherever the view was instead of cutting.
- A click or tap selects the body it was aimed at. Every body has an invisible
  target larger than its disc, and at system scale those targets overlap; the
  one nearest the camera used to win, so a click on the Sun selected Mercury
  and a click on Mercury from above selected the Sun. The choice is now made
  on screen: the body whose center is nearest the tap, and when two are too
  close to tell apart the more important one, so a finger on the Sun is the
  Sun at every scale. The Sun has the same 18-pixel minimum
  target as the planets.
- From far away a tap on a planet selects the planet, not one of its moons. A
  moon can be picked once its orbit is at least 24 pixels wide on screen;
  before that the planet keeps its full target, which the moons used to shrink
  to a pixel or two. A tap on a planet's disc is the planet unless it is right
  on a moon, a moon behind its planet cannot be picked through it, and a click
  on a moon is not taken by another planet's target in front of it.
- Orbiting the view and letting go over a planet no longer selects it. Only a
  tap (the pointer moving 8 pixels or less) selects.
- A selected planet is viewed from its sunlit side wherever it is in its
  orbit. The view used a fixed direction, which on this date showed Saturn and
  Neptune from their night side.
- The tour's landing arrives in two beats: Earth's card and the controls
  first, the constellations a moment later. The "Sky mode enabled" badge is
  gone; the Sky button lights and pulses, and screen readers still hear that
  Sky mode came on. The reveal is skipped if the person has already picked
  something else or used a control.
- One card at a time: a constellation, comet or spacecraft card takes the
  place of the planet's card until it is closed. They used to open on top of
  each other. Selecting the Sun, a planet or a moon closes any such card.
- On a phone, a planet's details wrap onto two rows. The row used to scroll
  sideways with nothing to say so, which cut off the last values.
- Names in the scene stop growing close up. Next to a small moon its name was
  several times taller than the moon, and its planet's name taller still.
- Closing About or Keyboard shortcuts returns to the Controls panel it was
  opened from. Escape in either dialog no longer also steps the scene back a
  level, and the scene's shortcuts wait while a dialog is open.
- Keyboard shortcuts is not listed in Controls where the main pointer is a
  finger.
- After the tour is skipped mid-flight, or a card is closed, the label at the
  top names the scale the camera is at instead of always "Full System".
- A selected body's name stays clear of the Back button in its card on a
  desktop; "Mercury" ran under it.

### Removed

- The Satellites layer, with its `I` shortcut and info card. It did not show
  up in practice. The request to CelesTrak, the bundled `stations.tle` file,
  the `satellite.js` dependency and the TLE prebake script go with it. That
  leaves three live data services: NOAA and NASA at launch, and JPL when a
  near-Earth object is selected.

### Changed

- Version 1.3.2, shared native build 788: the Android release build turns on
  R8 code and resource shrinking, which F-Droid asked for. The unsigned APK
  drops from 19,062,838 to 16,856,940 bytes (2.2 MB, 11.6%); classes.dex goes
  from 7.1 MB to 0.8 MB. Capacitor's own rules keep the plugins and the
  JavaScript bridge, so `proguard-rules.pro` adds nothing. No iOS 1.3.2 build
  has been made.
- Version 1.3.1, shared native build 787: the first release without the
  Satellites layer. Android first; no iOS 1.3.1 build has been uploaded.
- The privacy page is dated November 24, 2026, the day CelesTrak left its list
  of services.
- Version 1.3.0, shared native build 786 (785 before the laptop-pose fix): the
  iOS build, and the numbers the next Android build uses. iOS 1.3.0 (785) went to TestFlight on
  November 14 (internal group only, like 777) from af85893; IPA SHA-256
  83b940ab26da4e42480260a824188c145d4260e27a9ea93e06500b24deed140c.

### Fixed

- iPhone Duo, half-open like a laptop (build 786): info cards hang from the fold
  and span the lower half, and only one shows at a time; before, a constellation
  or comet card opened on top of the planet's details. A planet's details start
  open there with larger type, and an empty lower half says what it is for.

### Added

- iPhone Duo: standing half-open like a laptop (tabletop), the solar system
  fills the upper half and the controls and planet readout sit on the half
  resting on the table. Held sideways (book or fully open), the scene centers on
  the left page and the control strip and planet readout move to the right
  page, off the fold. Other screens,
  including the website, are unchanged. See [iPhone Duo](docs/iphone-duo.md).

### Fixed

- Android build 784, accessibility: touch targets are at least 48dp, TalkBack
  stays inside an open dialog, low-contrast text is raised to 4.5:1, names in
  the scene stop growing at 130 percent text size, and asterism names are
  readable.
- Android build 783: the launcher icon is the orrery artwork instead of the
  Android Studio template.
- Android: the bands behind the status and navigation bars are black in light
  and dark mode, with light icons, instead of white or dark gray.
- The asteroid belt, comet, meteor shower and satellite layers load their data
  once when shown. They used to reload it on every render, about 40 times a
  second, including during the opening tour.
- The opening tour's text lines no longer overlap on a phone.
- The JPL orbit lookup for a near-Earth object works in the iPhone, iPad and
  Android apps. It used a parameter JPL rejects and a request the web view was
  not allowed to read. The website still shows the approximate orbit.
- The About panel and loading screen give counts that match the bundled data.
- The solar wind speed shows in the opening tour again. NOAA changed the shape
  of its feed and the app was reading a field that no longer exists.
- Android Back closes the About and Keyboard shortcuts dialogs and returns from
  the bundled privacy page instead of leaving the app.
- At large system text sizes on Android, the tour text no longer overlaps and
  the top of the About and Keyboard shortcuts dialogs can be reached.
- Bundled the Uranus and Neptune textures so iPhone and iPad no longer depend
  on a CloudFront origin that returns 403 responses.

### Added

- An explicit Replay Cinematic Tour action in Controls.
- An iOS-only, outcome-based StoreKit review gate with unit-tested session,
  version, and cooldown rules plus a native DEBUG force hook.
- Reproducible Android release staging for versioned APK and AAB artifacts.
- Optional gitignored keystore configuration with signed APK/AAB verification.
- SHA-256 checksum and explicit signing-status files for staged Android builds.
- Android release commands and signing guidance in the project documentation.

### Changed

- The opening cinematic now auto-plays only until it has been seen; returning
  visits start in the interactive Full System view.
- The app keeps dice and ambient destinations separate from manual exploration,
  so automatic movement never advances review eligibility.
- Release metadata now uses marketing version 1.2.2 and native build 777, above
  the current global App Store Connect build floor of 22.
- Android now reads the marketing version from `package.json`, verifies it
  matches iOS, and reuses the iOS native build number as `versionCode`.
- Android Capacitor builds have a dedicated relative-path build command while
  preserving the existing low-GPU Android rendering profile.
