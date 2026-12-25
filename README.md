# AtmosPhotic - Landscape & Seascape Photography Opportunity Predictor

## Rolling Changelog

### Beta v1.0.0 (r40) - December 25, 2026
- **Dark-Mode Leaflet Popup (`style.css`)**: Restyled `.leaflet-popup-content-wrapper`, `.leaflet-popup-content`, `.leaflet-popup-tip`, and `.leaflet-popup-close-button` as a translucent dark slate pill matching the app's UI chrome.
- **Upper-Right Map Toggle (`index.html`, `style.css`)**: Moved the `Map ▲ / ▼` button from `.hub-map-bottom-bar` to `.hub-map-top-right` in the upper right of the map viewport, keeping it aligned and unclipped when collapsed.
- **Add to Home Screen Nudge (`index.html`, `style.css`, `app.js`)**: Added a dismissible one-line install banner (`#a2hsBanner`) shown after a user's second visit when not already running in standalone mode.
- **Version Badge & Cache Bump (`index.html`, `sw.js`)**: Updated badge text to `Beta v1.0.0-r40` and bumped `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r40`.

### Beta v1.0.0 (r39) - December 24, 2026
- **Collapsed Map Toggle Alignment (`style.css`)**: Switched `.hub-map-wrapper.map-collapsed .hub-map-bottom-bar` to `position: static` so `Map ▼` is no longer clipped at the top edge when collapsed.
- **Radius Pill Sizing (`style.css`)**: Changed `.hub-map-bottom-bar .spatial-overlay-pill` from `flex: 1 1 auto` to `flex: 0 1 auto` to remove excess empty space on the right side of the pill.
- **Version Badge & Cache Bump (`index.html`, `sw.js`)**: Updated badge text to `Beta v1.0.0-r39` and bumped `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r39`.

### Beta v1.0.0 (r38) - December 24, 2026
- **Map Control Labels (`index.html`, `app.js`, `style.css`)**: Replaced `Spatial View:` with `Radius:` and kept it visible across mobile viewports. Simplified the map collapse toggle button to `Map ▲` (expanded) / `Map ▼` (collapsed).
- **Version Badge & Cache Bump (`index.html`, `sw.js`)**: Updated badge text to `Beta v1.0.0-r38` and bumped `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r38`.

### Beta v1.0.0 (r37) - December 24, 2026
- **Spatial View & Hide Map Bottom Bar (`index.html`, `style.css`)**: Grouped `.spatial-overlay-pill` and `.hub-map-bottom-right` into a shared `.hub-map-bottom-bar` flex row at `bottom: 20px` (lifted off the Leaflet attribution line) with responsive mobile label/padding adjustments to prevent overlap.
- **Version Badge & Cache Bump (`index.html`, `sw.js`)**: Updated badge text to `Beta v1.0.0-r37` and bumped `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r37`.

### Beta v1.0.0 (r36) - December 24, 2026
- **Lunar Azimuth ReferenceError Fix (`app.js`)**: Fixed `computeLunarContext()` to pass `latDeg` instead of undefined `lat` to `computeRiseSetAzimuthDeg()`, resolving the `ReferenceError: lat is not defined` crash during forecast loading and background revalidation.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r36`.

### Beta v1.0.0 (r35) - December 24, 2026
- **Favorites Dropdown & GPS Button Row (`index.html`, `style.css`)**: Moved `#centerCurrentLocBtn` to the right of the Favorites/Location dropdown and wrapped both inside `.hub-fav-gps-row` (`display: flex; flex-wrap: nowrap; min-width: 0;`) so the dropdown smoothly shrinks to keep both controls on the same line across viewport widths.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r35`.

### Beta v1.0.0 (r34) - December 24, 2026
- **Current Location GPS Button Relocation (`index.html`, `style.css`)**: Moved `#centerCurrentLocBtn` out of the Spatial View map overlay pill into `.hub-controls-row` between the search input and Favorites dropdown so it remains accessible when the map is hidden, styled as a `38px × 38px` square icon button with tooltip (`Use current GPS location`).
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r34`.

### Beta v1.0.0 (r33) - December 24, 2026
- **Rise/Set Azimuth Fallback Fix (`app.js`)**: Added direct fallback azimuth calculation inside `renderMetricsBreakdown()` and exposed `moonDeclinationDeg` on `computeLunarContext()` so cached or pre-`r32` forecast snapshots still display degrees and cardinal bearings instead of `Azimuth: --`.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r33`.

