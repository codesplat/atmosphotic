/**
 * AtmosPhotic PWA Core Engine (Beta v1.0.0)
 * - 48-Hour Prediction Horizon Slider Lock to prevent accidental touch/scroll scrubbing.
 * - Spatial View tidal water detection: checks whether tidal/marine water lies
 *   within the active Spatial View radius; displays "Not Applicable" for Tide Level
 *   and Swell/Wave when inland/outside radius.
 * - Sunset Green Flash Prediction in Golden & Twilight Light with prominent solar
 *   eye-safety warning.
 * - Percentage Chance of Rain (precipitation_probability) in Atmospheric & Ocean Metrics.
 * - "Common Term" section in every prediction (i) information popover for non-technical users.
 * - Sunrise, Sunset, Moonrise, Moonset, and Moon Phase progression in Atmospheric & Ocean Metrics.
 */

const FREMONT_FALLBACK_LOC = {
  id: 'fremont-ca',
  name: 'Fremont, California',
  category: 'Default Reference Location, CA',
  lat: 37.5485,
  lng: -121.9886,
  description: 'Default fallback coordinates when browser geolocation is unavailable and no prior location was saved.',
  isMapPin: false,
  forecast: []
};

const MILES_TO_METERS = 1609.344;
const FORECAST_CACHE_KEY = 'atmosphotic_forecast_cache_v3';
const LOCKED_CACHE_KEY = 'atmosphotic_locked_forecast_cache_v1';
const NOAA_STATIONS_CACHE_KEY = 'atmosphotic_noaa_tide_stations_v1';
const CONTACT_SUBMISSIONS_KEY = 'atmosphotic_contact_submissions_v1';

// Optional background relay (set a real Web3Forms access key or Formspree form ID when ready)
const CONTACT_BACKEND_CONFIG = {
  provider: 'web3forms',
  web3formsAccessKey: 'bda52f29-079d-43e6-8749-80577bb89fd2',
  formspreeFormId: ''
};
const MAX_CACHED_LOCATIONS = 20;
const NOAA_MAX_STATION_MILES = 45;

let currentLoc = null;
let currentHourIdx = 0;
let alertThreshold = 60;
let map = null;
let currentMarker = null;
let radiusCircle = null;
let searchTimeout = null;
let editingFavoriteId = null;
let isRevalidating = false;
let lastRevalidationAt = 0;
let currentHasTidalWaterInRadius = false;
let tidalCheckSeq = 0;

let favorites = (() => {
  try {
    const raw = JSON.parse(localStorage.getItem('atmosphotic_favorites') || '[]');
    if (!Array.isArray(raw)) return [];
    // Ensure each favorite entry owns an independent cloned array of watchedPhenomena
    return raw.map(item => ({
      ...item,
      watchedPhenomena: Array.isArray(item.watchedPhenomena) ? [...new Set(item.watchedPhenomena)] : []
    }));
  } catch (e) {
    return [];
  }
})();
let infoMode = localStorage.getItem('atmosphotic_info_mode') || 'streamlined';
let unitSystem = localStorage.getItem('atmosphotic_unit_system') || 'us';
let monitoringRadiusMiles = parseFloat(localStorage.getItem('atmosphotic_radius_miles')) || 5;
let independentPhenomenaScroll = localStorage.getItem('atmosphotic_phenomena_scroll') !== 'false';
let horizonSliderLocked = localStorage.getItem('atmosphotic_horizon_locked') === 'true';
let showOnlyTaggedForFavorite = localStorage.getItem('atmosphotic_fav_tagged_only') !== 'false';

const INFO_CONTENT = {
  globalGuide: {
    title: 'AtmosPhotic Beta User Guide & Engine Overview',
    html: `
      <h4>1. Overview, Purpose &amp; Disclaimer</h4>
      <p>AtmosPhotic is a mobile-first Progressive Web App (PWA) designed for anyone interested in observing atmospheric and oceanographic phenomena, with a focus toward landscape and oceanographic photographers. It combines real-time atmospheric and oceanographic forecasts with custom predictive algorithms to calculate probabilistic opportunity scores (0–100%) across a 48-hour forward-looking horizon.</p>
      <p><strong>Disclaimer:</strong> AtmosPhotic predicts possible atmospheric conditions based on available Metocean (meteorological and oceanographic) data, but there is no way to ensure that the conditions will ever occur.</p>

      <h4>2. Quick-Start Workflow for Field Scouting</h4>
      <ul>
        <li><strong>Set Location &amp; Radius:</strong> Search a place, tap the map, or select a saved favorite; adjust the <strong>Spatial View</strong> radius so <strong>Swell / Wave</strong> and <strong>Tide Level</strong> (<code>↑</code> / <code>↓</code> / <code>→</code>) reflect whether tidal waters lie inside range.</li>
        <li><strong>Filter Favorite Watch Tags:</strong> Tag phenomena with <strong>\u{1F441}</strong> on a saved favorite and toggle <strong>Show Tagged / Show All</strong> on <strong>Your Favorite Locations</strong>.</li>
        <li><strong>Scan 48-Hour Horizon:</strong> Scrub the slider to inspect upcoming hours and solar phase badges; lock the slider (<code>🔓</code> / <code>🔒</code>) while touch-scrolling.</li>
        <li><strong>Check Scores, Trends &amp; Warnings:</strong> Spot cards scoring <strong>60% or higher</strong> (Teal border), score tiers (<strong>Teal</strong> 75–100%, <strong>Amber</strong> 50–74%, <strong>Slate gray</strong> 0–49%), trend arrows (<code>↑</code>, <code>↓</code>, <code>→</code>, <code>—</code>), and amber <strong>ℹ️</strong> warning buttons.</li>
        <li><strong>Verify Live Metrics:</strong> Review <strong>Air Temp</strong>, <strong>Dew Point</strong>, <strong>Dew Pt Spread</strong>, humidity, cloud cover, rain chance, wind/gusts, visibility, sun/moon times, and tide/swell before heading out.</li>
      </ul>

      <h4>3. Spatial View, Favorites &amp; 48-Hour Active Hour Triggers</h4>
      <p>Search, map taps, or GPS recentering update your active location and microclimate radius. Marine cards show <strong>Not Applicable</strong> when no tidal waters fall inside your radius. The 48-hour slider does not run a passive 60-minute wall-clock timer on its own—the active hour updates when you scrub the slider, change location/radius, or return to the foreground (preserving your hour offset).</p>

      <h4>4. Phenomena Groups &amp; Live Feed Metrics</h4>
      <ul>
        <li><strong>Golden &amp; Twilight Light:</strong> Sunrise/Sunset Color &amp; Burn, Burn Potential, Dawn/Dusk Blue Hour, Crepuscular Rays, Sunset Green Flash, and Water Reflections.</li>
        <li><strong>Mist &amp; Fog:</strong> Fog &amp; Low Mist and Valley Fog driven by high humidity, narrow dew point spread, and light winds.</li>
        <li><strong>Night Sky:</strong> Milky Way Clarity based on low cloud cover, high visibility, and low moonlight interference.</li>
        <li><strong>Storm Dynamics:</strong> Storm Light and Dramatic Storms / Golden Hour Light across cloud contrast, wind/rain, and pressure shifts.</li>
        <li><strong>Live Feed Reference:</strong> Tracks <strong>Air Temp</strong> (<code>°F</code>/<code>°C</code>), <strong>Dew Point</strong> (<code>°F</code>/<code>°C</code>), <strong>Dew Pt Spread</strong>, <strong>Humidity</strong>, <strong>High/Mid/Low Cloud</strong>, <strong>Chance of Rain</strong>, <strong>Wind Speed &amp; Gusts</strong>, <strong>Visibility</strong>, <strong>Sunrise/Sunset</strong>, <strong>Moonrise/Moonset</strong>, <strong>Moon Phase</strong>, and <strong>Swell / Wave</strong> &amp; <strong>Tide Level</strong> (<code>↑</code>/<code>↓</code>/<code>→</code>).</li>
      </ul>

      <h4>5. Offline PWA Caching, Cache Lock &amp; Release Notes</h4>
      <p>Service worker caching keeps static shell files (HTML, CSS, JS, manifest, release notes, and map assets) stored locally so the interface opens offline. Tap <strong>📦 Cache Lock</strong> in the header to freeze the active spot's 48-hour forecast and tidal status on your device—protecting it from eviction and skipping background overwrites until unlocked—or use <strong>📦 Cache All</strong> on <strong>Your Favorite Locations</strong> before heading off-grid. Tap the <strong>Beta v1.0.0</strong> badge anytime to view <code>README.md</code>.</p>
    `
  },
  locationBanner: {
    title: 'Active Monitoring Location & Offline Cache Lock',
    html: `
      <p>Displays the currently selected spot, regional classification, and exact GPS coordinates.</p>
      <p>On startup, AtmosPhotic restores your previously selected spot with cached forecast telemetry immediately, detects your current GPS location, or defaults to <strong>Fremont, CA</strong>.</p>
      <p><strong>📦 Cache Lock:</strong> Use the <strong>Cache Lock</strong> button in the header to pin the current 48-hour forecast snapshot for offline field use. Locked snapshots display an <strong>Offline Cache Locked</strong> badge with their saved timestamp and are not overwritten until unlocked.</p>
    `
  },
  spatialMap: {
    title: 'Interactive Spatial Map & Microclimate Radius Overlay',
    html: `
      <p>Powered by OpenStreetMap and Leaflet.js, this viewport displays your active coordinate pin surrounded by a shaded <strong>microclimate monitoring radius circle</strong>.</p>
      <ul>
        <li><strong>Distance Presets (1 mi, 5 mi, 10 mi):</strong> Resize the spatial footprint around your pin. AtmosPhotic also checks whether tidal ocean/bay waters lie within this radius.</li>
        <li><strong>Center on Current Location:</strong> Tap the crosshair button next to the radius controls to center the map on your device's GPS location.</li>
        <li><strong>Tap Anywhere for Instant Forecasts:</strong> Click or tap any spot on the map to relocate the pin and fetch a fresh 48-hour forecast.</li>
      </ul>
    `
  },
  predictionHorizon: {
    title: '48-Hour Prediction Horizon & Solar Range Slider',
    html: `
      <p>Drag the circular teal dot-with-halo thumb across the 48-hour horizon to inspect sky conditions, sun/moon cycles, and lighting hour by hour. Because the slider selects a single forecast hour (rather than an elapsed range), only the active hour dot is highlighted.</p>
      <h4>Solar Phase Color Rail</h4>
      <p>The background rail is computed dynamically from exact sunrise and sunset timestamps (sampled every 10 minutes across the 48-hour span) so every solar window appears at its true clock position:</p>
      <ul>
        <li><strong>Cobalt Blue (<code>#3b82f6</code>):</strong> <em>Dawn Blue Hour</em> (75 to 15 min before sunrise) and <em>Dusk Blue Hour</em> (15 to 75 min after sunset).</li>
        <li><strong>Amber (<code>#f59e0b</code>):</strong> <em>Sunrise Window</em> (15 min before to 45 min after sunrise).</li>
        <li><strong>Slate Sky (<code>#5b7ea1</code>):</strong> <em>Daytime</em> between the sunrise and sunset windows.</li>
        <li><strong>Burnt Orange (<code>#ea580c</code>):</strong> <em>Sunset Window</em> (45 min before to 15 min after sunset).</li>
        <li><strong>Deep Navy (<code>#0f172a</code>):</strong> <em>Night</em>.</li>
      </ul>
      <h4>Exact Event Tick Markers</h4>
      <ul>
        <li><strong>Vertical Orange Bars:</strong> Mark the exact calculated <em>Sunrise</em> and <em>Sunset</em> timestamps along the 48-hour axis. Hover over a tick on desktop to view its exact clock time.</li>
      </ul>
      <h4>What Triggers Active Hour Updates</h4>
      <p>Note that the app does not run a passive wall-clock timer every 60 minutes on its own to advance the slider automatically while you sit on the page—the active hour changes when you scrub the slider or when a location/foreground data reload occurs:</p>
      <ul>
        <li><strong>Slider Scrubbing:</strong> Dragging or tapping along the 48-hour timeline immediately recalculates phenomena scores and live metrics for that forecast hour.</li>
        <li><strong>Location &amp; Radius Changes:</strong> Selecting a search result, tapping the map, loading a favorite, or switching Spatial View radius presets reloads telemetry anchored to the current local hour.</li>
        <li><strong>Foreground Revalidation:</strong> Returning to the app from the background silently refreshes the 48-hour feed while preserving your selected hour offset.</li>
      </ul>
      <h4>Controls &amp; Solar Phase</h4>
      <ul>
        <li><strong>Slider Lock (🔓 / 🔒):</strong> Tap the lock button to freeze the slider at your chosen hour while scrolling the page on touchscreens.</li>
        <li><strong>Solar Phase Badge:</strong> Shows whether the active hourly forecast slot is in <em>Sunrise Window</em>, <em>Dawn Blue Hour</em>, <em>Daytime</em>, <em>Sunset Window</em>, <em>Dusk Blue Hour</em>, <em>Twilight</em>, or <em>Night</em>.</li>
      </ul>
    `
  },
  phenomenaOverview: {
    title: 'Grouped Phenomena Predictions & Common Terms',
    html: `
      <p>AtmosPhotic scores sky and weather conditions from <strong>0% to 100%</strong> across four groups: <strong>Golden &amp; Twilight Light</strong>, <strong>Mist &amp; Fog</strong>, <strong>Night Sky</strong>, and <strong>Storm Dynamics</strong>.</p>
      <h4>Prediction Score Bar Fill Colors &amp; Badge Classes</h4>
      <ul>
        <li><strong>Teal (75% – 100%):</strong> High opportunity.</li>
        <li><strong>Amber (50% – 74%):</strong> Moderate opportunity.</li>
        <li><strong>Slate gray (0% – 49%):</strong> Low / inactive window.</li>
        <li><strong>Phenomenon-card high-alert border highlight (&ge; 60%):</strong> Cards scoring <strong>60% or higher</strong> receive a <strong>Teal</strong> border highlight.</li>
      </ul>
      <h4>Trending Arrows</h4>
      <ul>
        <li><strong>↑</strong> Score increased by <strong>+5 pts or more</strong> compared to the previous forecast hour.</li>
        <li><strong>↓</strong> Score decreased by <strong>5 pts or more</strong> compared to the previous forecast hour.</li>
        <li><strong>→</strong> Score changed by less than 5 pts from the prior hour.</li>
        <li><strong>—</strong> Displayed on the starting hour where no prior forecast hour exists in the window.</li>
      </ul>
      <h4>Warnings, Watch Tags &amp; Common Terms</h4>
      <p>Phenomena with safety warnings highlight their <strong>ℹ️</strong> button in <strong>amber</strong> and display the warning inside their popover. When viewing a saved favorite location, tap the <strong>👁</strong> watch tag on individual phenomena to watch them and use the <strong>Show All / Show Tagged</strong> toggle on the Favorite Locations card.</p>
    `
  },
  metricsOverview: {
    title: 'Atmospheric, Solar, Lunar & Ocean Metrics Feed',
    html: `
      <p>Live hourly telemetry and astronomical cycles for the active pin coordinates:</p>
      <ul>
        <li><strong>Weather & Rain:</strong> Cloud layers, wind speed/gusts, humidity, dew point spread, visibility, and percentage chance of rain.</li>
        <li><strong>Sun & Moon Cycles:</strong> Local sunrise, sunset, moonrise, moonset, and lunar illumination/phase progression.</li>
        <li><strong>Tidal & Marine Conditions:</strong> Automatically marked <strong>Not Applicable</strong> when no tidal waters fall inside your active Spatial View radius.</li>
      </ul>
    `
  },
  favoritesSection: {
    title: 'Saved Favorite Locations',
    html: `
      <p>Locations bookmarked with the heart (<strong>❤️</strong>) button are saved persistently in your browser's local storage.</p>
      <p>Tap any saved favorite to load its forecast and scroll smoothly to the top of the page. You can rename or remove saved locations anytime.</p>
    `
  }
};

