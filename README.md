# AtmosPhotic - Landscape & Seascape Photography Opportunity Predictor

## Rolling Changelog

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