### Beta v1.0.0 (r32) - December 24, 2026
- **Spatial View Cross-hair (`index.html`)**: Moved the **Center on Current Location** cross-hair button immediately to the right of the **Spatial View** radius controls (`1 mi`, `5 mi`, `10 mi`).
- **Range Slider Thumb (`style.css`)**: Made the slider thumb center transparent so the underlying solar-window track color shows through.
- **Sunset Green Flash Fix (`app.js`)**: Gated `sunsetGreenFlashScore` to `s.minsFromSunset <= 0` so it reads `0%` after sunset.
- **Sunrise Color Description (`app.js`)**: Updated `formulaSummary` to explicitly explain the 40% Dawn Blue Hour scaling and 0% cutoff outside both windows.
- **Rise/Set Azimuth (`app.js`)**: Added compass bearing azimuth readouts (degrees + cardinal direction) to the **Sunrise**, **Sunset**, **Moonrise**, and **Moonset** cards.
- **Live Hourly Feed Title (`index.html`)**: Renamed section header to **Atmospheric & Ocean Metrics (Live Hourly Feed)**.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r32`.

### Beta v1.0.0 (r31) - December 22, 2026
- **Cloud Layer Labels & Open-Meteo Altitudes (`app.js`)**: Renamed cloud metric cards to **Clouds High**, **Clouds Mid**, and **Clouds Low** with compact Metric & US altitude tags (`>8 km / >26k ft`, `3–8 km / 10–26k ft`, `0–3 km / 0–10k ft`), and updated `METRIC_DEFINITIONS` popovers to match **Open-Meteo's Forecast API**.
- **In-App Cloud Band Reference Diagram (`index.html`)**: Added an offline-ready inline SVG Cloud Band Reference Diagram with both **Metric (km)** and **US (ft)** labels inside the User Guide modal, noting that the three forecast bands do not overlap.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r31`.

### Beta v1.0.0 (r30) - December 21, 2026
- **Delete Modal Visibility & Z-Index Fix (`style.css`, `app.js`)**: Added explicit `#deleteFavModal` fixed overlay/flex styling (`z-index: 2000`) and `#deleteFavModal.hidden { display: none !important; }`, plus explicit `style.display` toggling and `Escape` key dismissal in `app.js` so clicking **✕** reliably opens the in-app confirmation modal.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r30`.

### Beta v1.0.0 (r29) - December 21, 2026
- **In-App Favorite Delete Modal (`index.html`, `style.css`, `app.js`)**: Replaced the native browser `confirm(...)` dialog on `#hubDeleteFavBtn` (`✕`) with an in-app `#deleteFavModal` confirmation dialog featuring **Cancel** and **Remove** actions, backdrop dismissal, and close button support so VS Code Live Server no longer displays a `:5500 says` system popup.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r29`.

### Beta v1.0.0 (r28) - December 21, 2026
- **Favorite Delete Confirmation (`app.js`)**: Added a confirmation prompt (`confirm(...)`) to `#hubDeleteFavBtn` (`✕`) before removing the active location from saved favorites, displaying the location's name so accidental taps don't delete a spot.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r28`.

### Beta v1.0.0 (r27) - December 21, 2026
- **Hub Rename & Delete Buttons (`index.html`, `style.css`, `app.js`)**: Added `Rename` (`#hubRenameFavBtn`) and `✕` (`#hubDeleteFavBtn`) buttons directly to the active location strip in the **Location & Spatial Hub** card. They automatically appear whenever the active spot is a saved favorite and are styled as compact dark rounded buttons matching the UI.
- **Removed Bottom Favorites Drawer (`index.html`, `app.js`)**: Removed the redundant **"Your Favorite Locations"** section from the bottom of the app and guarded `listEl` inside `renderFavoritesUI()` so favorite updates continue to run cleanly.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r27`.

### Beta v1.0.0 (r26) - December 21, 2026
- **Spatial View Pill Position (`style.css`)**: Moved `.spatial-overlay-pill` from the top-left corner (`top: 10px; left: 10px`) to the bottom-left corner (`bottom: 10px; left: 10px`) so it no longer overlaps Leaflet's top-left zoom controls.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r26`.