const METRIC_DEFINITIONS = {
  cloudHigh: {
    title: 'Clouds High (%) — >8 km / >26,000 ft',
    desc: 'Open-Meteo Forecast API high-altitude layer (above 8 km / 26,000 ft): cirrus, cirrostratus, and cirrocumulus. Thin, wispy high clouds catch low-angle dawn and dusk sunlight without blocking the sun itself.',
    ideal: 'Sunrise/Sunset Color & Burn: 25%–75% | Night Sky: < 10%'
  },
  cloudMid: {
    title: 'Clouds Mid (%) — 3–8 km / 10,000–26,000 ft',
    desc: 'Open-Meteo Forecast API mid-level layer (3–8 km / 10,000–26,000 ft): altocumulus and altostratus. Adds texture and dramatic contrast when breaks allow angled light through.',
    ideal: 'Dramatic Light & Burn Setup: 20%–65% | Night Sky: < 10%'
  },
  cloudLow: {
    title: 'Clouds Low (%) — 0–3 km / 0–10,000 ft',
    desc: 'Open-Meteo Forecast API low-level layer (up to 3 km / 10,000 ft): stratus, stratocumulus, cumulus, and fog. Heavy low clouds often block low-angle horizon light or obscure stars.',
    ideal: 'Open Horizon / Clear Night: < 20%'
  },
  rainChance: {
    title: 'Percentage Chance of Rain (%)',
    desc: 'Forecast probability of measurable precipitation during the selected hour from Open-Meteo.',
    ideal: 'Dry Observation: < 15% | Passing Showers / Storm Edge: 30%–70%'
  },
  windSpeed: {
    title: 'Wind Speed (10m)',
    desc: 'Surface wind speed. Calm air keeps water surfaces smooth for reflections and helps ground mist or valley fog stay intact.',
    ideal: 'Water Reflections & Fog: < 4 mph'
  },
  windGusts: {
    title: 'Wind Gusts',
    desc: 'Short-lived wind bursts. Gusty shifts often accompany passing fronts, convective cells, or choppy surface water.',
    ideal: 'Calm Surfaces: < 7 mph | Active Weather Shift: > 12 mph'
  },
  humidity: {
    title: 'Relative Humidity (%)',
    desc: 'How close the air is to moisture saturation. High humidity supports mist, fog formation, and rich atmospheric scattering.',
    ideal: 'Fog & Mist: ≥ 88%'
  },
  airTemp: {
    title: 'Air Temperature (°F / °C)',
    desc: 'Actual 2-meter surface air temperature forecast from Open-Meteo for the active location and hour.',
    ideal: 'Compare directly against Dew Point to gauge cooling toward saturation'
  },
  dewPoint: {
    title: 'Dew Point Temperature (°F / °C)',
    desc: 'Actual 2-meter dew point temperature—the temperature to which air must cool for water vapor to condense into mist, dew, or fog.',
    ideal: 'When Air Temp cools to within ~3°F (1.8°C) of Dew Point, fog/mist becomes likely'
  },
  dewPointDepression: {
    title: 'Dew Point Spread (°C)',
    desc: 'Difference between air temperature and dew point. A narrow spread means the air is near saturation and fog or low mist can condense.',
    ideal: 'Fog & Mist Formation: < 2.0°C'
  },
  visibility: {
    title: 'Atmospheric Visibility (km)',
    desc: 'How far you can see clearly through the lower atmosphere. Crisp air sharpens distant ridges, twilight bands, and night-sky stars.',
    ideal: 'Crisp Horizons & Night Sky: > 15 km'
  },
  sunriseTime: {
    title: 'Sunrise Time',
    desc: 'Local time when the upper edge of the sun appears above the horizon for the selected forecast day.',
    ideal: 'Arrive 30–45 minutes early for Dawn Blue Hour and Sunrise Color'
  },
  sunsetTime: {
    title: 'Sunset Time',
    desc: 'Local time when the upper edge of the sun disappears below the horizon for the selected forecast day.',
    ideal: 'Watch 30 minutes before through 45 minutes after for Sunset Color, Green Flash & Dusk Blue Hour'
  },
  moonriseTime: {
    title: 'Moonrise Time',
    desc: 'Local time when the moon rises above the horizon for the selected forecast date.',
    ideal: 'Rising full or gibbous moons look largest and warmest right near moonrise'
  },
  moonsetTime: {
    title: 'Moonset Time',
    desc: 'Local time when the moon sets below the horizon for the selected forecast date.',
    ideal: 'Once the moon sets, night skies darken noticeably for faint stars and Milky Way viewing'
  },
  moonPhaseProgress: {
    title: 'Moon Phase & Cycle Progression',
    desc: 'Shows the current lunar phase name, percentage of the lunar cycle completed (0% New → 50% Full → 100% New), and illuminated fraction.',
    ideal: 'Milky Way Clarity: New / Crescent (< 25% lit) | Moonlit Landscapes: Gibbous / Full'
  },
  waveHeight: {
    title: 'Swell / Wave Height',
    desc: 'Open-water wave/swell height for coastal or tidal waters within your Spatial View radius. Displays "Not Applicable" when no tidal waters fall inside the active radius.',
    ideal: 'Sheltered Reflections: low chop | Coastal Surf Drama: 3–8 ft'
  },
  tideLevel: {
    title: 'Tide Level & Stage Trend (NOAA CO-OPS · ↑ / ↓)',
    desc: 'Live harmonic tidal height in feet (MLLW datum, where 0.0 ft is average lower low water) and rising (↑) / falling (↓) / slack (→) stage trend from the nearest NOAA CO-OPS tide station when tidal waters lie within your Spatial View radius. Displays "Not Applicable" for inland areas without tidal waters inside the radius.',
    ideal: 'Active when tidal waters lie within your Spatial View radius (NOAA CO-OPS nearest station)'
  }
};

function safeInitStep(stepName, fn) {
  try {
    fn();
  } catch (err) {
    console.warn(`[AtmosPhotic] Init step "${stepName}" encountered an issue:`, err);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  safeInitStep('applyInfoMode', () => applyInfoMode(infoMode));
  safeInitStep('applyUnitSystem', () => applyUnitSystem(unitSystem, false));
  safeInitStep('applyPhenomenaScrollMode', () => applyPhenomenaScrollMode(independentPhenomenaScroll));
  safeInitStep('applyHorizonSliderLock', () => applyHorizonSliderLock(horizonSliderLocked));
  safeInitStep('updateRadiusPresetUI', () => updateRadiusPresetUI(monitoringRadiusMiles));
  safeInitStep('setupUniversalSearch', setupUniversalSearch);
  safeInitStep('setupFavorites', setupFavorites);
  safeInitStep('setupEventListeners', setupEventListeners);
  safeInitStep('setupForegroundRevalidation', setupForegroundRevalidation);
  safeInitStep('initObfuscatedContactEmail', initObfuscatedContactEmail);
  safeInitStep('resolveInitialLocation', resolveInitialLocation);
  safeInitStep('registerServiceWorker', registerServiceWorker);
});

/**
 * Lock / Unlock 48-Hour Prediction Horizon Slider
 */
function applyHorizonSliderLock(locked) {
  horizonSliderLocked = Boolean(locked);
  localStorage.setItem('atmosphotic_horizon_locked', String(horizonSliderLocked));

  const slider = document.getElementById('timeSlider');
  const wrap = document.getElementById('timeSliderWrap');
  const btn = document.getElementById('lockHorizonBtn');
  const icon = document.getElementById('lockHorizonIcon');
  const label = document.getElementById('lockHorizonLabel');

  if (slider) {
    slider.disabled = horizonSliderLocked;
  }
  if (wrap) {
    wrap.classList.toggle('slider-locked', horizonSliderLocked);
  }
  if (btn) {
    btn.classList.toggle('locked', horizonSliderLocked);
    btn.setAttribute('aria-pressed', String(horizonSliderLocked));
    btn.title = horizonSliderLocked
      ? 'Slider is locked to prevent accidental scrolling changes (tap to unlock)'
      : 'Lock slider to prevent accidental changes while scrolling';
  }
  if (icon) {
    icon.textContent = horizonSliderLocked ? '🔒' : '🔓';
  }
  if (label) {
    label.textContent = horizonSliderLocked ? 'Locked' : 'Unlocked';
  }
}

/**
 * Toggle Independent Scroll Viewport for Phenomena Predictions
 */
function applyPhenomenaScrollMode(enabled) {
  independentPhenomenaScroll = Boolean(enabled);
  localStorage.setItem('atmosphotic_phenomena_scroll', String(independentPhenomenaScroll));

  const shell = document.getElementById('phenomenaScrollShell');
  const workspace = document.getElementById('predictionFocusWorkspace');
  const toggleBtn = document.getElementById('togglePhenomenaScrollBtn');
  const toggleLabel = document.getElementById('togglePhenomenaScrollLabel');

  if (shell) {
    shell.classList.toggle('independent-scroll-active', independentPhenomenaScroll);
  }
  if (workspace) {
    workspace.classList.toggle('sticky-horizon-active', independentPhenomenaScroll);
  }
  if (toggleBtn) {
    toggleBtn.classList.toggle('active', independentPhenomenaScroll);
    toggleBtn.setAttribute('aria-pressed', String(independentPhenomenaScroll));
  }
  if (toggleLabel) {
    toggleLabel.textContent = independentPhenomenaScroll ? 'Scroll Pane' : 'Full List';
  }
}

/**
 * Stale-While-Revalidate Cache Helpers
 */
function getForecastCacheKey(lat, lng) {
  return `${Number(lat).toFixed(3)}_${Number(lng).toFixed(3)}`;
}

function readForecastCacheMap() {
  try {
    return JSON.parse(localStorage.getItem(FORECAST_CACHE_KEY) || '{}');
  } catch (e) {
    return {};
  }
}

function readLockedCacheMap() {
  try {
    return JSON.parse(localStorage.getItem(LOCKED_CACHE_KEY) || '{}');
  } catch (e) {
    return {};
  }
}

function writeLockedCacheMap(lockedMap) {
  try {
    localStorage.setItem(LOCKED_CACHE_KEY, JSON.stringify(lockedMap));
  } catch (e) {
    console.warn('Unable to persist locked forecast cache to localStorage:', e);
  }
}

function getLockedForecastEntry(lat, lng) {
  const lockedMap = readLockedCacheMap();
  const key = getForecastCacheKey(lat, lng);
  const entry = lockedMap[key];
  if (!entry || !Array.isArray(entry.forecast) || entry.forecast.length === 0) {
    return null;
  }
  return entry;
}

function isLocationCacheLocked(lat, lng) {
  return Boolean(getLockedForecastEntry(lat, lng));
}

function trimForecastToCurrentHour(entry) {
  if (!entry || !Array.isArray(entry.forecast) || entry.forecast.length === 0) {
    return null;
  }
  const localHourPrefix = getLocalHourPrefix();
  const currentIdx = entry.forecast.findIndex(item => item.timestamp && item.timestamp.startsWith(localHourPrefix));
  if (currentIdx > 0) {
    const trimmed = entry.forecast.slice(currentIdx);
    return trimmed.length > 0 ? { ...entry, forecast: trimmed } : entry;
  }
  return entry;
}

function getCachedForecast(lat, lng) {
  const lockedEntry = getLockedForecastEntry(lat, lng);
  if (lockedEntry) {
    return trimForecastToCurrentHour({ ...lockedEntry, isLocked: true });
  }

  const cacheMap = readForecastCacheMap();
  const key = getForecastCacheKey(lat, lng);
  const entry = cacheMap[key];
  if (!entry || !Array.isArray(entry.forecast) || entry.forecast.length === 0) {
    return null;
  }

  return trimForecastToCurrentHour(entry);
}

function saveCachedForecast(lat, lng, forecastArray) {
  if (!Array.isArray(forecastArray) || forecastArray.length === 0) return;
  try {
    const cacheMap = readForecastCacheMap();
    const key = getForecastCacheKey(lat, lng);
    cacheMap[key] = {
      updatedAt: Date.now(),
      forecast: forecastArray
    };

    const keys = Object.keys(cacheMap);
    if (keys.length > MAX_CACHED_LOCATIONS) {
      keys.sort((a, b) => (cacheMap[a].updatedAt || 0) - (cacheMap[b].updatedAt || 0));
      while (keys.length > MAX_CACHED_LOCATIONS) {
        const oldestKey = keys.shift();
        delete cacheMap[oldestKey];
      }
    }

    localStorage.setItem(FORECAST_CACHE_KEY, JSON.stringify(cacheMap));
  } catch (e) {
    console.warn('Unable to persist forecast cache to localStorage:', e);
  }
}

function formatCacheSavedTime(ts) {
  if (!ts) return '';
  try {
    const dt = new Date(ts);
    return dt.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '';
  }
}

function updateCacheLockUI() {
  const btn = document.getElementById('cacheLockToggleBtn');
  const icon = document.getElementById('cacheLockIcon');
  const label = document.getElementById('cacheLockLabel');
  const badge = document.getElementById('cacheLockStatusBadge');

  const lockedEntry = currentLoc ? getLockedForecastEntry(currentLoc.lat, currentLoc.lng) : null;
  const isLocked = Boolean(lockedEntry);

  if (btn) {
    btn.classList.toggle('locked', isLocked);
    btn.setAttribute('aria-pressed', String(isLocked));
    btn.title = isLocked
      ? 'Offline forecast snapshot is locked on this device (tap to unlock & resume live updates)'
      : 'Lock current 48-hour forecast snapshot for offline field use';
  }
  if (icon) {
    icon.textContent = isLocked ? '🔒' : '🔓';
  }
  if (label) {
    label.textContent = isLocked ? 'Locked' : 'Unlocked';
  }
  if (badge) {
    if (isLocked) {
      const savedStr = formatCacheSavedTime(lockedEntry.lockedAt || lockedEntry.updatedAt);
      badge.textContent = savedStr ? `Offline Cache Locked · ${savedStr}` : 'Offline Cache Locked';
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }
}

function lockForecastForLocation(loc, forecastArray, hasTidalWater, radiusMiles) {
  if (!loc || !Array.isArray(forecastArray) || forecastArray.length === 0) return false;
  const lockedMap = readLockedCacheMap();
  const key = getForecastCacheKey(loc.lat, loc.lng);
  const now = Date.now();
  lockedMap[key] = {
    name: loc.name,
    lockedAt: now,
    updatedAt: now,
    hasTidalWater: Boolean(hasTidalWater),
    radiusMiles: radiusMiles || monitoringRadiusMiles,
    forecast: forecastArray
  };
  writeLockedCacheMap(lockedMap);
  return true;
}

function unlockForecastForLocation(lat, lng) {
  const lockedMap = readLockedCacheMap();
  const key = getForecastCacheKey(lat, lng);
  if (lockedMap[key]) {
    delete lockedMap[key];
    writeLockedCacheMap(lockedMap);
  }
}

function toggleCurrentLocationCacheLock() {
  if (!currentLoc) return;
  const currentlyLocked = isLocationCacheLocked(currentLoc.lat, currentLoc.lng);

  if (currentlyLocked) {
    unlockForecastForLocation(currentLoc.lat, currentLoc.lng);
    updateCacheLockUI();
    renderFavoritesUI();
    loadWeatherDataForLocation(currentLoc, false, { silentBackground: true });
    return;
  }

  let forecastToLock = Array.isArray(currentLoc.forecast) && currentLoc.forecast.length > 0
    ? currentLoc.forecast
    : null;

  if (!forecastToLock) {
    const cached = getCachedForecast(currentLoc.lat, currentLoc.lng);
    if (cached && Array.isArray(cached.forecast) && cached.forecast.length > 0) {
      forecastToLock = cached.forecast;
    }
  }

  if (!forecastToLock) {
    openInfoModal(
      'No Forecast Ready to Lock',
      '<p>Wait for the 48-hour forecast to finish loading while online, then tap <strong>📦 Cache Lock</strong> to save it for offline use.</p>'
    );
    return;
  }

  lockForecastForLocation(currentLoc, forecastToLock, currentHasTidalWaterInRadius, monitoringRadiusMiles);
  updateCacheLockUI();
  renderFavoritesUI();
}

function getLocalHourPrefix() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hour = String(now.getHours()).padStart(2, '0');
  return `${year}-${month}-${day}T${hour}`;
}

/**
 * Tidal Water Presence Detection within Spatial View Radius
 * Uses Open-Meteo Elevation API at the center and 8 radial compass points on the
 * active Spatial View circle (0 m / <= 1 m elevation indicates ocean/tidal bay water).
 */
async function detectTidalWatersInRadius(lat, lng, radiusMiles) {
  const seq = ++tidalCheckSeq;
  const radiusKm = radiusMiles * 1.609344;
  const latRad = (lat * Math.PI) / 180;
  const dLat = radiusKm / 111.32;
  const dLng = radiusKm / (111.32 * Math.max(0.15, Math.cos(latRad)));

  const bearings = [0, 45, 90, 135, 180, 225, 270, 315];
  const sampleLats = [lat];
  const sampleLngs = [lng];

  // Sample both 50% radius and 100% radius perimeter points
  [0.5, 1.0].forEach(scale => {
    bearings.forEach(deg => {
      const rad = (deg * Math.PI) / 180;
      sampleLats.push(Number((lat + dLat * scale * Math.cos(rad)).toFixed(4)));
      sampleLngs.push(Number((lng + dLng * scale * Math.sin(rad)).toFixed(4)));
    });
  });

  try {
    const url = `https://api.open-meteo.com/v1/elevation?latitude=${sampleLats.join(',')}&longitude=${sampleLngs.join(',')}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Elevation check failed');
    const data = await res.json();
    if (seq !== tidalCheckSeq) return currentHasTidalWaterInRadius;

    const elevations = Array.isArray(data.elevation) ? data.elevation : [];
    // Sea-level / tidal estuary surfaces sit at <= 1m in DEM tiles
    const hasTidal = elevations.some(el => typeof el === 'number' && el <= 1.0);
    currentHasTidalWaterInRadius = hasTidal;
    return hasTidal;
  } catch (err) {
    if (seq === tidalCheckSeq) {
      currentHasTidalWaterInRadius = false;
    }
    return false;
  }
}

/**
 * Solar Position, Sunrise/Sunset Formatting, and Lunar Cycle/Rise/Set Calculations
 */
function parseLocalIsoMinutes(isoStr) {
  if (!isoStr || typeof isoStr !== 'string') return null;
  const parts = isoStr.split('T');
  if (parts.length < 2) return null;
  const timeParts = parts[1].split(':');
  if (timeParts.length < 2) return null;
  const h = parseInt(timeParts[0], 10);
  const m = parseInt(timeParts[1], 10);
  if (isNaN(h) || isNaN(m)) return null;
  return h * 60 + m;
}

function formatIsoClockTime(isoStr, fallbackMin) {
  if (isoStr && typeof isoStr === 'string' && isoStr.includes('T')) {
    const dt = new Date(isoStr);
    if (!isNaN(dt.getTime())) {
      return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  }
  if (typeof fallbackMin === 'number') {
    const h = Math.floor(((fallbackMin % 1440) + 1440) % 1440 / 60);
    const m = Math.round(((fallbackMin % 60) + 60) % 60);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return '--';
}

function formatMinutesAsClock(totalMinutes) {
  if (totalMinutes == null || isNaN(totalMinutes)) return 'No rise/set today';
  const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getDayOfYear(dateObj) {
  const start = new Date(dateObj.getFullYear(), 0, 0);
  const diff = (dateObj - start) + ((start.getTimezoneOffset() - dateObj.getTimezoneOffset()) * 60 * 1000);
  return Math.floor(diff / 86400000);
}

function computeSolarElevationDeg(dateObj, latDeg, lngDeg) {
  const dayOfYear = getDayOfYear(dateObj);
  const declRad = (23.44 * Math.PI / 180) * Math.sin((2 * Math.PI / 365) * (dayOfYear - 81));
  const latRad = latDeg * Math.PI / 180;

  const localHours = dateObj.getHours() + dateObj.getMinutes() / 60 + dateObj.getSeconds() / 3600;
  const standardMeridian = Math.round(lngDeg / 15) * 15;
  const solarTimeOffsetHours = (lngDeg - standardMeridian) * 4 / 60;
  const solarHour = localHours + solarTimeOffsetHours;
  const hourAngleRad = ((solarHour - 12) * 15) * Math.PI / 180;

  const sinAlt =
    Math.sin(latRad) * Math.sin(declRad) +
    Math.cos(latRad) * Math.cos(declRad) * Math.cos(hourAngleRad);

  return (Math.asin(Math.max(-1, Math.min(1, sinAlt))) * 180) / Math.PI;
}

/**
 * Computes lunar phase progression (0..1 cycle), illumination %, phase name,
 * and estimated local moonrise & moonset times for the given date & coordinates.
 */
function computeLunarContext(dateObj, latDeg, lngDeg) {
  // Reference New Moon: 2000-01-06 18:14 UTC
  const synodicMonth = 29.53058867;
  const refNewMoonMs = Date.UTC(2000, 0, 6, 18, 14, 0);
  const elapsedDays = (dateObj.getTime() - refNewMoonMs) / 86400000;
  const cycleFraction = ((elapsedDays % synodicMonth) + synodicMonth) % synodicMonth / synodicMonth; // 0 = New, 0.5 = Full
  const illuminationPct = Math.round(((1 - Math.cos(2 * Math.PI * cycleFraction)) / 2) * 100);

  let phaseName = 'New Moon';
  if (cycleFraction < 0.03 || cycleFraction >= 0.97) phaseName = 'New Moon';
  else if (cycleFraction < 0.22) phaseName = 'Waxing Crescent';
  else if (cycleFraction < 0.28) phaseName = 'First Quarter';
  else if (cycleFraction < 0.47) phaseName = 'Waxing Gibbous';
  else if (cycleFraction < 0.53) phaseName = 'Full Moon';
  else if (cycleFraction < 0.72) phaseName = 'Waning Gibbous';
  else if (cycleFraction < 0.78) phaseName = 'Last Quarter';
  else phaseName = 'Waning Crescent';

  // Approximate lunar transit & rise/set from lunar lag (~48.8 min/day relative to solar noon)
  const standardMeridian = Math.round(lngDeg / 15) * 15;
  const solarNoonMin = 12 * 60 - (lngDeg - standardMeridian) * 4;
  const lunarTransitMin = solarNoonMin + cycleFraction * 1440;

  // Approximate lunar declination & half-day arc
  const dayOfYear = getDayOfYear(dateObj);
  const sunDeclDeg = 23.44 * Math.sin((2 * Math.PI / 365) * (dayOfYear - 81));
  const moonDeclDeg = sunDeclDeg * Math.cos(2 * Math.PI * cycleFraction) + 5.14 * Math.sin(2 * Math.PI * cycleFraction);
  const latRad = (latDeg * Math.PI) / 180;
  const declRad = (moonDeclDeg * Math.PI) / 180;
  const cosH = Math.max(-0.85, Math.min(0.85, -Math.tan(latRad) * Math.tan(declRad)));
  const halfArcMin = ((Math.acos(cosH) * 180) / Math.PI) * 4;

  const moonriseMin = lunarTransitMin - halfArcMin;
  const moonsetMin = lunarTransitMin + halfArcMin;

  // Approximate lunar altitude angle to determine if moon is above or below horizon
  const localMin = dateObj.getHours() * 60 + dateObj.getMinutes();
  const hourAngleMin = ((localMin - lunarTransitMin + 720 + 1440) % 1440) - 720;
  const moonHourAngleRad = (hourAngleMin / 4) * (Math.PI / 180);
  const sinMoonAlt =
    Math.sin(latRad) * Math.sin(declRad) +
    Math.cos(latRad) * Math.cos(declRad) * Math.cos(moonHourAngleRad);
  const moonAltitudeDeg = (Math.asin(Math.max(-1, Math.min(1, sinMoonAlt))) * 180) / Math.PI;
  const isMoonAboveHorizon = moonAltitudeDeg > -0.5;

  return {
    cycleFraction,
    cyclePercent: Math.round(cycleFraction * 100),
    illuminationPct,
    phaseName,
    moonriseDisplay: formatMinutesAsClock(moonriseMin),
    moonsetDisplay: formatMinutesAsClock(moonsetMin),
    moonDeclinationDeg: (declRad * 180) / Math.PI,
    moonriseAzimuthDisplay: formatAzimuthDeg(computeRiseSetAzimuthDeg(latDeg, (declRad * 180) / Math.PI, true)),
    moonsetAzimuthDisplay: formatAzimuthDeg(computeRiseSetAzimuthDeg(latDeg, (declRad * 180) / Math.PI, false)),
    moonAltitudeDeg,
    isMoonAboveHorizon
  };
}

function formatAzimuthDeg(deg) {
  if (!Number.isFinite(deg)) return '--';
  const norm = ((deg % 360) + 360) % 360;
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const cardinal = dirs[Math.round(norm / 22.5) % 16];
  return `${Math.round(norm)}° ${cardinal}`;
}

function computeRiseSetAzimuthDeg(latDeg, declDeg, isRise) {
  const latRad = (latDeg * Math.PI) / 180;
  const declRad = (declDeg * Math.PI) / 180;
  const cosLat = Math.max(0.01, Math.cos(latRad));
  const cosAz = Math.max(-1, Math.min(1, Math.sin(declRad) / cosLat));
  const azRad = Math.acos(cosAz);
  const azDeg = (azRad * 180) / Math.PI;
  return isRise ? azDeg : (360 - azDeg);
}

function estimateSolarDeclinationDeg(dateObj) {
  const start = new Date(dateObj.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((dateObj - start) / 86400000);
  return 23.44 * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81));
}

function buildSolarContext(timestampStr, lat, lng, dailySunriseMap, dailySunsetMap) {
  const dateObj = new Date(timestampStr);
  const dayKey = timestampStr.slice(0, 10);
  const hourMinutes = dateObj.getHours() * 60 + dateObj.getMinutes();

  let sunriseMin = parseLocalIsoMinutes(dailySunriseMap[dayKey]);
  let sunsetMin = parseLocalIsoMinutes(dailySunsetMap[dayKey]);

  if (sunriseMin == null) sunriseMin = 6 * 60 + 45;
  if (sunsetMin == null) sunsetMin = 17 * 60 + 15;

  const sunriseDisplay = formatIsoClockTime(dailySunriseMap[dayKey], sunriseMin);
  const sunsetDisplay = formatIsoClockTime(dailySunsetMap[dayKey], sunsetMin);

  const minsFromSunrise = hourMinutes - sunriseMin;
  const minsFromSunset = hourMinutes - sunsetMin;
  const solarElevationDeg = computeSolarElevationDeg(dateObj, lat, lng);

  const isSunriseWindow = minsFromSunrise >= -55 && minsFromSunrise <= 45;
  const isSunsetWindow = minsFromSunset >= -45 && minsFromSunset <= 55;

  const isDawnBlueHour =
    (minsFromSunrise >= -75 && minsFromSunrise < -15) ||
    (minsFromSunrise < 0 && solarElevationDeg >= -10 && solarElevationDeg < -1.5);

  const isDuskBlueHour =
    (minsFromSunset > 15 && minsFromSunset <= 75) ||
    (minsFromSunset > 0 && solarElevationDeg < -1.5 && solarElevationDeg >= -10);

  let phaseLabel = 'Daytime';
  let phaseTone = 'day';

  if (isSunriseWindow) {
    phaseLabel = 'Sunrise Window';
    phaseTone = 'golden';
  } else if (isSunsetWindow) {
    phaseLabel = 'Sunset Window';
    phaseTone = 'golden';
  } else if (isDawnBlueHour) {
    phaseLabel = 'Dawn Blue Hour';
    phaseTone = 'twilight';
  } else if (isDuskBlueHour) {
    phaseLabel = 'Dusk Blue Hour';
    phaseTone = 'twilight';
  } else if (solarElevationDeg < -12) {
    phaseLabel = 'Night';
    phaseTone = 'night';
  } else if (solarElevationDeg < 0) {
    phaseLabel = 'Twilight';
    phaseTone = 'twilight';
  } else if (solarElevationDeg <= 8) {
    phaseLabel = 'Low-Angle Daylight';
    phaseTone = 'golden';
  }

  const isDaylight = solarElevationDeg > 0;
  const isNight = solarElevationDeg <= -12;
  const isTwilightOrHorizon = !isNight && (solarElevationDeg <= 8 || isSunriseWindow || isSunsetWindow);

  const solarDeclDeg = estimateSolarDeclinationDeg(dateObj);
  const sunriseAzimuthDisplay = formatAzimuthDeg(computeRiseSetAzimuthDeg(lat, solarDeclDeg, true));
  const sunsetAzimuthDisplay = formatAzimuthDeg(computeRiseSetAzimuthDeg(lat, solarDeclDeg, false));

  return {
    solarElevationDeg,
    minsFromSunrise,
    minsFromSunset,
    sunriseDisplay,
    sunsetDisplay,
    sunriseAzimuthDisplay,
    sunsetAzimuthDisplay,
    isSunriseWindow,
    isSunsetWindow,
    isDawnBlueHour,
    isDuskBlueHour,
    isDaylight,
    isNight,
    isTwilightOrHorizon,
    phaseLabel,
    phaseTone
  };
}

/**
 * Silent Background Revalidation on Foreground Return
 */
function setupForegroundRevalidation() {
  const triggerSilentRevalidate = () => {
    if (document.visibilityState !== 'visible') return;
    if (!currentLoc) return;

    const now = Date.now();
    if (isRevalidating || (now - lastRevalidationAt) < 15000) return;

    loadWeatherDataForLocation(currentLoc, false, { silentBackground: true });
  };

  document.addEventListener('visibilitychange', triggerSilentRevalidate);
  window.addEventListener('focus', triggerSilentRevalidate);
}

function resolveInitialLocation() {
  const savedLastLocRaw = localStorage.getItem('atmosphotic_last_location');
  if (savedLastLocRaw) {
    try {
      const parsedLoc = JSON.parse(savedLastLocRaw);
      if (parsedLoc && typeof parsedLoc.lat === 'number' && typeof parsedLoc.lng === 'number') {
        currentLoc = { ...parsedLoc, forecast: [] };
        initMap(currentLoc);
        loadWeatherDataForLocation(currentLoc, false);
        return;
      }
    } catch (e) {
      console.warn('Could not parse saved last location, falling back to geolocation.');
    }
  }

  initMap(FREMONT_FALLBACK_LOC);

  if ('geolocation' in navigator) {
    document.getElementById('locName').textContent = 'Locating Current Position...';
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLat = parseFloat(position.coords.latitude.toFixed(4));
        const userLng = parseFloat(position.coords.longitude.toFixed(4));
        const userLoc = {
          id: `user-gps-${userLat}-${userLng}`.replace(/\./g, '_'),
          name: 'Current Location',
          category: 'Device GPS Coordinates',
          lat: userLat,
          lng: userLng,
          description: 'Live atmospheric and marine telemetry at your current GPS position.',
          isMapPin: true,
          forecast: []
        };
        loadWeatherDataForLocation(userLoc, true);
      },
      (error) => {
        console.info('Geolocation unavailable or denied, defaulting to Fremont, CA:', error.message);
        loadWeatherDataForLocation({ ...FREMONT_FALLBACK_LOC }, false);
      },
      { timeout: 6000, maximumAge: 300000 }
    );
  } else {
    loadWeatherDataForLocation({ ...FREMONT_FALLBACK_LOC }, false);
  }
}

/**
 * Center Map & Load Telemetry for Current User GPS Position
 */
function centerOnCurrentUserLocation() {
  const locateBtn = document.getElementById('centerCurrentLocBtn');

  if (!('geolocation' in navigator)) {
    openInfoModal('Geolocation Unavailable', '<p>Your browser or device does not support GPS geolocation.</p>');
    return;
  }

  if (locateBtn) {
    locateBtn.classList.add('locating');
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      if (locateBtn) locateBtn.classList.remove('locating');

      const userLat = parseFloat(position.coords.latitude.toFixed(4));
      const userLng = parseFloat(position.coords.longitude.toFixed(4));
      const userLoc = {
        id: `user-gps-${userLat}-${userLng}`.replace(/\./g, '_'),
        name: 'Current Location',
        category: 'Device GPS Coordinates',
        lat: userLat,
        lng: userLng,
        description: 'Live atmospheric and marine telemetry at your current GPS position.',
        isMapPin: true,
        forecast: []
      };

      const searchInput = document.getElementById('locationSearchInput');
      if (searchInput) searchInput.value = '';

      loadWeatherDataForLocation(userLoc, true);
    },
    (error) => {
      if (locateBtn) locateBtn.classList.remove('locating');
      console.warn('Unable to retrieve current user location:', error.message);
      openInfoModal(
        'Location Access Needed',
        `<p>Unable to access your current GPS location (${error.message}). Please verify location permissions are enabled for this site in your browser settings.</p>`
      );
    },
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
  );
}

function persistLastLocation(loc) {
  if (!loc) return;
  const toSave = {
    id: loc.id,
    name: loc.name,
    category: loc.category,
    lat: loc.lat,
    lng: loc.lng,
    description: loc.description,
    isMapPin: loc.isMapPin || false
  };
  localStorage.setItem('atmosphotic_last_location', JSON.stringify(toSave));
}

function applyInfoMode(mode) {
  infoMode = mode === 'verbose' ? 'verbose' : 'streamlined';
  localStorage.setItem('atmosphotic_info_mode', infoMode);

  document.body.classList.remove('streamlined-mode', 'verbose-mode');
  document.body.classList.add(`${infoMode}-mode`);

  const conciseBtn = document.getElementById('modeStreamlinedBtn');
  const verboseBtn = document.getElementById('modeVerboseBtn');
  if (conciseBtn && verboseBtn) {
    conciseBtn.classList.toggle('active', infoMode === 'streamlined');
    verboseBtn.classList.toggle('active', infoMode === 'verbose');
  }
}

function applyUnitSystem(system, shouldRender = true) {
  unitSystem = system === 'metric' ? 'metric' : 'us';
  localStorage.setItem('atmosphotic_unit_system', unitSystem);

  const usBtn = document.getElementById('unitUsBtn');
  const metricBtn = document.getElementById('unitMetricBtn');
  if (usBtn && metricBtn) {
    usBtn.classList.toggle('active', unitSystem === 'us');
    metricBtn.classList.toggle('active', unitSystem === 'metric');
  }

  updateRadiusPresetUI(monitoringRadiusMiles);
  if (shouldRender && currentLoc && Array.isArray(currentLoc.forecast) && currentLoc.forecast.length > 0) {
    renderApp();
  }
}

function initMap(initialCenterLoc) {
  if (map) return;

  map = L.map('map').setView([initialCenterLoc.lat, initialCenterLoc.lng], 11);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);

  map.on('click', (e) => {
    const clickedLat = parseFloat(e.latlng.lat.toFixed(4));
    const clickedLng = parseFloat(e.latlng.lng.toFixed(4));

    const customPinLoc = {
      id: `pin-${clickedLat}-${clickedLng}`.replace(/\./g, '_'),
      name: `Dropped Map Pin (${clickedLat.toFixed(3)}°, ${clickedLng.toFixed(3)}°)`,
      category: 'Custom Map Coordinates',
      lat: clickedLat,
      lng: clickedLng,
      description: 'Selected directly via interactive Leaflet map tap/click.',
      isMapPin: true,
      forecast: []
    };

    document.getElementById('locationSearchInput').value = '';
    loadWeatherDataForLocation(customPinLoc, true);
  });

  window.addEventListener('resize', () => {
    if (map) {
      map.invalidateSize();
    }
  });
}

function updateMapMarkerAndRadius(fitToCircle = true) {
  if (!map || !currentLoc) return;

  if (currentMarker) {
    map.removeLayer(currentMarker);
  }
  if (radiusCircle) {
    map.removeLayer(radiusCircle);
  }

  const radiusMeters = monitoringRadiusMiles * MILES_TO_METERS;

  radiusCircle = L.circle([currentLoc.lat, currentLoc.lng], {
    radius: radiusMeters,
    color: '#00F5D4',
    weight: 2,
    opacity: 0.85,
    fillColor: '#00F5D4',
    fillOpacity: 0.12
  }).addTo(map);

  currentMarker = L.marker([currentLoc.lat, currentLoc.lng]).addTo(map)
    .bindPopup(`<b>${currentLoc.name}</b><br>${currentLoc.category}<br><small>${currentLoc.lat.toFixed(4)}°, ${currentLoc.lng.toFixed(4)}° · ${monitoringRadiusMiles} mi zone</small>`)
    .openPopup();

  if (fitToCircle) {
    map.fitBounds(radiusCircle.getBounds(), { padding: [20, 20], animate: true });
  } else {
    map.panTo([currentLoc.lat, currentLoc.lng], { animate: true });
  }
}

async function setMonitoringRadius(miles) {
  monitoringRadiusMiles = miles;
  localStorage.setItem('atmosphotic_radius_miles', String(miles));
  updateRadiusPresetUI(miles);
  updateMapMarkerAndRadius(true);

  if (currentLoc) {
    await detectTidalWatersInRadius(currentLoc.lat, currentLoc.lng, monitoringRadiusMiles);
    renderApp();
  }
}

function updateRadiusPresetUI(miles) {
  const isMetric = unitSystem === 'metric';
  const MI_TO_KM = 1.60934;

  document.querySelectorAll('.radius-btn').forEach(btn => {
    const btnMiles = parseFloat(btn.getAttribute('data-radius-miles'));
    btn.classList.toggle('active', btnMiles === miles);
    btn.textContent = isMetric
      ? `${(btnMiles * MI_TO_KM).toFixed(1).replace(/\.0$/, '')} km`
      : `${btnMiles} mi`;
  });

  const radiusLabel = document.getElementById('activeRadiusLabel');
  const areaLabel = document.getElementById('activeAreaLabel');
  if (radiusLabel) {
    radiusLabel.textContent = isMetric
      ? `${(miles * MI_TO_KM).toFixed(1)} km`
      : `${miles} mi`;
  }
  if (areaLabel) {
    if (isMetric) {
      const km = miles * MI_TO_KM;
      const areaSqKm = (Math.PI * km * km).toFixed(1);
      areaLabel.textContent = `~${areaSqKm} sq km`;
    } else {
      const areaSqMi = (Math.PI * miles * miles).toFixed(1);
      areaLabel.textContent = `~${areaSqMi} sq mi`;
    }
  }
}

/**
 * Stale-While-Revalidate Telemetry Loader
 */
function haversineMiles(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 3958.7613;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatNoaaDateParam(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

async function getNoaaTideStationsList() {
  try {
    const cachedRaw = localStorage.getItem(NOAA_STATIONS_CACHE_KEY);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw);
      if (parsed && Array.isArray(parsed.stations) && parsed.stations.length > 0 && (Date.now() - (parsed.fetchedAt || 0)) < 7 * 86400000) {
        return parsed.stations;
      }
    }
  } catch (e) {
    // Ignore cache parse error and fetch fresh metadata
  }

  const stationsUrl = 'https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations.json?type=tidepredictions';
  const res = await fetch(stationsUrl);
  if (!res.ok) {
    throw new Error(`NOAA station list status ${res.status}`);
  }
  const data = await res.json();
  const rawStations = Array.isArray(data.stations) ? data.stations : [];
  const compactStations = rawStations
    .filter(st => st && st.id && typeof st.lat === 'number' && typeof st.lng === 'number')
    .map(st => ({
      id: String(st.id),
      name: st.name || `Station ${st.id}`,
      state: st.state || '',
      lat: st.lat,
      lng: st.lng
    }));

  if (compactStations.length > 0) {
    try {
      localStorage.setItem(NOAA_STATIONS_CACHE_KEY, JSON.stringify({
        fetchedAt: Date.now(),
        stations: compactStations
      }));
    } catch (e) {
      // Ignore storage quota issues
    }
  }

  return compactStations;
}

async function findNearestNoaaTideStation(lat, lng, maxMiles = NOAA_MAX_STATION_MILES) {
  const stations = await getNoaaTideStationsList();
  let bestStation = null;
  let bestDist = Infinity;

  for (const st of stations) {
    const dist = haversineMiles(lat, lng, st.lat, st.lng);
    if (dist < bestDist) {
      bestDist = dist;
      bestStation = st;
    }
  }

  if (!bestStation || bestDist > maxMiles) {
    return null;
  }

  return {
    ...bestStation,
    distanceMiles: Number(bestDist.toFixed(1))
  };
}

async function fetchNoaaTidePredictionsForCoords(lat, lng) {
  try {
    const nearest = await findNearestNoaaTideStation(lat, lng, NOAA_MAX_STATION_MILES);
    if (!nearest) return null;

    const beginDate = new Date();
    beginDate.setDate(beginDate.getDate() - 1);
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 3);

    const params = new URLSearchParams({
      product: 'predictions',
      application: 'AtmosPhotic_PWA',
      begin_date: formatNoaaDateParam(beginDate),
      end_date: formatNoaaDateParam(endDate),
      datum: 'MLLW',
      station: nearest.id,
      time_zone: 'lst_ldt',
      units: 'english',
      interval: 'h',
      format: 'json'
    });

    const url = `https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?${params.toString()}`;
    const res = await fetch(url);
    if (!res.ok) return null;

    const data = await res.json();
    if (!data || !Array.isArray(data.predictions) || data.predictions.length === 0) {
      return null;
    }

    // Build lookup keyed by 'YYYY-MM-DDTHH' matching Open-Meteo hourly timestamp prefix
    const hourlyMap = {};
    data.predictions.forEach(pt => {
      if (!pt || !pt.t || pt.v == null) return;
      const val = parseFloat(pt.v);
      if (isNaN(val)) return;
      // NOAA format: "YYYY-MM-DD HH:MM"
      const isoHourPrefix = pt.t.replace(' ', 'T').slice(0, 13);
      hourlyMap[isoHourPrefix] = val;
    });

    if (Object.keys(hourlyMap).length === 0) return null;

    return {
      stationId: nearest.id,
      stationName: nearest.name,
      distanceMiles: nearest.distanceMiles,
      hourlyMap
    };
  } catch (err) {
    console.warn('NOAA CO-OPS tide lookup unavailable, checking fallback:', err);
    return null;
  }
}

async function fetchHourlyForecastForCoords(lat, lng) {
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&hourly=temperature_2m,cloudcover_low,cloudcover_mid,cloudcover_high,precipitation_probability,windspeed_10m,windgusts_10m,relativehumidity_2m,dewpoint_2m,visibility,surface_pressure&daily=sunrise,sunset&forecast_days=3&timezone=auto`;
  const marineUrl = `https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lng}&hourly=wave_height,swell_wave_height,swell_wave_period,sea_level_height_msl&timezone=auto`;

  const [weatherRes, marineRes, noaaTideFeed] = await Promise.all([
    fetch(weatherUrl),
    fetch(marineUrl).catch(() => null),
    fetchNoaaTidePredictionsForCoords(lat, lng)
  ]);

  if (!weatherRes.ok) {
    throw new Error(`Weather API status ${weatherRes.status}`);
  }

  const weatherData = await weatherRes.json();
  const marineData = marineRes && marineRes.ok ? await marineRes.json().catch(() => null) : null;

  const dailySunriseMap = {};
  const dailySunsetMap = {};
  if (weatherData.daily && Array.isArray(weatherData.daily.time)) {
    weatherData.daily.time.forEach((dayStr, i) => {
      if (weatherData.daily.sunrise && weatherData.daily.sunrise[i]) {
        dailySunriseMap[dayStr] = weatherData.daily.sunrise[i];
      }
      if (weatherData.daily.sunset && weatherData.daily.sunset[i]) {
        dailySunsetMap[dayStr] = weatherData.daily.sunset[i];
      }
    });
  }

  const times = weatherData.hourly.time;
  const localHourString = getLocalHourPrefix();

  let startIndex = times.findIndex(t => t.startsWith(localHourString));
  if (startIndex === -1) {
    startIndex = 0;
  }

  const hourlyForecast = [];

  for (let i = 0; i < 48 && (startIndex + i) < times.length; i++) {
    const idx = startIndex + i;
    const timeObj = new Date(times[idx]);
    const hourPrefix = times[idx].slice(0, 13);
    const prevHourPrefix = idx > 0 ? times[idx - 1].slice(0, 13) : null;

    const cloudLow = weatherData.hourly.cloudcover_low[idx] || 0;
    const cloudMid = weatherData.hourly.cloudcover_mid[idx] || 0;
    const cloudHigh = weatherData.hourly.cloudcover_high[idx] || 0;
    const rainChancePct = weatherData.hourly.precipitation_probability && weatherData.hourly.precipitation_probability[idx] != null
      ? Math.round(weatherData.hourly.precipitation_probability[idx])
      : 0;
    const windSpeed = weatherData.hourly.windspeed_10m[idx] || 2;
    const windGust = weatherData.hourly.windgusts_10m[idx] || 3;
    const humidity = weatherData.hourly.relativehumidity_2m[idx] || 60;

    const rawTempC = weatherData.hourly.temperature_2m && weatherData.hourly.temperature_2m[idx] != null
      ? weatherData.hourly.temperature_2m[idx]
      : 15;
    const rawDewPointC = weatherData.hourly.dewpoint_2m && weatherData.hourly.dewpoint_2m[idx] != null
      ? weatherData.hourly.dewpoint_2m[idx]
      : rawTempC - 3;

    const airTempC = Number(rawTempC.toFixed(1));
    const airTempF = Math.round((rawTempC * 9) / 5 + 32);
    const dewPointC = Number(rawDewPointC.toFixed(1));
    const dewPointF = Math.round((rawDewPointC * 9) / 5 + 32);
    const dewPointDepression = Math.max(0.1, rawTempC - rawDewPointC).toFixed(1);

    const visibilityKm = (weatherData.hourly.visibility ? weatherData.hourly.visibility[idx] / 1000 : 15);
    const pressure = weatherData.hourly.surface_pressure ? weatherData.hourly.surface_pressure[idx] : 1013;
    const pressureTrend = idx > 0 ? pressure - weatherData.hourly.surface_pressure[idx - 1] : 0;

    const rawMarineWave = marineData && marineData.hourly && marineData.hourly.wave_height ? marineData.hourly.wave_height[idx] : null;
    const hasWaveFeed = rawMarineWave != null && !isNaN(rawMarineWave);
    const waveHeightFt = hasWaveFeed ? (rawMarineWave * 3.28084).toFixed(1) : null;

    // Live Tide Height: Primary = NOAA CO-OPS nearest station (MLLW ft), Fallback = Open-Meteo sea_level_height_msl (ft)
    let tideNumeric = null;
    let prevTideNumeric = null;
    let tideSourceLabel = null;

    if (noaaTideFeed && noaaTideFeed.hourlyMap[hourPrefix] != null) {
      tideNumeric = noaaTideFeed.hourlyMap[hourPrefix];
      prevTideNumeric = prevHourPrefix && noaaTideFeed.hourlyMap[prevHourPrefix] != null
        ? noaaTideFeed.hourlyMap[prevHourPrefix]
        : null;
      tideSourceLabel = `NOAA ${noaaTideFeed.stationName} (${noaaTideFeed.distanceMiles} mi)`;
    } else if (marineData && marineData.hourly && Array.isArray(marineData.hourly.sea_level_height_msl) && marineData.hourly.sea_level_height_msl[idx] != null) {
      const rawMsl = marineData.hourly.sea_level_height_msl[idx];
      if (!isNaN(rawMsl)) {
        tideNumeric = rawMsl * 3.28084;
        const prevMsl = idx > 0 ? marineData.hourly.sea_level_height_msl[idx - 1] : null;
        prevTideNumeric = prevMsl != null && !isNaN(prevMsl) ? prevMsl * 3.28084 : null;
        tideSourceLabel = 'Open-Meteo Marine Sea Level';
      }
    }

    const hasMarineFeed = Boolean(hasWaveFeed || tideNumeric != null);
    const tideHeightFt = tideNumeric != null ? tideNumeric.toFixed(1) : null;
    let tideTrendArrow = '→';
    let tideTrendLabel = 'Slack / Steady Tide';
    if (tideNumeric != null && prevTideNumeric != null) {
      const tideDelta = tideNumeric - prevTideNumeric;
      if (tideDelta > 0.12) {
        tideTrendArrow = '↑';
        tideTrendLabel = 'Rising Tide';
      } else if (tideDelta < -0.12) {
        tideTrendArrow = '↓';
        tideTrendLabel = 'Falling Tide';
      }
    }

    const solar = buildSolarContext(times[idx], lat, lng, dailySunriseMap, dailySunsetMap);
    const lunar = computeLunarContext(timeObj, lat, lng);

    hourlyForecast.push({
      timestamp: times[idx],
      hourDisplay: timeObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      dateDisplay: timeObj.toLocaleDateString([], { month: 'short', day: 'numeric' }),
      airTempC,
      airTempF,
      dewPointC,
      dewPointF,
      cloudLow,
      cloudMid,
      cloudHigh,
      rainChancePct,
      windSpeed,
      windGust,
      humidity,
      dewPointDepression,
      visibilityKm: Math.round(visibilityKm),
      hasMarineFeed,
      waveHeightFt,
      tideHeightFt,
      tideTrendArrow,
      tideTrendLabel,
      tideSourceLabel,
      moonPhase: lunar.illuminationPct / 100,
      pressureTrend,
      solar,
      lunar
    });
  }

  return hourlyForecast;
}

async function cacheAllFavoritesForOffline() {
  if (!Array.isArray(favorites) || favorites.length === 0) return;
  const btn = document.getElementById('cacheAllFavoritesBtn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Caching...';
  }

  let lockedCount = 0;
  for (const fav of favorites) {
    try {
      const forecast = await fetchHourlyForecastForCoords(fav.lat, fav.lng);
      const hasTidal = await detectTidalWatersInRadius(fav.lat, fav.lng, monitoringRadiusMiles);
      saveCachedForecast(fav.lat, fav.lng, forecast);
      lockForecastForLocation(fav, forecast, hasTidal, monitoringRadiusMiles);
      if (currentLoc && currentLoc.id === fav.id) {
        currentLoc.forecast = forecast;
        currentHasTidalWaterInRadius = hasTidal;
      }
      lockedCount++;
    } catch (err) {
      console.warn(`Failed to cache favorite ${fav.name}:`, err);
    }
  }

  if (btn) {
    btn.disabled = false;
  }
  updateCacheLockUI();
  renderFavoritesUI();
  if (currentLoc && currentLoc.forecast && currentLoc.forecast.length > 0) {
    renderApp();
  }

  openInfoModal(
    'Offline Favorites Snapshot Complete',
    `<p>Locked 48-hour offline forecast snapshots for <strong>${lockedCount} of ${favorites.length}</strong> saved favorite location${favorites.length === 1 ? '' : 's'}.</p><p>Each locked favorite now displays a <strong>📦</strong> badge and will stay cached on your device until unlocked.</p>`
  );
}

async function loadWeatherDataForLocation(loc, saveAsLast = true, options = {}) {
  const { silentBackground = false } = options;

  const existingFav = favorites.find(f => f.id === loc.id);
  if (existingFav) {
    loc.name = existingFav.name;
  }

  currentLoc = loc;
  if (saveAsLast) {
    persistLastLocation(loc);
  }

  const lockedEntry = getLockedForecastEntry(loc.lat, loc.lng);
  const cachedEntry = getCachedForecast(loc.lat, loc.lng);
  const hasStaleCache = Boolean(cachedEntry && cachedEntry.forecast && cachedEntry.forecast.length > 0);

  if (lockedEntry && hasStaleCache) {
    currentHasTidalWaterInRadius = Boolean(lockedEntry.hasTidalWater);
    if (!silentBackground) {
      loc.forecast = cachedEntry.forecast;
      currentLoc = loc;
      currentHourIdx = 0;

      const slider = document.getElementById('timeSlider');
      slider.min = 0;
      slider.max = loc.forecast.length - 1;
      slider.value = 0;

      updateMapMarkerAndRadius(true);
      renderApp();
    } else {
      updateCacheLockUI();
    }
    return;
  }

  // Trigger tidal water presence check within the active Spatial View radius
  detectTidalWatersInRadius(loc.lat, loc.lng, monitoringRadiusMiles).then(() => {
    if (currentLoc && currentLoc.id === loc.id && currentLoc.forecast && currentLoc.forecast.length > 0) {
      renderMetricsBreakdown(currentLoc.forecast[currentHourIdx]);
    }
  });

  if (hasStaleCache && !silentBackground) {
    loc.forecast = cachedEntry.forecast;
    currentLoc = loc;
    currentHourIdx = 0;

    const slider = document.getElementById('timeSlider');
    slider.min = 0;
    slider.max = loc.forecast.length - 1;
    slider.value = 0;

    updateMapMarkerAndRadius(true);
    renderApp();
  } else if (!silentBackground) {
    document.getElementById('locName').textContent = loc.name + ' (Fetching Live Data...)';
    document.getElementById('locCategory').textContent = loc.category;
    document.getElementById('locDescription').textContent = loc.description;
    document.getElementById('locCoords').textContent = `${loc.lat.toFixed(4)}°N, ${loc.lng.toFixed(4)}°W`;
    updateCacheLockUI();
    updateMapMarkerAndRadius(true);
  }

  isRevalidating = true;
  const requestLocId = loc.id;

  try {
    const hourlyForecast = await fetchHourlyForecastForCoords(loc.lat, loc.lng);

    saveCachedForecast(loc.lat, loc.lng, hourlyForecast);
    lastRevalidationAt = Date.now();

    if (currentLoc && currentLoc.id === requestLocId) {
      const preservedHourIdx = silentBackground
        ? Math.min(currentHourIdx, hourlyForecast.length - 1)
        : 0;

      currentLoc.forecast = hourlyForecast;
      currentHourIdx = preservedHourIdx;

      const slider = document.getElementById('timeSlider');
      slider.min = 0;
      slider.max = hourlyForecast.length - 1;
      slider.value = preservedHourIdx;

      renderApp();
    }
  } catch (err) {
    console.warn('Background telemetry revalidation failed (using cached data if available):', err);
    if (!hasStaleCache && !silentBackground && currentLoc && currentLoc.id === requestLocId) {
      document.getElementById('locName').textContent = loc.name + ' (Offline · No Cached Forecast)';
    }
  } finally {
    isRevalidating = false;
  }
}

function setupUniversalSearch() {
  const searchInput = document.getElementById('locationSearchInput');
  const dropdown = document.getElementById('searchResultsDropdown');
  let lastSearchedQuery = '';

  async function executeLocationSearch(rawQuery) {
    const query = rawQuery.trim();
    if (query.length < 2) {
      lastSearchedQuery = '';
      dropdown.classList.add('hidden');
      dropdown.innerHTML = '';
      return;
    }

    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
      const res = await fetch(url);
      const data = await res.json();

      // Ignore stale responses if the user continued typing
      if (searchInput.value.trim() !== query) return;

      lastSearchedQuery = query;

      if (!data.results || data.results.length === 0) {
        dropdown.innerHTML = `
          <div class="search-result-item">
            <div class="search-result-title">No named locations found</div>
            <div class="search-result-cat">Tip: Search a nearby town or tap directly on the map below</div>
          </div>`;
        dropdown.classList.remove('hidden');
        return;
      }

      dropdown.innerHTML = data.results.map(place => {
        const region = place.admin1 || place.country || '';
        return `
          <div class="search-result-item" 
               data-name="${place.name}" 
               data-lat="${place.latitude}" 
               data-lng="${place.longitude}" 
               data-region="${region}">
            <div class="search-result-title">${place.name}</div>
            <div class="search-result-cat">${region} (${place.latitude.toFixed(2)}°, ${place.longitude.toFixed(2)}°)</div>
          </div>
        `;
      }).join('');

      dropdown.classList.remove('hidden');
    } catch (err) {
      console.error('Geocoding search failed:', err);
    }
  }

  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.trim();
    clearTimeout(searchTimeout);

    if (query.length < 2) {
      lastSearchedQuery = '';
      dropdown.classList.add('hidden');
      dropdown.innerHTML = '';
      return;
    }

    searchTimeout = setTimeout(() => {
      executeLocationSearch(query);
    }, 300);
  });

  searchInput.addEventListener('focus', () => {
    const query = searchInput.value.trim();
    if (query.length < 2) return;

    if (query === lastSearchedQuery && dropdown.innerHTML.trim() !== '') {
      dropdown.classList.remove('hidden');
    } else {
      clearTimeout(searchTimeout);
      executeLocationSearch(query);
    }
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      clearTimeout(searchTimeout);
      executeLocationSearch(searchInput.value);
    }
  });

  dropdown.addEventListener('click', (e) => {
    const item = e.target.closest('.search-result-item');
    if (!item) return;

    const name = item.getAttribute('data-name');
    const lat = parseFloat(item.getAttribute('data-lat'));
    const lng = parseFloat(item.getAttribute('data-lng'));
    const region = item.getAttribute('data-region');

    if (name && !isNaN(lat) && !isNaN(lng)) {
      const selectedLocation = {
        id: name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
        name: name,
        category: region || 'Geocoded Location',
        lat: lat,
        lng: lng,
        description: `Searched location in ${region}.`,
        isMapPin: false,
        forecast: []
      };

      searchInput.value = name;
      lastSearchedQuery = name;
      dropdown.classList.add('hidden');
      loadWeatherDataForLocation(selectedLocation, true);
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-container')) {
      dropdown.classList.add('hidden');
    }
  });

  searchInput.addEventListener('search', () => {
    if (searchInput.value.trim() === '') {
      lastSearchedQuery = '';
      dropdown.innerHTML = '';
    }
    dropdown.classList.add('hidden');
  });
}