### Beta v1.0.0 (r25) - December 21, 2026
- **Search Clear (X) Button (`index.html`, `style.css`, `app.js`)**: Added a custom `#clearSearchBtn` (`✕`) inside `.search-input-wrap` that appears whenever `#locationSearchInput` has text, clears the input and closes `#searchResultsDropdown` on tap/click, and hides the duplicate native WebKit search cancel icon.
- **Clear Search on Favorite Selection (`app.js`)**: Added `clearLocationSearchField()` and invoked it when selecting a saved favorite from either the `#favoritesSelect` dropdown or `#favoritesList`.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r25`.

### Beta v1.0.0 (r24) - December 21, 2026
- **Map Height Adjustment (`style.css`)**: Increased `.hub-map-viewport` height from `220px` to `280px` (~27% taller) for improved scouting visibility.
- **Horizon Title Simplification (`index.html`)**: Removed `"48-Hour "` from the **Prediction Horizon** card title.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r24`.

### Beta v1.0.0 (r23) - December 21, 2026
- **Favorites Dropdown Fix (`app.js`)**: Wired `#favoritesSelect` to call `loadWeatherDataForLocation(...)` directly (matching `#favoritesList`), so selecting a favorite relocates the map pin, updates active location readouts, and reloads the 48-hour forecast. Also synced `#favoritesSelect` inside `renderFavoritesUI()` and used `isLocationCacheLocked()` for `(Cached)` labels.
- **Compact Map & Hub Controls (`index.html`, `style.css`)**: Removed `"Unlocked"`/`"Locked"` text from the Cache Lock button (`Cache 🔓` / `Cache 🔒`), removed `"Current Location"` text from `#centerCurrentLocBtn` (now a `28px × 28px` icon button), and matched the **Spatial View** radius control buttons (`1 mi`, `5 mi`, `10 mi`) to the `28px` height of the **Hide Map / Show Map** button.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r23`.

### Beta v1.0.0 (r22) - December 21, 2026
- **Spatial View Verbose Area (`index.html`)**: Applied `.verbose-only-text` to `.spatial-pill-area` so the area readout (`~78.5 sq mi`) displays only in **Verbose** mode.
- **Cache Lock Button Label (`index.html`, `app.js`)**: Updated `#cacheLockToggleBtn` to display **Cache 🔓 Unlocked** / **Cache 🔒 Locked** reflecting the active offline cache state.
- **Current Location Button Relocation (`index.html`, `style.css`)**: Moved `#centerCurrentLocBtn` (crosshair/GPS locate SVG icon) into the lower-right map control group directly to the left of **Hide Map / Show Map**, and simplified the top control row to a 2-column Search + Favorites layout.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r22`.

### Beta v1.0.0 (r21) - December 21, 2026
- **Consolidated Location & Spatial Hub (`index.html`, `style.css`, `app.js`)**: Unified Search, Favorites dropdown (`#favoritesSelect` with `+ Save Current Location`), Current Location GPS button, compact active spot strip (with Favorite/Cache Lock/Info actions), and collapsible Spatial View map (`#toggleMapBtn`) with an overlaid radius pill (`1 mi | 5 mi | 10 mi` + area readout) into one top card while keeping all existing element IDs intact.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r21`.