function setupFavorites() {
  const favBtn = document.getElementById('favoriteToggleBtn');
  
  favBtn.addEventListener('click', () => {
    if (!currentLoc) return;
    const idx = favorites.findIndex(f => f.id === currentLoc.id);
    if (idx >= 0) {
      favorites.splice(idx, 1);
      localStorage.setItem('atmosphotic_favorites', JSON.stringify(favorites));
      renderFavoritesUI();
    } else {
      openFavoriteTitleModal(currentLoc, false);
    }
  });

  renderFavoritesUI();
}

function openFavoriteTitleModal(locObj, isRename = false) {
  editingFavoriteId = isRename ? locObj.id : null;
  const modal = document.getElementById('favoriteModal');
  const titleHeading = document.getElementById('favModalTitle');
  const input = document.getElementById('customFavTitleInput');
  const coordsPreview = document.getElementById('favModalCoordsPreview');

  titleHeading.textContent = isRename ? 'Rename Favorite Location' : 'Title & Save Favorite Location';
  input.value = locObj.isMapPin && !isRename ? '' : locObj.name;
  coordsPreview.textContent = `Coordinates: ${locObj.lat.toFixed(4)}°N, ${locObj.lng.toFixed(4)}°W (${locObj.category})`;

  modal.classList.remove('hidden');
  setTimeout(() => input.focus(), 50);
}

function closeFavoriteTitleModal() {
  document.getElementById('favoriteModal').classList.add('hidden');
  editingFavoriteId = null;
}

function confirmFavoriteSave() {
  const input = document.getElementById('customFavTitleInput');
  const rawTitle = input.value.trim();

  if (editingFavoriteId) {
    const target = favorites.find(f => f.id === editingFavoriteId);
    if (target && rawTitle) {
      target.name = rawTitle;
      if (currentLoc && currentLoc.id === target.id) {
        currentLoc.name = rawTitle;
        document.getElementById('locName').textContent = rawTitle;
        persistLastLocation(currentLoc);
        updateMapMarkerAndRadius(false);
      }
    }
  } else if (currentLoc) {
    const finalName = rawTitle || currentLoc.name;
    currentLoc.name = finalName;
    favorites.push({
      id: currentLoc.id,
      name: finalName,
      category: currentLoc.category,
      lat: currentLoc.lat,
      lng: currentLoc.lng,
      description: currentLoc.description,
      isMapPin: currentLoc.isMapPin || false,
      watchedPhenomena: [],
      forecast: []
    });
    document.getElementById('locName').textContent = finalName;
    persistLastLocation(currentLoc);
    updateMapMarkerAndRadius(false);
  }

  saveFavoritesToStorage();
  closeFavoriteTitleModal();
  renderFavoritesUI();
}

function findFavoriteForLocation(loc) {
  if (!loc) return null;
  const byId = favorites.find(f => f.id === loc.id);
  if (byId) return byId;
  return favorites.find(
    f => Math.abs(Number(f.lat) - Number(loc.lat)) < 0.0005 && Math.abs(Number(f.lng) - Number(loc.lng)) < 0.0005
  ) || null;
}

function saveFavoritesToStorage() {
  const sanitized = favorites.map(f => ({
    ...f,
    watchedPhenomena: Array.isArray(f.watchedPhenomena) ? [...new Set(f.watchedPhenomena)] : []
  }));
  favorites = sanitized;
  localStorage.setItem('atmosphotic_favorites', JSON.stringify(favorites));
}

function togglePhenomenonWatchTag(phenomId) {
  if (!currentLoc) return;
  const favIndex = favorites.findIndex(f => f.id === currentLoc.id);
  if (favIndex < 0) return;

  const targetFav = favorites[favIndex];
  const currentTags = Array.isArray(targetFav.watchedPhenomena) ? [...targetFav.watchedPhenomena] : [];
  const tagIdx = currentTags.indexOf(phenomId);

  if (tagIdx >= 0) {
    currentTags.splice(tagIdx, 1);
  } else {
    currentTags.push(phenomId);
  }

  favorites[favIndex] = {
    ...targetFav,
    watchedPhenomena: currentTags
  };
  saveFavoritesToStorage();
  renderApp();
}

function renderFavoritesUI() {
  const favBtn = document.getElementById('favoriteToggleBtn');
  const favBadge = document.getElementById('favStatusBadge');
  const filterToggleBtn = document.getElementById('toggleFavoriteFilterBtn');
  const listEl = document.getElementById('favoritesList');

  const activeFav = currentLoc ? favorites.find(f => f.id === currentLoc.id) : null;
  const isFav = Boolean(activeFav);

  if (isFav) {
    favBtn.classList.add('active');
    favBadge.classList.remove('hidden');
  } else {
    favBtn.classList.remove('active');
    favBadge.classList.add('hidden');
  }

  if (filterToggleBtn) {
    if (isFav) {
      filterToggleBtn.classList.remove('hidden');
      const watchedCount = Array.isArray(activeFav.watchedPhenomena) ? activeFav.watchedPhenomena.length : 0;
      filterToggleBtn.setAttribute('aria-pressed', String(showOnlyTaggedForFavorite));
      filterToggleBtn.textContent = showOnlyTaggedForFavorite
        ? '\u{1F441} Show All'
        : '\u{1F441} Show Tagged';
      filterToggleBtn.title = showOnlyTaggedForFavorite
        ? `Showing ${watchedCount} tagged phenomena for ${activeFav.name} (tap to Show All)`
        : `Showing all phenomena for ${activeFav.name} (${watchedCount} tagged — tap to Show Tagged)`;
      filterToggleBtn.classList.toggle('active', showOnlyTaggedForFavorite);
    } else {
      filterToggleBtn.classList.add('hidden');
    }
  }

  const cacheAllBtn = document.getElementById('cacheAllFavoritesBtn');
  if (cacheAllBtn) {
    if (favorites.length > 0) {
      cacheAllBtn.classList.remove('hidden');
      cacheAllBtn.textContent = '📦 Cache All';
    } else {
      cacheAllBtn.classList.add('hidden');
    }
  }

  const hubRenameBtn = document.getElementById('hubRenameFavBtn');
  const hubDeleteBtn = document.getElementById('hubDeleteFavBtn');
  if (hubRenameBtn) hubRenameBtn.classList.toggle('hidden', !isFav);
  if (hubDeleteBtn) hubDeleteBtn.classList.toggle('hidden', !isFav);

  if (typeof syncFavoritesSelect === 'function') syncFavoritesSelect();
  if (!listEl) return;
  if (favorites.length === 0) {
    listEl.innerHTML = `<p class="subtext">No favorites added yet. Search or tap any spot on the map, then tap ❤️ to title and save it.</p>`;
    return;
  }

  listEl.innerHTML = favorites.map(fav => {
    const watchedCount = Array.isArray(fav.watchedPhenomena) ? fav.watchedPhenomena.length : 0;
    const watchSummary = watchedCount > 0 ? ` · 👁 ${watchedCount} watched` : '';
    const isFavLocked = isLocationCacheLocked(fav.lat, fav.lng);
    const lockTag = isFavLocked ? ' <span title="Offline Cache Locked">📦</span>' : '';
    return `
      <div class="fav-item" data-id="${fav.id}">
        <div class="fav-item-info">
          <div class="fav-item-title">${fav.name}${lockTag}</div>
          <div class="subtext">${fav.category} · (${fav.lat.toFixed(3)}°, ${fav.lng.toFixed(3)}°)${watchSummary}</div>
        </div>
        <div class="fav-item-actions">
          <button class="fav-rename-btn" data-action="rename" data-id="${fav.id}" title="Rename Favorite">Rename</button>
          <button class="fav-delete-btn" data-action="delete" data-id="${fav.id}" title="Remove Favorite">✕</button>
        </div>
      </div>
    `;
  }).join('');

  listEl.querySelectorAll('.fav-item').forEach(el => {
    el.addEventListener('click', (e) => {
      const actionBtn = e.target.closest('button');
      const id = el.getAttribute('data-id');

      if (actionBtn) {
        e.stopPropagation();
        const action = actionBtn.getAttribute('data-action');
        if (action === 'rename') {
          const target = favorites.find(f => f.id === id);
          if (target) openFavoriteTitleModal(target, true);
        } else if (action === 'delete') {
          favorites = favorites.filter(f => f.id !== id);
          localStorage.setItem('atmosphotic_favorites', JSON.stringify(favorites));
          renderFavoritesUI();
        }
        return;
      }

      const target = favorites.find(f => f.id === id);
      if (target) {
        clearLocationSearchField(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        loadWeatherDataForLocation({ ...target, watchedPhenomena: Array.isArray(target.watchedPhenomena) ? [...target.watchedPhenomena] : [], forecast: [] }, true);
      }
    });
  });
}

function openInfoModal(title, htmlContent) {
  document.getElementById('infoModalTitle').textContent = title;
  document.getElementById('infoModalBody').innerHTML = htmlContent;
  document.getElementById('infoModal').classList.remove('hidden');
}

function closeInfoModal() {
  document.getElementById('infoModal').classList.add('hidden');
}

function setupEventListeners() {
  document.getElementById('timeSlider').addEventListener('input', (e) => {
    if (horizonSliderLocked) {
      e.target.value = currentHourIdx;
      return;
    }
    currentHourIdx = parseInt(e.target.value, 10);
    renderApp();
  });

  const lockBtn = document.getElementById('lockHorizonBtn');
  if (lockBtn) {
    lockBtn.addEventListener('click', () => {
      applyHorizonSliderLock(!horizonSliderLocked);
    });
  }

  const cacheLockBtn = document.getElementById('cacheLockToggleBtn');
  if (cacheLockBtn) {
    cacheLockBtn.addEventListener('click', toggleCurrentLocationCacheLock);
  }

  const cacheAllFavBtn = document.getElementById('cacheAllFavoritesBtn');
  if (cacheAllFavBtn) {
    cacheAllFavBtn.addEventListener('click', cacheAllFavoritesForOffline);
  }

  document.getElementById('modeStreamlinedBtn').addEventListener('click', () => applyInfoMode('streamlined'));
  document.getElementById('modeVerboseBtn').addEventListener('click', () => applyInfoMode('verbose'));

  const unitUsBtn = document.getElementById('unitUsBtn');
  const unitMetricBtn = document.getElementById('unitMetricBtn');
  if (unitUsBtn) unitUsBtn.addEventListener('click', () => applyUnitSystem('us'));
  if (unitMetricBtn) unitMetricBtn.addEventListener('click', () => applyUnitSystem('metric'));

  const toggleScrollBtn = document.getElementById('togglePhenomenaScrollBtn');
  if (toggleScrollBtn) {
    toggleScrollBtn.addEventListener('click', () => {
      applyPhenomenaScrollMode(!independentPhenomenaScroll);
    });
  }

  document.querySelectorAll('.radius-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const miles = parseFloat(btn.getAttribute('data-radius-miles'));
      if (!isNaN(miles)) {
        setMonitoringRadius(miles);
      }
    });
  });

  const centerLocBtn = document.getElementById('centerCurrentLocBtn');
  if (centerLocBtn) {
    centerLocBtn.addEventListener('click', centerOnCurrentUserLocation);
  }

  document.getElementById('globalHelpBtn').addEventListener('click', () => {
    openInfoModal(INFO_CONTENT.globalGuide.title, INFO_CONTENT.globalGuide.html);
  });

  const versionBtn = document.getElementById('versionBadgeBtn');
  if (versionBtn) {
    versionBtn.addEventListener('click', openReadmeModal);
  }

  const userGuideBtn = document.getElementById('userGuideBtn');
  if (userGuideBtn) {
    userGuideBtn.addEventListener('click', openUserGuideModal);
  }

  const closeUserGuideBtn = document.getElementById('closeUserGuideModalBtn');
  if (closeUserGuideBtn) {
    closeUserGuideBtn.addEventListener('click', closeUserGuideModal);
  }

  const userGuideModal = document.getElementById('userGuideModal');
  if (userGuideModal) {
    userGuideModal.addEventListener('click', (e) => {
      if (e.target.id === 'userGuideModal') closeUserGuideModal();
    });
  }

  const userGuideSearchInput = document.getElementById('userGuideSearchInput');
  if (userGuideSearchInput) {
    userGuideSearchInput.addEventListener('input', (e) => {
      filterUserGuideSections(e.target.value);
    });
  }

  const toggleFavFilterBtn = document.getElementById('toggleFavoriteFilterBtn');
  if (toggleFavFilterBtn) {
    toggleFavFilterBtn.addEventListener('click', () => {
      showOnlyTaggedForFavorite = !showOnlyTaggedForFavorite;
      localStorage.setItem('atmosphotic_fav_tagged_only', String(showOnlyTaggedForFavorite));
      renderApp();
    });
  }

  document.getElementById('closeInfoModalBtn').addEventListener('click', closeInfoModal);
  document.getElementById('infoModal').addEventListener('click', (e) => {
    if (e.target.id === 'infoModal') closeInfoModal();
  });

  document.getElementById('closeFavModalBtn').addEventListener('click', closeFavoriteTitleModal);
  document.getElementById('cancelFavSaveBtn').addEventListener('click', closeFavoriteTitleModal);
  document.getElementById('confirmFavSaveBtn').addEventListener('click', confirmFavoriteSave);
  document.getElementById('customFavTitleInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') confirmFavoriteSave();
  });
  document.getElementById('favoriteModal').addEventListener('click', (e) => {
    if (e.target.id === 'favoriteModal') closeFavoriteTitleModal();
  });

  document.addEventListener('click', (e) => {
    const watchBtn = e.target.closest('.watch-tag-btn');
    if (watchBtn) {
      e.stopPropagation();
      const watchPhenomId = watchBtn.getAttribute('data-watch-id');
      if (watchPhenomId) togglePhenomenonWatchTag(watchPhenomId);
      return;
    }

    const infoBtn = e.target.closest('.info-icon-btn');
    if (!infoBtn) return;
    e.stopPropagation();

    const sectionKey = infoBtn.getAttribute('data-info-key');
    const phenomId = infoBtn.getAttribute('data-phenom-id');
    const metricKey = infoBtn.getAttribute('data-metric-key');

    if (sectionKey && INFO_CONTENT[sectionKey]) {
      openInfoModal(INFO_CONTENT[sectionKey].title, INFO_CONTENT[sectionKey].html);
    } else if (phenomId && currentLoc && currentLoc.forecast && currentLoc.forecast[currentHourIdx]) {
      const hourData = currentLoc.forecast[currentHourIdx];
      const prevData = currentHourIdx > 0 ? currentLoc.forecast[currentHourIdx - 1] : null;
      const allScores = computeScoresWithTrends(hourData, prevData);
      const p = allScores.find(item => item.id === phenomId);
      if (p) {
        const safetyBlock = p.safetyWarning
          ? `<div class="modal-safety-box"><strong>⚠️ Eye Safety Warning:</strong> ${p.safetyWarning}</div>`
          : '';
        openInfoModal(
          `${p.name} (${p.score}% · ${p.trendLabel})`,
          `
            <h4>Common Term</h4>
            <p class="modal-common-term">${p.commonTerm}</p>
            <h4>Group & Time Context</h4>
            <p>${p.groupTitle} · Active Phase: <strong>${hourData.solar ? hourData.solar.phaseLabel : 'Current'}</strong></p>
            <h4>What You Are Observing</h4>
            <p>${p.desc}</p>
            ${safetyBlock}
            <h4>How This Score Is Calculated</h4>
            <div class="modal-formula-box">${p.formulaSummary}</div>
            <h4>Sky & Weather Observation Tip</h4>
            <p>${p.fieldTip}</p>
          `
        );
      }
    } else if (metricKey && METRIC_DEFINITIONS[metricKey]) {
      const m = METRIC_DEFINITIONS[metricKey];
      openInfoModal(
        m.title,
        `
          <h4>What It Measures</h4>
          <p>${m.desc}</p>
          <h4>Helpful Range for Sky Watching</h4>
          <div class="modal-formula-box">${m.ideal}</div>
        `
      );
    }
  });
}


function renderSolarTimelineTrack(forecast) {
  const rail = document.getElementById('sliderSolarRail');
  const markersLayer = document.getElementById('sliderSolarMarkers');
  if (!rail || !Array.isArray(forecast) || forecast.length < 2) return;

  const startMs = new Date(forecast[0].timestamp).getTime();
  const endMs = new Date(forecast[forecast.length - 1].timestamp).getTime();
  const spanMs = Math.max(1, endMs - startMs);

  // Parse "HH:MM" or "H:MM AM/PM" display clock strings into minutes since midnight
  const parseDisplayClockMinutes = (str) => {
    if (!str || typeof str !== 'string') return null;
    const m = str.trim().match(/(\d{1,2}):(\d{2})(?:\s*([AP]M))?/i);
    if (!m) return null;
    let h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const ap = m[3] ? m[3].toUpperCase() : null;
    if (ap === 'PM' && h < 12) h += 12;
    if (ap === 'AM' && h === 12) h = 0;
    return h * 60 + min;
  };

  // Collect exact sunrise & sunset timestamps per calendar day in the forecast
  const dayEvents = new Map();
  forecast.forEach((h) => {
    if (!h.timestamp) return;
    const dayKey = h.timestamp.slice(0, 10);
    if (dayEvents.has(dayKey)) return;
    const s = h.solar || {};
    const srMin = parseDisplayClockMinutes(s.sunriseDisplay);
    const ssMin = parseDisplayClockMinutes(s.sunsetDisplay);
    const baseDate = new Date(h.timestamp);
    baseDate.setHours(0, 0, 0, 0);
    const dayStartMs = baseDate.getTime();
    dayEvents.set(dayKey, {
      dayKey,
      srMs: srMin != null ? dayStartMs + srMin * 60000 : dayStartMs + (6 * 60 + 45) * 60000,
      ssMs: ssMin != null ? dayStartMs + ssMin * 60000 : dayStartMs + (17 * 60 + 15) * 60000,
      sunriseDisplay: s.sunriseDisplay || '06:45',
      sunsetDisplay: s.sunsetDisplay || '17:15'
    });
  });

  // Also include the day immediately preceding and following in case a window straddles midnight
  const allEvents = Array.from(dayEvents.values());
  const MIN = 60000;

  // Color a single sub-hourly timestamp using exact minute offsets from sunrise/sunset
  const colorForExactTime = (tMs) => {
    for (const ev of allEvents) {
      const mSr = (tMs - ev.srMs) / MIN;
      const mSs = (tMs - ev.ssMs) / MIN;
      // Dawn Blue Hour: -75m to -15m before sunrise (distinct cobalt)
      if (mSr >= -75 && mSr < -15) return '#3b82f6';
      // Sunrise Window: -15m to +45m around sunrise (warm amber)
      if (mSr >= -15 && mSr <= 45) return '#f59e0b';
      // Sunset Window: -45m to +15m around sunset (burnt orange)
      if (mSs >= -45 && mSs <= 15) return '#ea580c';
      // Dusk Blue Hour: +15m to +75m after sunset (distinct cobalt)
      if (mSs > 15 && mSs <= 75) return '#3b82f6';
      // Daytime between Sunrise Window and Sunset Window
      if (mSr > 45 && mSs < -45) return '#5b7ea1';
    }
    return '#0f172a'; // Night
  };

  // Sample every 10 minutes across the 48-hour span for crisp exact-minute bands
  const stepMs = 10 * MIN;
  const stops = [];
  let prevColor = null;
  for (let t = startMs; t <= endMs; t += stepMs) {
    const pct = (((t - startMs) / spanMs) * 100).toFixed(2);
    const c = colorForExactTime(t);
    if (c !== prevColor) {
      if (prevColor !== null) {
        stops.push(`${prevColor} ${pct}%`);
      }
      stops.push(`${c} ${pct}%`);
      prevColor = c;
    }
  }
  stops.push(`${prevColor || '#0f172a'} 100%`);
  rail.style.background = `linear-gradient(90deg, ${stops.join(', ')})`;

  // Place exact sunrise & sunset tick markers at their true percentage positions
  if (markersLayer) {
    const ticks = [];
    for (const ev of allEvents) {
      if (ev.srMs >= startMs && ev.srMs <= endMs) {
        const pct = (((ev.srMs - startMs) / spanMs) * 100).toFixed(2);
        ticks.push(`<span class="solar-event-tick tick-sunrise" style="left:${pct}%" title="Sunrise ${ev.sunriseDisplay}"></span>`);
      }
      if (ev.ssMs >= startMs && ev.ssMs <= endMs) {
        const pct = (((ev.ssMs - startMs) / spanMs) * 100).toFixed(2);
        ticks.push(`<span class="solar-event-tick tick-sunset" style="left:${pct}%" title="Sunset ${ev.sunsetDisplay}"></span>`);
      }
    }
    markersLayer.innerHTML = ticks.join('');
  }
}