### Beta v1.0.0 (r20) - December 20, 2026
- **48-Hour Horizon Info Modal Update (`app.js`)**: Updated the `predictionHorizon` `(i)` info guide to document the discrete dot-with-halo thumb, dynamic 10-minute exact-solar color rail (`Dawn/Dusk Blue Hour`, `Sunrise Window`, `Daytime`, `Sunset Window`, `Night`), and vertical orange exact sunrise/sunset event tick markers.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r20`.

### Beta v1.0.0 (r19) - December 20, 2026
- **Exact-Minute Solar Rail (Fix 2) (`app.js`)**: Rebuilt `renderSolarTimelineTrack()` to sample every 10 minutes across the 48-hour horizon using exact sunrise/sunset timestamps instead of hourly buckets. Guarantees crisp, accurately placed **Dawn Blue Hour** (`#3b82f6`), **Sunrise Window** (`#f59e0b`), **Daytime** (`#5b7ea1`), **Sunset Window** (`#ea580c`), **Dusk Blue Hour** (`#3b82f6`), and **Night** (`#0f172a`) bands plus exact sunrise/sunset tick markers.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r19`.

### Beta v1.0.0 (r18) - December 20, 2026
- **Blue Hour & Twilight Track Fix (`app.js`, `style.css`)**: Mapped `phaseTone === 'twilight'` and `Dawn Blue Hour` / `Dusk Blue Hour` labels explicitly in `renderSolarTimelineTrack()` to distinct cobalt/indigo bands (`#3b82f6` / `#4f46e5`), switched the gradient to crisp stepped hourly bands so 1-hour blue-hour slots stay visible, increased `.slider-track-rail` height from `8px` to `11px`, and tightened the thumb halo.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r18`.

### Beta v1.0.0 (r17) - December 20, 2026
- **Cross-Browser Solar Horizon Slider (`index.html`, `style.css`, `app.js`)**: Replaced the default filled range track with a non-interactive CSS `linear-gradient` solar phase rail behind a transparent-track `<input type="range">`, added a discrete dot-with-ring/halo thumb (WebKit/Chromium/Safari & Firefox), and rendered sunrise/sunset tick markers anchored to the active 48-hour forecast.
- **Time Readout Update (`style.css`)**: Applied `font-size: 1.25rem` to `.time-readout`.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r17`.

### Beta v1.0.0 (r16) - December 19, 2026
- **US / Metric Unit System Toggle (`index.html`, `style.css`, `app.js`)**: Added a `US` / `Metric` segmented toggle to the header controls backed by `localStorage` (`atmosphotic_unit_system`). Converts **Spatial View** radius presets & area labels, **Wind Speed / Gusts**, **Visibility**, **Swell / Wave**, and **Tide Level** while preserving dual `°F (°C)` / `°C (°F)` readouts on **Air Temp**, **Dew Point**, and **Dew Pt Spread**.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r16`.

### Beta v1.0.0 (r14) - December 10, 2026
- **Local PWA Icon Paths (`manifest.json`)**: Replaced external placeholder icon URLs with local `./icons/icon-192.png` and `./icons/icon-512.png` entries (including `maskable` support on the 512x512 icon) so install icons work offline without third-party dependencies.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r14` and pre-cached `./icons/icon-192.png` and `./icons/icon-512.png`.

### Beta v1.0.0 (r13) - December 10, 2026
- **Resilient Startup Isolation (`app.js`)**: Wrapped startup initialization routines in `safeInitStep()` guards so an issue in one step cannot prevent event listeners or UI controls from wiring up.
- **Tablet & Mid-Width Breakpoint (`style.css`)**: Added responsive tuning for `481px`–`899px` viewports so layout transitions smoothly between phones and wide desktop/4K displays.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r13`.

### Beta v1.0.0 (r12) - December 10, 2026
- **Spatial View Map Proportions (`style.css`, `app.js`)**: Replaced fixed narrow map height with fluid responsive sizing (`clamp(280px, 46vw, 520px)` and `clamp(360px, 38vw, 520px)` on wider screens) and added `map.invalidateSize()` on viewport resize.
- **Button Sizing & Touch/Click Targets (`style.css`)**: Increased button heights, padding, and icon button dimensions across header controls, radius presets, locate button, and action buttons for clearer visibility and easier clicking/tapping.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r12`.