function renderApp() {
  if (!currentLoc || !currentLoc.forecast || currentLoc.forecast.length === 0) return;

  const hourData = currentLoc.forecast[currentHourIdx];
  const prevData = currentHourIdx > 0 ? currentLoc.forecast[currentHourIdx - 1] : null;

  if (!hourData.solar) {
    hourData.solar = buildSolarContext(hourData.timestamp, currentLoc.lat, currentLoc.lng, {}, {});
  }
  if (prevData && !prevData.solar) {
    prevData.solar = buildSolarContext(prevData.timestamp, currentLoc.lat, currentLoc.lng, {}, {});
  }
  if (!hourData.lunar) {
    hourData.lunar = computeLunarContext(new Date(hourData.timestamp), currentLoc.lat, currentLoc.lng);
  }

  document.getElementById('locName').textContent = currentLoc.name;
  document.getElementById('locCategory').textContent = currentLoc.category;
  document.getElementById('locDescription').textContent = currentLoc.description;
  document.getElementById('locCoords').textContent = `${currentLoc.lat.toFixed(4)}°N, ${currentLoc.lng.toFixed(4)}°W`;

  document.getElementById('activeTimeLabel').textContent = `${hourData.dateDisplay} @ ${hourData.hourDisplay}`;

  const phaseBadge = document.getElementById('solarPhaseBadge');
  if (phaseBadge && hourData.solar) {
    phaseBadge.textContent = hourData.solar.phaseLabel;
    phaseBadge.className = `solar-phase-badge phase-${hourData.solar.phaseTone}`;
  }

  updateCacheLockUI();
  renderFavoritesUI();
  renderPhenomenaGroups(hourData, prevData);
  renderSolarTimelineTrack(currentLoc.forecast);
  initLocationSpatialHub();
  syncFavoritesSelect();
  renderMetricsBreakdown(hourData);
}

/**
 * Computes phenomenon scores, Common Terms, safety notes, and hour-over-hour trends.
 */
function computeScoresForHour(d) {
  const s = d.solar || buildSolarContext(d.timestamp, currentLoc ? currentLoc.lat : 37.5, currentLoc ? currentLoc.lng : -122, {}, {});
  const l = d.lunar || computeLunarContext(new Date(d.timestamp), currentLoc ? currentLoc.lat : 37.5, currentLoc ? currentLoc.lng : -122);
  const dewSpread = parseFloat(d.dewPointDepression);
  const rainPct = d.rainChancePct != null ? d.rainChancePct : 0;

  // Dampen overcast high-cloud sheets lacking mid-level texture (calibrated from NOAA METAR validation)
  const overcastSheetPenalty = (d.cloudHigh > 80 && d.cloudMid < 20) ? 18 : 0;
  const visColorAdj = d.visibilityKm > 15 ? 8 : (d.visibilityKm < 8 ? -10 : 0);

  // 1. Sunrise Color
  const rawSunriseColor = Math.round(
    (d.cloudHigh * 0.45) + (d.cloudMid * 0.35) - (d.cloudLow * 0.9) - overcastSheetPenalty + visColorAdj
  );
  const sunriseColorScore = s.isSunriseWindow
    ? clamp(rawSunriseColor)
    : (s.isDawnBlueHour ? clamp(Math.round(rawSunriseColor * 0.4)) : 0);

  // 2. Sunrise Burn
  const rawSunriseBurn = Math.round(
    (d.cloudHigh * 0.5) + (d.cloudMid * 0.35) - (d.cloudLow * 1.0) - overcastSheetPenalty + (d.visibilityKm > 14 ? 10 : (d.visibilityKm < 8 ? -10 : 0))
  );
  const sunriseBurnScore = s.isSunriseWindow
    ? clamp(rawSunriseBurn)
    : (s.isDawnBlueHour ? clamp(Math.round(rawSunriseBurn * 0.3)) : 0);

  // 3. Sunset Color
  const rawSunsetColor = Math.round(
    (d.cloudHigh * 0.45) + (d.cloudMid * 0.35) - (d.cloudLow * 0.9) - overcastSheetPenalty + visColorAdj
  );
  const sunsetColorScore = s.isSunsetWindow
    ? clamp(rawSunsetColor)
    : (s.isDuskBlueHour ? clamp(Math.round(rawSunsetColor * 0.4)) : 0);

  // 4. Sunset Burn
  const rawSunsetBurn = Math.round(
    (d.cloudHigh * 0.5) + (d.cloudMid * 0.35) - (d.cloudLow * 1.0) - overcastSheetPenalty + (d.visibilityKm > 14 ? 10 : (d.visibilityKm < 8 ? -10 : 0))
  );
  const sunsetBurnScore = s.isSunsetWindow
    ? clamp(rawSunsetBurn)
    : (s.isDuskBlueHour ? clamp(Math.round(rawSunsetBurn * 0.3)) : 0);

  // 5. Burn Potential (Calibrated time-agnostic mid/high cloud canvas readiness index)
  const burnOvercastDamp = (d.cloudHigh > 85 && d.cloudMid < 15) ? 15 : 0;
  const burnPotentialScore = clamp(Math.round(
    ((d.cloudHigh * 0.45 + d.cloudMid * 0.65) * 0.55) - (d.cloudLow * 0.6) - burnOvercastDamp + 4
  ));

  // 6. Dawn Blue Hour
  const dawnBlueScore = s.isDawnBlueHour
    ? clamp(Math.round((100 - d.cloudLow * 0.7) * 0.6 + (d.visibilityKm > 10 ? 25 : 10) + (d.windSpeed < 10 ? 15 : 0)))
    : 0;

  // 7. Dusk Blue Hour
  const duskBlueScore = s.isDuskBlueHour
    ? clamp(Math.round((100 - d.cloudLow * 0.7) * 0.6 + (d.visibilityKm > 10 ? 25 : 10) + (d.windSpeed < 10 ? 15 : 0)))
    : 0;

  // 8. Earth's Shadow and Belt of Venus
  const beltOfVenusScore = s.isTwilightOrHorizon
    ? clamp(Math.round((100 - d.cloudLow * 0.85) * 0.55 + (d.visibilityKm >= 12 ? 25 : 10) + (d.cloudHigh < 75 ? 15 : 5)))
    : 0;

  // 9. Crepuscular Rays
  const brokenCloudFactor = 100 - Math.abs(50 - ((d.cloudMid + d.cloudHigh) / 2)) * 2;
  const crepuscularScore = s.isTwilightOrHorizon
    ? clamp(Math.round(brokenCloudFactor * 0.55 + (d.visibilityKm >= 12 ? 25 : 10) + (d.cloudLow < 60 ? 15 : 0)))
    : 0;

  // 10. Sunset Green Flash (Approximate heuristic in Sunset Window: low cloud cover + high visibility)
  const greenFlashRaw = Math.round(
    (100 - d.cloudLow * 1.4) * 0.5 +
    (d.visibilityKm >= 16 ? 35 : (d.visibilityKm >= 12 ? 20 : 0)) +
    (d.cloudMid < 35 ? 15 : 0)
  );
  const sunsetGreenFlashScore = (s.isSunsetWindow && s.minsFromSunset <= 0) ? clamp(greenFlashRaw) : 0;

  // 11. Water Reflections (Blended wind/gust smoothing & capped contrast boost)
  const effectiveReflectionWind = (d.windSpeed * 0.75) + (d.windGust * 0.25);
  const calmWindScore = clamp(Math.round(100 - effectiveReflectionWind * 8.5));
  let waterReflectionScore = 0;
  let waterReflectionDesc = '';
  let waterReflectionTip = '';
  let waterReflectionFormula = '';

  if (s.isNight) {
    waterReflectionScore = clamp(Math.round(calmWindScore * 0.82 + (d.visibilityKm >= 8 ? 18 : 6)));
    waterReflectionDesc = 'Calm water reflecting boat harbors, piers, bridges, and lit cityscapes after dark.';
    waterReflectionFormula = '82% Calm Blended Wind/Gust + Visibility Clarity (+18%) during Night hours';
    waterReflectionTip = 'Look along sheltered marinas, canals, or waterfront promenades where shore and boat lights reflect off still water.';
  } else if (s.isDawnBlueHour || s.isDuskBlueHour || s.isSunriseWindow || s.isSunsetWindow) {
    const skyColorBoost = Math.min(18, Math.round(d.cloudHigh * 0.2 + (d.cloudLow < 40 ? 12 : 0)));
    waterReflectionScore = clamp(Math.round(calmWindScore * 0.78 + skyColorBoost));
    waterReflectionDesc = 'Calm water mirroring twilight sky tones, horizon color, and early or evening shore lights.';
    waterReflectionFormula = '78% Calm Blended Wind/Gust + Capped Twilight Sky Boost (max +18%) in Dawn/Dusk & Golden windows';
    waterReflectionTip = 'Pick a protected cove, pond, or harbor basin out of the breeze so sky colors and lights stay unbroken.';
  } else {
    const dayContrastBoost = Math.min(16, Math.round((d.cloudMid + d.cloudHigh) * 0.14));
    waterReflectionScore = clamp(Math.round(calmWindScore * 0.78 + dayContrastBoost));
    waterReflectionDesc = 'Calm water reflecting daytime sky, cloud shapes, boats, or buildings in sheltered spots.';
    waterReflectionFormula = '78% Calm Blended Wind/Gust + Capped Sky/Cloud Contrast Boost (max +16%) during Daytime hours';
    waterReflectionTip = 'Sheltered slips, river bends, and leeward shorelines hold crisp reflections best when surface breezes stay light.';
  }

  // 12. Fog & Low Mist (Softer calm-air wind penalty, wider dew-spread curve, rain washout check)
  const effectiveFogWind = Math.max(0, d.windSpeed - 2.0);
  const fogHumPts = d.humidity >= 90 ? 46 : (d.humidity >= 82 ? 30 : (d.humidity >= 74 ? 14 : 4));
  const fogDewPts = dewSpread <= 1.8 ? 40 : (dewSpread <= 2.6 ? 28 : (dewSpread <= 3.4 ? 14 : 0));
  const rainFogAdj = rainPct >= 50 ? -12 : 0;
  const fogScore = clamp(Math.round(fogHumPts + fogDewPts - (effectiveFogWind * 4.0) + rainFogAdj));

  // 13. Valley Fog (Calibrated moisture/dew-spread sensitivity & calm-breeze tolerance)
  const valleyTimingBonus = (s.isNight || s.isDawnBlueHour || s.isSunriseWindow) ? 12 : -8;
  const valleyHumPts = d.humidity >= 88 ? 44 : (d.humidity >= 80 ? 28 : (d.humidity >= 72 ? 12 : 4));
  const valleyDewPts = dewSpread <= 1.6 ? 42 : (dewSpread <= 2.4 ? 30 : (dewSpread <= 3.2 ? 16 : 0));
  const valleyFogScore = clamp(Math.round(
    valleyHumPts + valleyDewPts - (effectiveFogWind * 4.5) + valleyTimingBonus + rainFogAdj
  ));

  // 14. Milky Way Clarity (Layer-weighted cloud opacity + smooth moon curve & horizon check)
  const weightedNightCloud = Math.min(100, (d.cloudLow * 1.0) + (d.cloudMid * 0.75) + (d.cloudHigh * 0.25));
  const nightOpenSky = clamp(100 - weightedNightCloud);
  const effectiveMoonIllum = l.isMoonAboveHorizon ? d.moonPhase : (d.moonPhase * 0.15);
  const moonDarknessBonus = Math.round(25 * Math.pow(Math.max(0, 1 - effectiveMoonIllum), 1.4));
  const milkyWayScore = s.isNight
    ? clamp(Math.round(nightOpenSky * 0.65 + moonDarknessBonus + (d.visibilityKm > 14 ? 10 : 0)))
    : 0;

  // 15. Storm Light (Stricter pressure/gust thresholds + precipitation probability awareness)
  const stormPressurePts = Math.abs(d.pressureTrend) >= 1.5 ? 22 : (Math.abs(d.pressureTrend) >= 0.8 ? 10 : 0);
  const stormGustPts = d.windGust >= 14 ? 15 : (d.windGust >= 10 ? 7 : 0);
  const stormRainPts = rainPct >= 40 ? 15 : (rainPct >= 20 ? 7 : 0);
  const stormLightScore = clamp(Math.round(
    (d.cloudMid * 0.4) + (d.cloudLow * 0.2) + stormPressurePts + stormGustPts + stormRainPts
  ));

  // 16. Dramatic Storms / Golden Hour Light
  const goldenStormWeight = s.isTwilightOrHorizon ? 1.0 : 0.35;
  const dramaticStormGoldenScore = clamp(Math.round(
    ((d.cloudMid * 0.45) + (d.pressureTrend > 0.5 ? 25 : 10) + (d.visibilityKm > 12 ? 20 : 5)) * goldenStormWeight
  ));

  return [
    {
      id: 'sunrise-color',
      group: 'golden-twilight',
      groupTitle: 'Golden & Twilight Light',
      name: 'Sunrise Color',
      commonTerm: 'Colorful Dawn Sky / Morning Glow',
      score: sunriseColorScore,
      desc: 'Morning dawn light coloring high and mid clouds near sunrise.',
      formulaSummary: 'Active in Sunrise window (this score is scaled down to 40% during Dawn Blue Hour rather than getting the full Sunrise Window score, and drops to 0% outside both windows): 45% High + 35% Mid − 90% Low Cloud − Overcast Sheet Penalty + Clarity',
      fieldTip: 'Face toward the eastern sky as dawn approaches; broken high and mid clouds catch warm hues best when the horizon stays open.'
    },
    {
      id: 'sunrise-burn',
      group: 'golden-twilight',
      groupTitle: 'Golden & Twilight Light',
      name: 'Sunrise Burn',
      commonTerm: 'Fiery Red/Orange Morning Sky ("Sky on Fire")',
      score: sunriseBurnScore,
      desc: 'Bright morning light illuminating high and mid clouds without low-cloud blockage or flat overcast.',
      formulaSummary: 'Active in Sunrise window: 50% High + 35% Mid − 100% Low Cloud − Overcast Sheet Penalty + Visibility',
      fieldTip: 'Watch for sudden bursts of orange and gold when the horizon stays open beneath textured mid/high cloud layers.'
    },
    {
      id: 'sunset-color',
      group: 'golden-twilight',
      groupTitle: 'Golden & Twilight Light',
      name: 'Sunset Color',
      commonTerm: 'Colorful Evening Sunset Sky',
      score: sunsetColorScore,
      desc: 'Evening dusk light tinting clouds around sunset.',
      formulaSummary: 'Active in Sunset window (softly in Dusk Blue Hour): 45% High + 35% Mid − 90% Low Cloud − Overcast Sheet Penalty + Clarity',
      fieldTip: 'Look toward the western sky and surrounding clouds as the sun nears the horizon.'
    },
    {
      id: 'sunset-burn',
      group: 'golden-twilight',
      groupTitle: 'Golden & Twilight Light',
      name: 'Sunset Burn',
      commonTerm: 'Vivid Sunset Afterglow ("Sky on Fire")',
      score: sunsetBurnScore,
      desc: 'Rich evening light igniting high/mid clouds when low clouds do not block the path.',
      formulaSummary: 'Active in Sunset window: 50% High + 35% Mid − 100% Low Cloud − Overcast Sheet Penalty + Visibility',
      fieldTip: 'Linger just after sunset—textured high clouds often glow brightest right after the sun dips below the horizon.'
    },
    {
      id: 'burn-potential',
      group: 'golden-twilight',
      groupTitle: 'Golden & Twilight Light',
      name: 'Burn Potential',
      commonTerm: 'Cloud Canvas Readiness for Dawn/Dusk Color',
      score: burnPotentialScore,
      desc: 'Time-agnostic check of mid- and high-level cloud layers that could catch angled light.',
      formulaSummary: 'All hours: 55% Weighted(Mid + High Cloud) − 60% Low Cloud − Flat Overcast Dampening + 4%',
      fieldTip: 'Use this at any hour as a cloud-layer check to see if the upper sky has broken structure ready for dawn or dusk.'
    },
    {
      id: 'dawn-blue-hour',
      group: 'golden-twilight',
      groupTitle: 'Golden & Twilight Light',
      name: 'Dawn Blue Hour',
      commonTerm: 'Pre-Sunrise Deep Blue Twilight',
      score: dawnBlueScore,
      desc: 'Soft pre-sunrise twilight when deep blue sky tones emerge before dawn color.',
      formulaSummary: 'Active in pre-sunrise twilight: Calm/open sky + clear visibility',
      fieldTip: 'Step outside before sunrise while the sky still holds a cool, even blue tone before warm horizon light arrives.'
    },
    {
      id: 'dusk-blue-hour',
      group: 'golden-twilight',
      groupTitle: 'Golden & Twilight Light',
      name: 'Dusk Blue Hour',
      commonTerm: 'Post-Sunset Deep Blue Twilight',
      score: duskBlueScore,
      desc: 'Post-sunset twilight window when rich blue sky balances warm city or harbor lights.',
      formulaSummary: 'Active in post-sunset twilight: Calm/open sky + clear visibility',
      fieldTip: 'Watch right after sunset color fades—balanced twilight light makes buildings, bridges, and harbors stand out cleanly.'
    },
    {
      id: 'earths-shadow-belt-of-venus',
      group: 'golden-twilight',
      groupTitle: 'Golden & Twilight Light',
      name: "Earth's Shadow & Belt of Venus",
      commonTerm: 'Pink Twilight Arch & Dark Horizon Band (Opposite the Sun)',
      score: beltOfVenusScore,
      desc: 'Dark blue-grey Earth shadow band and pinkish Belt of Venus glow opposite the low sun.',
      formulaSummary: 'Active in Twilight / low sun: Open opposite horizon + clean visibility',
      fieldTip: 'Turn your back to the rising or setting sun and look low across the opposite sky for the pink band above a dark shadow.'
    },
    {
      id: 'crepuscular-rays',
      group: 'golden-twilight',
      groupTitle: 'Golden & Twilight Light',
      name: 'Crepuscular Rays',
      commonTerm: 'Sunbeams / "God Rays" Through Clouds',
      score: crepuscularScore,
      desc: 'Approximate check for sunbeams fanning through broken clouds or gaps around a low sun.',
      formulaSummary: 'Approximate heuristic in low sun/twilight: Broken clouds + clear air',
      fieldTip: 'Look toward the low sun—or along beams streaming past cloud edges and terrain—when scattered clouds break up direct light.'
    },
    {
      id: 'sunset-green-flash',
      group: 'golden-twilight',
      groupTitle: 'Golden & Twilight Light',
      name: 'Sunset Green Flash',
      commonTerm: 'Brief Emerald Rim or Flash as the Sun Sets',
      score: sunsetGreenFlashScore,
      desc: 'Approximate sunset-window check for a brief green rim or flash right as the top of the sun dips below a sharp, unobstructed horizon.',
      safetyWarning: 'Never look directly at the bright sun or view it through binoculars, telescopes, or telephoto lenses without certified solar filters—direct solar viewing can cause permanent eye injury. Only glance toward the horizon once the sun is dimmed and nearly below the horizon line.',
      formulaSummary: 'Approximate Sunset-window cue: Very low horizon cloud cover + high visibility (>12–16 km) + unobstructed horizon',
      fieldTip: 'Requires a sharp, unobstructed distant horizon (such as open ocean or a high overlook) and crisp air; watch only in the final seconds as the dimmed upper rim vanishes.'
    },
    {
      id: 'water-reflections',
      group: 'golden-twilight',
      groupTitle: 'Golden & Twilight Light',
      name: 'Water Reflections',
      commonTerm: 'Glassy / Mirror-Like Water Reflections',
      score: waterReflectionScore,
      desc: waterReflectionDesc,
      formulaSummary: waterReflectionFormula,
      fieldTip: waterReflectionTip
    },
    {
      id: 'fog-low-mist',
      group: 'fog-mist',
      groupTitle: 'Mist & Fog',
      name: 'Fog & Low Mist',
      commonTerm: 'Ground Mist / Coastal Fog Layer',
      score: fogScore,
      desc: 'High moisture and tight temperature–dew-point spread creating low mist or fog.',
      formulaSummary: 'Graduated Humidity + Expanded Dew Point Spread (≤3.4°C) − Light-Breeze Adjusted Wind',
      fieldTip: 'Look across open fields, coastlines, or ridges where cool, moist air lingers with little wind to mix it away.'
    },
    {
      id: 'valley-fog',
      group: 'fog-mist',
      groupTitle: 'Mist & Fog',
      name: 'Valley Fog',
      commonTerm: 'Lowland / River Basin Blanket Fog',
      score: valleyFogScore,
      desc: 'Settled mist or fog pooling in low basins and valleys under calm conditions.',
      formulaSummary: 'Graduated Humidity + Expanded Dew Point Spread (≤3.2°C) − Light-Breeze Adjusted Wind + Cool/Dawn Timing',
      fieldTip: 'Look from higher terrain looking down into low valleys or river basins during calm, humid early hours.'
    },
    {
      id: 'milky-way-clarity',
      group: 'night-sky',
      groupTitle: 'Night Sky',
      name: 'Milky Way Clarity',
      commonTerm: 'Clear Stargazing & Milky Way Visibility',
      score: milkyWayScore,
      desc: 'Dark-sky star and Milky Way visibility when night is dark and low/mid clouds are clear.',
      formulaSummary: 'Active at Night: 65% Layer-Weighted Open Sky (Low/Mid weighted over thin High cirrus) + Smooth Moon & Horizon Curve + Clarity',
      fieldTip: 'Give your eyes 15–20 minutes away from bright screens or lights after dark—and check Moonset time if the moon is bright.'
    },
    {
      id: 'storm-light',
      group: 'storm-dynamics',
      groupTitle: 'Storm Dynamics',
      name: 'Storm Light',
      commonTerm: 'Moody Dark Clouds with Bright Sky Breaks',
      score: stormLightScore,
      desc: 'Moody, high-contrast sky light driven by layered clouds, gusts, pressure shifts, or nearby showers.',
      formulaSummary: 'Mid/Low Cloud Structure + Significant Barometric Shift (≥0.8 hPa) + Gusts (≥10 mph) + Rain Probability',
      fieldTip: 'Watch how dark cloud bases contrast against brighter breaks or sunlit edges as weather systems move through.'
    },
    {
      id: 'dramatic-storms-golden',
      group: 'storm-dynamics',
      groupTitle: 'Storm Dynamics',
      name: 'Dramatic Storms / Golden Hour Light',
      commonTerm: 'Clearing Storm Clouds Lit by Low Golden Sun',
      score: dramaticStormGoldenScore,
      desc: 'Dynamic storm clouds meeting low-angle golden or twilight light.',
      formulaSummary: 'Mid Cloud + Rising Pressure (>0.5 hPa) / Clarity, weighted by Low Sun / Twilight',
      fieldTip: 'Check the sky right as showers ease near morning or evening—clearing edges often catch dramatic warm light.'
    }
  ];
}