### Beta v1.0.0 (r11) - December 8, 2026
- **Interactive User Guide Modal & Download PDF (`index.html`, `app.js`, `style.css`)**: Added a `📖 User Guide` button in the top navigation bar opening a searchable, offline-ready User Guide modal with a `📄 Download PDF` button (`./docs/AtmosPhotic_Beta_User_Guide.pdf`).
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r11` and added `./docs/AtmosPhotic_Beta_User_Guide.pdf` to `ASSETS_TO_CACHE`.

### Beta v1.0.0 (r10) - December 7, 2026
- **Unicode Eye Icon on Filter Toggle (`index.html`, `app.js`)**: Added the Unicode eye symbol (`👁` / `\u{1F441}`) to the `Show Tagged / Show All` button label to match the watched-phenomena tag indicator.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r10`.

### Beta v1.0.0 (r9) - December 7, 2026
- **Phenomena Predictions Header Toggle (`index.html`, `app.js`, `style.css`)**: Moved `#toggleFavoriteFilterBtn` into the **Phenomena Predictions** card header alongside the scroll/list toggle and set its label to toggle between `Show Tagged` and `Show All`.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r9`.

### Beta v1.0.0 (r8) - December 7, 2026
- **Removed Email Client Button & Wired Web3Forms Relay (`app.js`, `index.html`)**: Removed the "Send via Email App" fallback button and `mailto:` helper from the Contact Administrator confirmation banner, updated the modal subtitle wording, and wired the configured Web3Forms access key into `CONTACT_BACKEND_CONFIG`.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r8`.

### Beta v1.0.0 (r7) - December 7, 2026
- **Clean Contact Administrator Form Fix (`index.html`, `app.js`)**: Rebuilt the **Contact Administrator** modal form cleanly on top of the working r4 baseline with local submission saving (`atmosphotic_contact_submissions_v1`), optional email client fallback, and safe `tryBackgroundRelayPost()` support when `CONTACT_BACKEND_CONFIG` is configured.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r7`.

### Beta v1.0.0 (r4) - December 7, 2026
- **Live NOAA CO-OPS Tide Level Predictions (`app.js`)**: Replaced the synthetic tide sine wave with live **NOAA CO-OPS** harmonic tide predictions (`api.tidesandcurrents.noaa.gov`), automatically matching the nearest NOAA water-level station (`MLLW` datum, `lst_ldt` local time) within 45 nautical miles, caching station metadata and hourly tide curves, and falling back to Open-Meteo `sea_level_height_msl` if outside NOAA station coverage.
- **In-App Contact Administrator Modal Form (`index.html`, `app.js`, `style.css`)**: Replaced the direct `mailto:` link with a **Contact Administrator** trigger in the footer that opens an in-app feedback modal form (Name, Reply Email, Category, Subject, Message) with local submission history/draft saving and optional handoff to the user's email client—without exposing the administrator email address in the DOM or `README.md`.
- **Per-Favorite Phenomena Watch Tags & Inverted Filter Button Labels (`app.js`, `index.html`)**: Isolated watch tags (`watchedPhenomena`) strictly per favorite location ID/coordinates (including defensive array cloning and auto-migration of legacy shared tags) and inverted the filter toggle labels so **Show All** displays all phenomena when currently filtered to tagged items, while **Show Tagged** filters down to that favorite's watched phenomena.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r4` and permitted `api.tidesandcurrents.noaa.gov` network requests.