function computeScoresWithTrends(hourData, prevData) {
  const currentItems = computeScoresForHour(hourData);
  const prevItems = prevData ? computeScoresForHour(prevData) : null;
  const prevMap = new Map();

  if (prevItems) {
    prevItems.forEach(item => prevMap.set(item.id, item.score));
  }

  return currentItems.map(item => {
    if (!prevData || !prevMap.has(item.id)) {
      return {
        ...item,
        delta: null,
        trendSymbol: '—',
        trendClass: 'trend-flat',
        trendLabel: 'Baseline hour'
      };
    }

    const prevScore = prevMap.get(item.id);
    const delta = item.score - prevScore;

    if (delta >= 5) {
      return {
        ...item,
        delta,
        trendSymbol: '↑',
        trendClass: 'trend-up',
        trendLabel: `Rising (+${delta} pts vs prior hr)`
      };
    }
    if (delta <= -5) {
      return {
        ...item,
        delta,
        trendSymbol: '↓',
        trendClass: 'trend-down',
        trendLabel: `Falling (${delta} pts vs prior hr)`
      };
    }
    return {
      ...item,
      delta,
      trendSymbol: '→',
      trendClass: 'trend-flat',
      trendLabel: `Steady (${delta >= 0 ? '+' : ''}${delta} pts vs prior hr)`
    };
  });
}

function renderPhenomenaGroups(hourData, prevData) {
  const scores = computeScoresWithTrends(hourData, prevData);
  const container = document.getElementById('phenomenaGroupsContainer');

  const activeFav = currentLoc ? favorites.find(f => f.id === currentLoc.id) : null;
  const watchedSet = new Set(activeFav && Array.isArray(activeFav.watchedPhenomena) ? activeFav.watchedPhenomena : []);
  const filterToWatched = Boolean(activeFav && showOnlyTaggedForFavorite);

  const groups = [
    {
      key: 'golden-twilight',
      title: '🌅 Golden & Twilight Light',
      subtitle: 'Dawn/dusk color & burn windows, twilight bands, green flash, and calm-water reflections'
    },
    {
      key: 'fog-mist',
      title: '🌫️ Mist & Fog',
      subtitle: 'Low mist, high-humidity saturation, and valley fog conditions'
    },
    {
      key: 'night-sky',
      title: '🌌 Night Sky',
      subtitle: 'Dark-sky clarity and night star visibility'
    },
    {
      key: 'storm-dynamics',
      title: '⛈️ Storm Dynamics',
      subtitle: 'Active cloud contrast, pressure shifts, and storm-edge light'
    }
  ];

  const groupsHtml = groups.map(grp => {
    const groupItems = scores.filter(s => {
      if (s.group !== grp.key) return false;
      if (filterToWatched) return watchedSet.has(s.id);
      return true;
    });

    if (groupItems.length === 0) return '';

    const cardsHtml = groupItems.map(item => {
      const isHigh = item.score >= alertThreshold;
      const scoreClass = item.score >= 75 ? 'score-high' : (item.score >= 50 ? 'score-mid' : 'score-low');
      const colorHex = item.score >= 75 ? '#00F5D4' : (item.score >= 50 ? '#F59E0B' : '#64748B');
      const hasWarning = Boolean(item.safetyWarning);
      const infoBtnClass = hasWarning ? 'info-icon-btn info-warning' : 'info-icon-btn';
      const infoBtnTitle = hasWarning
        ? `Warning, common term & observation tip for ${item.name}`
        : `Common term & observation tip for ${item.name}`;
      const isWatched = watchedSet.has(item.id);
      const watchBtnHtml = activeFav
        ? `<button class="watch-tag-btn ${isWatched ? 'watched' : ''}" data-watch-id="${item.id}" title="${isWatched ? 'Remove watch tag for this favorite' : 'Tag with 👁 to watch for this favorite'}" aria-pressed="${isWatched}">\u{1F441}</button>`
        : '';

      return `
        <div class="phenomenon-card ${isHigh ? 'high-alert' : ''}">
          <div>
            <div class="phenomenon-header">
              <span class="phenomenon-title">${item.name}</span>
              <div class="header-right-actions">
                ${watchBtnHtml}
                <span class="trend-pill ${item.trendClass}" title="${item.trendLabel}" aria-label="${item.trendLabel}">${item.trendSymbol}</span>
                <span class="score-badge ${scoreClass}">${item.score}%</span>
                <button class="${infoBtnClass}" data-phenom-id="${item.id}" title="${infoBtnTitle}">ℹ️</button>
              </div>
            </div>
            <p class="phenomenon-desc verbose-only-text">${item.desc}</p>
            <div class="phenomenon-formula-note verbose-only-text">${item.formulaSummary}</div>
          </div>
          <div class="score-bar-bg">
            <div class="score-bar-fill" style="width: ${item.score}%; background-color: ${colorHex};"></div>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="phenomena-group-block">
        <div class="group-header">
          <div>
            <div class="group-title">${grp.title}</div>
            <div class="group-subtitle verbose-only-text">${grp.subtitle}</div>
          </div>
        </div>
        <div class="phenomena-grid">
          ${cardsHtml}
        </div>
      </div>
    `;
  }).filter(Boolean).join('');

  if (filterToWatched && groupsHtml === '') {
    container.innerHTML = `
      <div class="phenomena-group-block">
        <p class="subtext">No phenomena are tagged with <strong>\u{1F441}</strong> yet for <strong>${activeFav.name}</strong>. Tap <strong>Show All</strong> on the Favorite Locations card below, then tap <strong>\u{1F441}</strong> on the phenomena you want to watch here.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = groupsHtml;
}

function renderMetricsBreakdown(d) {
  const container = document.getElementById('metricsBreakdown');
  const isMetric = unitSystem === 'metric';
  const s = d.solar || buildSolarContext(d.timestamp, currentLoc ? currentLoc.lat : 37.5, currentLoc ? currentLoc.lng : -122, {}, {});
  const l = d.lunar || computeLunarContext(new Date(d.timestamp), currentLoc ? currentLoc.lat : 37.5, currentLoc ? currentLoc.lng : -122);

  const tidalActive = Boolean(currentHasTidalWaterInRadius && (d.tideHeightFt != null || d.waveHeightFt != null));
  const tideArrow = d.tideTrendArrow || '→';
  const tideStageText = d.tideTrendLabel || 'Coastal tidal stage';

  const tideValFormatted = d.tideHeightFt != null
    ? (isMetric ? `${(d.tideHeightFt * 0.3048).toFixed(2)} m` : `${d.tideHeightFt} ft`)
    : null;
  const waveValFormatted = d.waveHeightFt != null
    ? (isMetric ? `${(d.waveHeightFt * 0.3048).toFixed(2)} m` : `${d.waveHeightFt} ft`)
    : null;

  const tideDisplayVal = tidalActive && tideValFormatted ? `${tideValFormatted} ${tideArrow}` : 'Not Applicable';
  const waveDisplayVal = tidalActive && waveValFormatted ? waveValFormatted : 'Not Applicable';

  const radiusNote = isMetric
    ? `No tidal waters in ${(monitoringRadiusMiles * 1.60934).toFixed(1)} km radius`
    : `No tidal waters in ${monitoringRadiusMiles} mi radius`;

  // Selective dual readouts on Air Temp & Dew Point
  const airTempDisplay = d.airTempF != null && d.airTempC != null
    ? (isMetric ? `${d.airTempC}°C (${d.airTempF}°F)` : `${d.airTempF}°F (${d.airTempC}°C)`)
    : '--';
  const dewPointDisplay = d.dewPointF != null && d.dewPointC != null
    ? (isMetric ? `${d.dewPointC}°C (${d.dewPointF}°F)` : `${d.dewPointF}°F (${d.dewPointC}°C)`)
    : '--';

  const dewSpreadC = parseFloat(d.dewPointDepression);
  const dewSpreadDisplay = !Number.isNaN(dewSpreadC)
    ? (isMetric ? `${d.dewPointDepression}°C` : `${(dewSpreadC * 1.8).toFixed(1)}°F (${d.dewPointDepression}°C)`)
    : `${d.dewPointDepression}°C`;

  const windSpeedVal = isMetric
    ? `${(d.windSpeed * 1.60934).toFixed(1)} km/h`
    : `${d.windSpeed} mph`;
  const windGustVal = isMetric
    ? `${(d.windGust * 1.60934).toFixed(1)} km/h`
    : `${d.windGust} mph`;
  const windNote = isMetric ? '<6.5 km/h for calm water' : '<4 mph for calm water';

  const visKm = parseFloat(d.visibilityKm);
  const visDisplay = !Number.isNaN(visKm)
    ? (isMetric ? `${d.visibilityKm} km` : `${(visKm * 0.621371).toFixed(1)} mi`)
    : `${d.visibilityKm} km`;
  const visNote = isMetric ? '>15 km for clear visibility' : '>9.3 mi for clear visibility';

  const azLat = currentLoc && Number.isFinite(currentLoc.lat) ? currentLoc.lat : 37.5;
  const azDate = new Date(d.timestamp || Date.now());
  const azSolarDecl = estimateSolarDeclinationDeg(azDate);
  const sunriseAz = s.sunriseAzimuthDisplay || formatAzimuthDeg(computeRiseSetAzimuthDeg(azLat, azSolarDecl, true));
  const sunsetAz = s.sunsetAzimuthDisplay || formatAzimuthDeg(computeRiseSetAzimuthDeg(azLat, azSolarDecl, false));
  const moonDeclDeg = Number.isFinite(l.moonDeclinationDeg) ? l.moonDeclinationDeg : (azSolarDecl * 0.85);
  const moonriseAz = l.moonriseAzimuthDisplay || formatAzimuthDeg(computeRiseSetAzimuthDeg(azLat, moonDeclDeg, true));
  const moonsetAz = l.moonsetAzimuthDisplay || formatAzimuthDeg(computeRiseSetAzimuthDeg(azLat, moonDeclDeg, false));

  const metrics = [
    { key: 'airTemp', label: 'Air Temp', val: airTempDisplay, note: '2m surface air temperature' },
    { key: 'dewPoint', label: 'Dew Point', val: dewPointDisplay, note: 'Condensation temperature' },
    { key: 'dewPointDepression', label: 'Dew Pt Spread', val: dewSpreadDisplay, note: isMetric ? '<2.0°C condenses mist' : '<3.6°F (<2.0°C) condenses mist' },
    { key: 'humidity', label: 'Humidity', val: `${d.humidity}%`, note: '≥88% supports fog/mist' },
    { key: 'cloudHigh', label: 'Clouds High', val: `${d.cloudHigh}%`, note: '>8 km / >26k ft · Cirrus layer' },
    { key: 'cloudMid', label: 'Clouds Mid', val: `${d.cloudMid}%`, note: '3–8 km / 10–26k ft · Texture' },
    { key: 'cloudLow', label: 'Clouds Low', val: `${d.cloudLow}%`, note: '0–3 km / 0–10k ft · <20% open' },
    { key: 'rainChance', label: 'Chance of Rain', val: `${d.rainChancePct != null ? d.rainChancePct : 0}%`, note: 'Hourly rain probability' },
    { key: 'windSpeed', label: 'Wind Speed', val: windSpeedVal, note: windNote },
    { key: 'windGusts', label: 'Wind Gusts', val: windGustVal, note: 'Surface gustiness' },
    { key: 'visibility', label: 'Visibility', val: visDisplay, note: visNote },
    { key: 'sunriseTime', label: 'Sunrise', val: s.sunriseDisplay || '--', note: `Azimuth: ${sunriseAz}` },
    { key: 'sunsetTime', label: 'Sunset', val: s.sunsetDisplay || '--', note: `Azimuth: ${sunsetAz}` },
    { key: 'moonriseTime', label: 'Moonrise', val: l.moonriseDisplay || '--', note: `Azimuth: ${moonriseAz}` },
    { key: 'moonsetTime', label: 'Moonset', val: l.moonsetDisplay || '--', note: `Azimuth: ${moonsetAz}` },
    {
      key: 'moonPhaseProgress',
      label: 'Moon Phase',
      val: `${l.phaseName} (${l.illuminationPct}% lit)`,
      note: `Cycle progression: ${l.cyclePercent}%`
    },
    {
      key: 'waveHeight',
      label: 'Swell / Wave',
      val: waveDisplayVal,
      isNA: !tidalActive,
      note: tidalActive ? 'Tidal water wave height' : radiusNote
    },
    {
      key: 'tideLevel',
      label: 'Tide Level',
      val: tideDisplayVal,
      isNA: !(tidalActive && d.tideHeightFt != null),
      note: tidalActive && d.tideHeightFt != null
        ? `${tideStageText} (${tideArrow})${d.tideSourceLabel ? ' · ' + d.tideSourceLabel : ''}`
        : radiusNote
    }
  ];

  container.innerHTML = metrics.map(m => `
    <div class="metric-pill">
      <div>
        <div class="metric-top-row">
          <span class="metric-label">${m.label}</span>
          <button class="info-icon-btn" data-metric-key="${m.key}" title="About ${m.label}">ℹ️</button>
        </div>
        <div class="metric-val ${m.isNA ? 'metric-val-na' : ''}">${m.val}</div>
      </div>
      <div class="metric-verbose-note verbose-only-text">${m.note}</div>
    </div>
  `).join('');
}

function clamp(val) {
  return Math.min(100, Math.max(0, val));
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js')
      .then(() => console.log('AtmosPhotic SW Registered'))
      .catch(err => console.log('SW Registration failed:', err));
  }
}

async function openReadmeModal() {
  try {
    const res = await fetch('./README.md', { cache: 'no-cache' });
    if (!res.ok) throw new Error('README fetch failed');
    const md = await res.text();
    const formatted = md
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/^### (.*)$/gm, '<h4>$1</h4>')
      .replace(/^## (.*)$/gm, '<h4>$1</h4>')
      .replace(/^# (.*)$/gm, '<h4>$1</h4>')
      .replace(/^- (.*)$/gm, '<li>$1</li>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    openInfoModal('AtmosPhotic Release Notes (README.md)', `<div class="readme-modal-content">${formatted}</div>`);
  } catch (err) {
    openInfoModal('AtmosPhotic Beta v1.0.0', '<p>Unable to load README.md while offline. Reconnect to view the full rolling changelog.</p>');
  }
}

function openUserGuideModal() {
  const modal = document.getElementById('userGuideModal');
  const searchInput = document.getElementById('userGuideSearchInput');
  if (!modal) return;
  if (searchInput) {
    searchInput.value = '';
    filterUserGuideSections('');
  }
  modal.classList.remove('hidden');
}

function closeUserGuideModal() {
  const modal = document.getElementById('userGuideModal');
  if (modal) modal.classList.add('hidden');
}

function filterUserGuideSections(query) {
  const q = String(query || '').trim().toLowerCase();
  const sections = document.querySelectorAll('#userGuideModalBody .guide-section');
  sections.forEach((sec) => {
    const text = (sec.textContent + ' ' + (sec.dataset.guideTopic || '')).toLowerCase();
    sec.classList.toggle('hidden', Boolean(q) && !text.includes(q));
  });
}

function openContactAdminModal() {
  var modal = document.getElementById('contactAdminModal');
  var feedbackEl = document.getElementById('contactFormFeedback');
  var subjectInput = document.getElementById('contactSubjectInput');
  if (!modal) return;

  if (feedbackEl) {
    feedbackEl.classList.add('hidden');
    feedbackEl.classList.remove('error');
    feedbackEl.innerHTML = '';
  }

  if (subjectInput && !subjectInput.value.trim() && currentLoc) {
    subjectInput.value = 'AtmosPhotic Feedback - ' + currentLoc.name;
  }

  modal.classList.remove('hidden');
  var nameInput = document.getElementById('contactSenderName');
  if (nameInput) {
    setTimeout(function () { nameInput.focus(); }, 50);
  }
}

function closeContactAdminModal() {
  var modal = document.getElementById('contactAdminModal');
  if (modal) modal.classList.add('hidden');
}

async function tryBackgroundRelayPost(record) {
  var provider = CONTACT_BACKEND_CONFIG.provider === 'formspree' ? 'formspree' : 'web3forms';
  var key = provider === 'formspree'
    ? String(CONTACT_BACKEND_CONFIG.formspreeFormId || '').trim()
    : String(CONTACT_BACKEND_CONFIG.web3formsAccessKey || '').trim();

  if (!key) return null;

  if (provider === 'formspree') {
    var fsRes = await fetch('https://formspree.io/f/' + encodeURIComponent(key), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        name: record.name,
        email: record.replyEmail || undefined,
        _subject: '[AtmosPhotic - ' + record.category + '] ' + record.subject,
        category: record.category,
        subject: record.subject,
        locationContext: record.locationContext,
        submittedAt: record.submittedAt,
        message: record.message
      })
    });
    if (!fsRes.ok) throw new Error('Formspree status ' + fsRes.status);
    return 'Formspree';
  }

  var w3Res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({
      access_key: key,
      from_name: 'AtmosPhotic PWA',
      name: record.name,
      email: record.replyEmail || 'noreply@atmosphotic.app',
      subject: '[AtmosPhotic - ' + record.category + '] ' + record.subject,
      category: record.category,
      location_context: record.locationContext,
      submitted_at: record.submittedAt,
      message: record.message + '\n\nActive Pin: ' + record.locationContext + '\nSubmitted: ' + record.submittedAt
    })
  });
  var w3Data = await w3Res.json().catch(function () { return {}; });
  if (!w3Res.ok || w3Data.success === false) {
    throw new Error(w3Data.message || ('Web3Forms status ' + w3Res.status));
  }
  return 'Web3Forms';
}

function initObfuscatedContactEmail() {
  var slot = document.getElementById('contactEmailSlot');
  if (!slot) return;

  var triggerBtn = document.createElement('button');
  triggerBtn.type = 'button';
  triggerBtn.className = 'footer-contact-btn';
  triggerBtn.textContent = 'Contact Administrator';
  triggerBtn.addEventListener('click', openContactAdminModal);
  slot.appendChild(triggerBtn);

  var closeBtn = document.getElementById('closeContactModalBtn');
  var cancelBtn = document.getElementById('cancelContactBtn');
  var modal = document.getElementById('contactAdminModal');
  var form = document.getElementById('contactAdminForm');

  if (closeBtn) closeBtn.addEventListener('click', closeContactAdminModal);
  if (cancelBtn) cancelBtn.addEventListener('click', closeContactAdminModal);
  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target && e.target.id === 'contactAdminModal') closeContactAdminModal();
    });
  }

  if (form) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      var nameEl = document.getElementById('contactSenderName');
      var emailEl = document.getElementById('contactSenderEmail');
      var topicEl = document.getElementById('contactTopicSelect');
      var subjEl = document.getElementById('contactSubjectInput');
      var msgEl = document.getElementById('contactMessageInput');
      var feedbackEl = document.getElementById('contactFormFeedback');
      var submitBtn = document.getElementById('submitContactBtn');

      var nameVal = nameEl ? nameEl.value.trim() : '';
      var emailVal = emailEl ? emailEl.value.trim() : '';
      var topicVal = topicEl ? topicEl.value.trim() : 'General';
      var subjectVal = subjEl ? subjEl.value.trim() : '';
      var messageVal = msgEl ? msgEl.value.trim() : '';

      if (!nameVal || !subjectVal || !messageVal) {
        if (feedbackEl) {
          feedbackEl.textContent = 'Please fill in your name, subject, and message before submitting.';
          feedbackEl.classList.add('error');
          feedbackEl.classList.remove('hidden');
        }
        return;
      }

      var locSummary = currentLoc
        ? (currentLoc.name + ' (' + currentLoc.lat.toFixed(4) + ', ' + currentLoc.lng.toFixed(4) + ' - ' + monitoringRadiusMiles + ' mi)')
        : 'Unknown location';

      var submissionRecord = {
        id: 'msg-' + Date.now(),
        submittedAt: new Date().toISOString(),
        name: nameVal,
        replyEmail: emailVal,
        category: topicVal,
        subject: subjectVal,
        message: messageVal,
        locationContext: locSummary
      };

      try {
        var existing = JSON.parse(localStorage.getItem(CONTACT_SUBMISSIONS_KEY) || '[]');
        if (!Array.isArray(existing)) existing = [];
        existing.unshift(submissionRecord);
        localStorage.setItem(CONTACT_SUBMISSIONS_KEY, JSON.stringify(existing.slice(0, 25)));
      } catch (storageErr) {
        console.warn('Unable to store feedback log locally:', storageErr);
      }

      var relayProvider = null;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';
      }

      try {
        relayProvider = await tryBackgroundRelayPost(submissionRecord);
      } catch (relayErr) {
        console.warn('Background relay unavailable:', relayErr);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Submit Feedback';
        }
      }

      if (feedbackEl) {
        feedbackEl.classList.remove('error', 'hidden');
        var safeName = nameVal.replace(/</g, '&lt;');
        var statusMsg = relayProvider
          ? ('Sent directly to Administrator via ' + relayProvider + ' and saved locally.')
          : 'Feedback recorded in-app.';
        feedbackEl.innerHTML = '<div><strong>' + statusMsg + '</strong> Thank you, ' + safeName + '!</div>';
      }

      if (msgEl) msgEl.value = '';
    });
  }
}


// ==========================================================================
// Consolidated Location & Spatial Hub Controls (r21)
// ==========================================================================
function syncFavoritesSelect() {
  const selectEl = document.getElementById('favoritesSelect');
  if (!selectEl) return;
  const favs = (typeof getFavorites === 'function')
    ? getFavorites()
    : (Array.isArray(window.favorites) ? window.favorites : (typeof favorites !== 'undefined' && Array.isArray(favorites) ? favorites : []));

  const curId = (typeof currentLoc !== 'undefined' && currentLoc) ? `${currentLoc.lat.toFixed(4)},${currentLoc.lng.toFixed(4)}` : '';
  const options = [];

  if (!favs || favs.length === 0) {
    options.push('<option value="">Favorites: None saved</option>');
  } else {
    options.push('<option value="">Favorites: Select a spot…</option>');
    favs.forEach((f, idx) => {
      const fid = `${Number(f.lat).toFixed(4)},${Number(f.lng).toFixed(4)}`;
      const isSelected = fid === curId ? ' selected' : '';
      const cachedTag = (typeof isLocationCacheLocked === 'function' && isLocationCacheLocked(f.lat, f.lng)) ? ' (Cached)' : '';
      const safeName = (f.name || `Favorite ${idx + 1}`).replace(/</g, '&lt;').replace(/>/g, '&gt;');
      options.push(`<option value="fav:${idx}"${isSelected}>★ ${safeName}${cachedTag}</option>`);
    });
  }
  options.push('<option value="__save_current__">+ Save Current Location</option>');
  selectEl.innerHTML = options.join('');
}


function clearLocationSearchField(focusInput = false) {
  const inputEl = document.getElementById('locationSearchInput');
  const clearBtn = document.getElementById('clearSearchBtn');
  const dropdown = document.getElementById('searchResultsDropdown');
  if (inputEl) {
    inputEl.value = '';
    if (focusInput) inputEl.focus();
  }
  if (clearBtn) {
    clearBtn.classList.add('hidden');
  }
  if (dropdown) {
    dropdown.classList.add('hidden');
    dropdown.innerHTML = '';
  }
}

function initSearchClearButton() {
  const inputEl = document.getElementById('locationSearchInput');
  const clearBtn = document.getElementById('clearSearchBtn');
  if (!inputEl || !clearBtn || clearBtn.dataset.clearBound) return;
  clearBtn.dataset.clearBound = '1';

  const syncClearVisibility = () => {
    clearBtn.classList.toggle('hidden', !inputEl.value);
  };

  inputEl.addEventListener('input', syncClearVisibility);
  clearBtn.addEventListener('click', () => {
    clearLocationSearchField(true);
  });
  syncClearVisibility();
}

function initLocationSpatialHub() {
  initSearchClearButton();
  const hubRenameBtn = document.getElementById('hubRenameFavBtn');
  if (hubRenameBtn && !hubRenameBtn.dataset.hubBound) {
    hubRenameBtn.dataset.hubBound = '1';
    hubRenameBtn.addEventListener('click', () => {
      if (typeof currentLoc === 'undefined' || !currentLoc) return;
      const target = (typeof favorites !== 'undefined' && Array.isArray(favorites))
        ? favorites.find(f => f.id === currentLoc.id)
        : null;
      if (target && typeof openFavoriteTitleModal === 'function') {
        openFavoriteTitleModal(target, true);
      }
    });
  }

  const hubDeleteBtn = document.getElementById('hubDeleteFavBtn');
  const deleteModal = document.getElementById('deleteFavModal');
  const deleteMsg = document.getElementById('deleteFavModalMessage');
  const closeDeleteBtn = document.getElementById('closeDeleteFavModalBtn');
  const cancelDeleteBtn = document.getElementById('cancelDeleteFavBtn');
  const confirmDeleteBtn = document.getElementById('confirmDeleteFavBtn');
  let pendingDeleteFavId = null;

  const closeDeleteModal = () => {
    pendingDeleteFavId = null;
    if (deleteModal) {
      deleteModal.classList.add('hidden');
      deleteModal.style.display = 'none';
    }
  };

  if (hubDeleteBtn && !hubDeleteBtn.dataset.hubBound) {
    hubDeleteBtn.dataset.hubBound = '1';
    hubDeleteBtn.addEventListener('click', () => {
      if (typeof currentLoc === 'undefined' || !currentLoc) return;
      pendingDeleteFavId = currentLoc.id;
      const favName = currentLoc.name || 'this favorite';
      if (deleteMsg) {
        deleteMsg.textContent = `Remove "${favName}" from your saved favorites?`;
      }
      if (deleteModal) {
        deleteModal.classList.remove('hidden');
        deleteModal.style.display = 'flex';
      }
    });
  }

  if (deleteModal && !deleteModal.dataset.escBound) {
    deleteModal.dataset.escBound = '1';
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !deleteModal.classList.contains('hidden')) {
        closeDeleteModal();
      }
    });
  }

  if (closeDeleteBtn && !closeDeleteBtn.dataset.hubBound) {
    closeDeleteBtn.dataset.hubBound = '1';
    closeDeleteBtn.addEventListener('click', closeDeleteModal);
  }
  if (cancelDeleteBtn && !cancelDeleteBtn.dataset.hubBound) {
    cancelDeleteBtn.dataset.hubBound = '1';
    cancelDeleteBtn.addEventListener('click', closeDeleteModal);
  }
  if (deleteModal && !deleteModal.dataset.hubBound) {
    deleteModal.dataset.hubBound = '1';
    deleteModal.addEventListener('click', (e) => {
      if (e.target === deleteModal) closeDeleteModal();
    });
  }
  if (confirmDeleteBtn && !confirmDeleteBtn.dataset.hubBound) {
    confirmDeleteBtn.dataset.hubBound = '1';
    confirmDeleteBtn.addEventListener('click', () => {
      const targetId = pendingDeleteFavId;
      closeDeleteModal();
      if (!targetId) return;
      if (typeof favorites !== 'undefined' && Array.isArray(favorites)) {
        favorites = favorites.filter(f => f.id !== targetId);
        localStorage.setItem('atmosphotic_favorites', JSON.stringify(favorites));
        if (typeof renderFavoritesUI === 'function') renderFavoritesUI();
        if (typeof syncFavoritesSelect === 'function') syncFavoritesSelect();
      }
    });
  }

  const selectEl = document.getElementById('favoritesSelect');
  if (selectEl && !selectEl.dataset.hubBound) {
    selectEl.dataset.hubBound = '1';
    selectEl.addEventListener('change', () => {
      const val = selectEl.value;
      if (!val) return;
      if (val === '__save_current__') {
        const favBtn = document.getElementById('favoriteToggleBtn');
        if (favBtn) favBtn.click();
        setTimeout(syncFavoritesSelect, 50);
        return;
      }
      if (val.startsWith('fav:')) {
        const idx = parseInt(val.slice(4), 10);
        const favs = (typeof favorites !== 'undefined' && Array.isArray(favorites)) ? favorites : [];
        const picked = favs[idx];
        if (picked && typeof loadWeatherDataForLocation === 'function') {
          clearLocationSearchField(false);
          loadWeatherDataForLocation({
            ...picked,
            watchedPhenomena: Array.isArray(picked.watchedPhenomena) ? [...picked.watchedPhenomena] : [],
            forecast: []
          }, true);
        }
      }
    });
  }

  const toggleMapBtn = document.getElementById('toggleMapBtn');
  const hubMapWrapper = document.getElementById('hubMapWrapper');
  const toggleMapLabel = document.getElementById('toggleMapLabel');
  const toggleMapArrow = document.getElementById('toggleMapArrow');
  if (toggleMapBtn && hubMapWrapper && !toggleMapBtn.dataset.hubBound) {
    toggleMapBtn.dataset.hubBound = '1';
    toggleMapBtn.addEventListener('click', () => {
      const isCollapsed = hubMapWrapper.classList.toggle('map-collapsed');
      toggleMapBtn.setAttribute('aria-expanded', String(!isCollapsed));
      if (toggleMapLabel) toggleMapLabel.textContent = 'Map';
      if (toggleMapArrow) toggleMapArrow.textContent = isCollapsed ? '▼' : '▲';
      if (!isCollapsed && typeof map !== 'undefined' && map && typeof map.invalidateSize === 'function') {
        requestAnimationFrame(() => map.invalidateSize());
      }
    });
  }
}


// Beta v1.0.0 (r40): Dismissible Add to Home Screen Nudge (after 2nd visit)
(function initA2hsNudge() {
  const banner = document.getElementById('a2hsBanner');
  const installBtn = document.getElementById('a2hsInstallBtn');
  const dismissBtn = document.getElementById('a2hsDismissBtn');
  if (!banner || !dismissBtn) return;

  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (isStandalone) return;

  try {
    if (localStorage.getItem('atmosphotic_a2hs_dismissed') === '1') return;
    const prevVisits = parseInt(localStorage.getItem('atmosphotic_visit_count') || '0', 10) || 0;
    const visits = prevVisits + 1;
    localStorage.setItem('atmosphotic_visit_count', String(visits));
    if (visits > 2) {
      banner.hidden = false;
    }
  } catch (e) {
    // Ignore storage errors in restricted contexts
  }

  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn) installBtn.hidden = false;
  });

  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      banner.hidden = true;
      try { localStorage.setItem('atmosphotic_a2hs_dismissed', '1'); } catch (e) {}
    });
  }

  dismissBtn.addEventListener('click', () => {
    banner.hidden = true;
    try { localStorage.setItem('atmosphotic_a2hs_dismissed', '1'); } catch (e) {}
  });
})();