### Beta v1.0.0 (r3) - December 2, 2026
- **Offline Cache Lock Toggle (`📦 Cache Lock` / `🔒 Cache Locked`)**: Added a header **Cache Lock** toggle button (`#cacheLockToggleBtn`) that freezes the active spot's 48-hour forecast snapshot and tidal water detection state in dedicated device storage (`atmosphotic_locked_forecast_cache_v1`), protecting it from the 20-location LRU eviction limit and skipping background overwrites until unlocked.
- **Offline Cache Status Badge & Favorite Batch Caching**: Added an **Offline Cache Locked** timestamp badge in the Active Location banner, a `📦` indicator on locked entries in **Your Favorite Locations**, and a **📦 Cache All** button to pre-fetch and lock all saved favorites before heading offline.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r3`.

### Beta v1.0.0 (r2) - November 30, 2026
- **Obfuscated Contact Email Update (`app.js`)**: Updated the character-code obfuscated `mailto:` recipient in `initObfuscatedContactEmail()` to `[REDACTED]` while preserving the `Contact (Administrator)` link label.
- **Service Worker Cache Bump (`sw.js`)**: Updated `CACHE_NAME` to `atmosphotic-beta-v1.0.0-r2`.

### Beta v1.0.0 - November 29, 2026
- **Beta Release Milestone**: Promoted AtmosPhotic to **Beta v1.0.0**, updating the header badge, footer attribution, and service worker cache key (`atmosphotic-beta-v1.0.0`).
- **In-App User Guide & Engine Overview (`ℹ️`)**: Integrated the **AtmosPhotic Beta User Guide & Engine Overview** into the main in-app help modal (`globalGuide`), covering overview & Metocean disclaimer, field-scouting workflow, spatial/favorite/48-hour active-hour behavior, all four phenomena groups, live feed metrics, and offline service worker shell caching.

### Alpha v0.5.4 (Red-Underlined Text Cleanup) - November 29, 2026
- Removed the technical class/hex/border annotations (`(.score-high badge & #00F5D4 bar fill)`, `(.score-mid badge & #F59E0B bar fill)`, `(.score-low badge & #64748B bar fill)`, and `(.high-alert)`) from the **Prediction Score Bar Fill Colors & Badge Classes** section in the Grouped Phenomena popover.

### Alpha v0.5.4 (Refinements) - November 29, 2026
- **Grouped Phenomena Info Cleanup**: Removed parenthetical descriptions inside the Grouped Phenomena Predictions & Common Terms popover.
- **Amber Warning Info Button**: Removed `(!)` from phenomenon card titles with safety warnings and styled their `ℹ️` button in amber (`.info-warning`) to indicate warnings.
- **Obfuscated Contact Link**: Updated the footer contact label to `Contact (Administrator)` with vanilla JS character-code `mailto:` obfuscation to deter scrapers.

### Alpha v0.5.4 - November 29, 2026
- **48-Hour Prediction Horizon Active Hour Documentation (`ℹ️`)**: Clarified in the horizon info popover that the app does not run a passive 60-minute wall-clock timer to advance the slider automatically, detailing the three active-hour triggers (**Slider Scrubbing**, **Location & Radius Changes**, and **Foreground Revalidation**).
- **Phenomena Warning Indicators `(!)`**: Added `(!)` after phenomenon titles that carry safety warnings (such as **Sunset Green Flash**).
- **Favorite Location Watch Tags (`👁` U+1F441) & Filter Toggle**: Added a per-phenomenon **👁** watch tag when viewing a saved favorite location, filtering the display to watched phenomena when selected alongside a **Show Tagged / Show All** toggle button on the **Your Favorite Locations** card.
- **Score Bar Color, Badge Class & Trend Arrow Guide (`ℹ️`)**: Documented score bar fill ranges (**Teal** `75%–100%`, **Amber** `50%–74%`, **Slate gray** `0%–49%`), the `≥ 60%` **Teal** high-alert card border highlight, and hour-over-hour trending arrows (`↑`, `↓`, `→`, `—`) in the Grouped Phenomena info popover.
- **Actual Air Temperature & Dew Point Live Feed Cards**: Replaced hardcoded baseline temperature with live Open-Meteo `temperature_2m` and `dewpoint_2m` readings (`°F` and `°C`) in **Atmospheric & Ocean Metrics (Live Feed)**.
- **NOAA Tide Rising / Falling Indicator Arrows (`↑` / `↓`)**: Added rising (`↑`), falling (`↓`), and slack (`→`) stage indicators to the **Tide Level** live feed card when tidal waters fall within the active Spatial View radius.
- **Clickable App Version Badge**: Made the header version badge (`Alpha v0.5.4`) clickable to open the latest `README.md` release notes in a modal.
- **Obfuscated In-App Email Contact**: Added a vanilla JavaScript character-code obfuscated `mailto:` feedback contact link in the app footer.
- **Service Worker Cache Bump**: Updated `sw.js` cache key to `atmosphotic-alpha-v5.4` and cached `README.md` for offline viewing.

### Alpha v0.5.3 - November 29, 2026
- **Data-Driven Prediction Calibrations (NOAA METAR Validation)**:
  - **Burn Potential & Sunrise/Sunset Color & Burn**: Reduced baseline/upper-cloud over-scoring and added an overcast high-cloud dampening check (`cloudHigh > 80–85%` without mid-level cloud texture) so flat high cirrus sheets no longer inflate golden-hour and burn-readiness scores.
  - **Fog & Low Mist and Valley Fog**: Softened wind dispersion penalties in calm-to-light breezes (`< 2 mph` threshold before penalty), expanded the favorable dew-point spread curve up to `3.2°C–3.4°C`, and added heavy-rain washout dampening to eliminate negative bias.
  - **Milky Way Clarity**: Weighted low and mid cloud opacity higher than thin high cirrus, replaced the sharp `25%` moon illumination cliff with a smooth power curve, and accounted for whether the moon is above or below the horizon (`isMoonAboveHorizon`).
  - **Water Reflections**: Moderated wind sensitivity using a `75% / 25%` wind-and-gust blend (`8.5` pts/mph) and capped daytime/twilight sky-contrast boosts so minor wind forecast errors do not trigger large score swings.
  - **Storm Light & Dramatic Storms / Golden Hour**: Raised barometric pressure-trend (`≥ 0.8 / 1.5 hPa`) and wind-gust (`≥ 10 / 14 mph`) thresholds and integrated hourly `precipitation_probability` to eliminate false-positive storm scores during calm weather.
- **Universal Search Refocus & Enter-Refresh Fix (`app.js`)**: Re-focusing `#locationSearchInput` now restores existing search matches for the active query (or fetches them if not cached), and pressing `Enter` immediately refreshes geocoding results regardless of cursor position.
- **Service Worker Cache Bump**: Updated `sw.js` cache key to `atmosphotic-alpha-v5.3`.

### Alpha v0.5.2 - November 25, 2026
- **48-Hour Prediction Horizon Slider Lock**: Added a persistent **Unlocked / Locked** toggle (`🔓` / `🔒`) next to the horizon readout that disables slider input when locked to prevent accidental time scrubbing while scrolling on mobile screens.
- **Spatial View Tidal Water Detection**: Checks whether tidal ocean or bay waters lie within the active Spatial View radius (`1 mi`, `5 mi`, or `10 mi`). When no tidal waters fall inside the active radius, **Tide Level** and **Swell / Wave** display **Not Applicable**.
- **Sunset Green Flash Prediction + Eye Safety Warning**: Added **Sunset Green Flash** to **Golden & Twilight Light**, gated to the sunset window with low horizon cloud cover and high visibility, including an eye-safety warning in its info popover.
- **Common Term in Prediction Info Popovers**: Added a dedicated **Common Term** section at the top of every prediction's `ℹ️` popover to give non-technical users the everyday name or description.
- **Expanded Atmospheric, Solar & Lunar Metrics**: Added **Chance of Rain** (`precipitation_probability`), **Sunrise**, **Sunset**, **Moonrise**, **Moonset**, and **Moon Phase** (phase name, illumination %, and lunar cycle progression) to **Atmospheric & Ocean Metrics (Live Feed)**.
- **Service Worker Cache Bump**: Updated `sw.js` cache key to `atmosphotic-alpha-v5.2`.

### Alpha v0.5.1 - November 21, 2026
- **Crepuscular Rays Card**: Replaced `Anticrepuscular Rays` with `Crepuscular Rays` in **Golden & Twilight Light**.

### Alpha v0.5.0 - November 21, 2026
- **Solar & Time-of-Day Context**: Added Open-Meteo `daily.sunrise` and `daily.sunset` fetching plus solar elevation calculation, reorganized groups, time-aware `Water Reflections`, and hour-over-hour trend arrows.
