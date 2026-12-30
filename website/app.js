const form = document.querySelector('#ride-form');
const results = document.querySelector('#results');
const pickupInput = document.querySelector('#pickup');
const dropInput = document.querySelector('#drop');
const rideTypeInput = document.querySelector('#ride-type');
const cabClassField = document.querySelector('#cab-class-field');
const cabClassInput = document.querySelector('#cab-class');
const quoteHistoryKey = 'farescout-observed-quotes-v1';
const savedEstimateKey = 'farescout-saved-estimates-v1';
const routeStatus = document.querySelector('#route-status');
const submitButton = form.querySelector('button[type="submit"]');
const places = [
  'Vishwakarma University, Kondhwa Budruk, Pune',
  'VIT Pune, Bibwewadi, Pune',
  'Viman Nagar, Pune',
  'Vishrantwadi, Pune',
  'Pune Railway Station, Pune',
  'Swargate Bus Station, Pune',
  'Pune Airport, Lohegaon, Pune',
  'FC Road, Pune',
  'Shivajinagar, Pune',
  'Hinjawadi Phase 1, Pune',
  'MG Road, Bengaluru',
  'Indiranagar, Bengaluru',
  'Majestic Bus Station, Bengaluru',
  'Bengaluru City Railway Station, Bengaluru',
  'Kempegowda International Airport, Bengaluru'
];
const geocodeCache = new Map();
const routeCache = new Map();
let lastGeocodeRequestAt = 0;
let lastRouteRequestAt = 0;
let currentEstimate = null;

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function fetchJson(url, serviceName) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal
    });
    if (!response.ok) throw new Error(`${serviceName} returned ${response.status}.`);
    return await response.json();
  } catch (error) {
    if (error.name === 'AbortError') throw new Error(`${serviceName} took too long. Try again in a moment.`);
    if (error instanceof TypeError) throw new Error(`Could not reach ${serviceName}. Check your internet connection and try again.`);
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function labelForFeature(feature, fallback) {
  const properties = feature.properties || {};
  const parts = [properties.name, properties.street, properties.city || properties.town || properties.municipality, properties.state, properties.country]
    .filter(Boolean)
    .filter((part, index, all) => all.findIndex((candidate) => candidate.toLocaleLowerCase() === part.toLocaleLowerCase()) === index);
  return parts.join(', ') || fallback;
}

function cityForFeature(feature, fallback) {
  const properties = feature.properties || {};
  const candidates = [properties.city, properties.city_district, properties.town, properties.municipality, properties.village, properties.county, properties.state_district].filter(Boolean);
  const configuredLabels = { pune: 'Pune', mumbai: 'Mumbai', bengaluru: 'Bengaluru', chandigarh: 'Chandigarh' };
  const configuredCity = candidates
    .map((candidate) => window.FareModel.normalizeCity(candidate))
    .find((candidate) => Object.hasOwn(configuredLabels, candidate));
  return configuredLabels[configuredCity] || candidates[0] || properties.name || fallback;
}

async function geocodeLocation(value) {
  const query = value.trim();
  const cacheKey = query.toLocaleLowerCase();
  if (geocodeCache.has(cacheKey)) return geocodeCache.get(cacheKey);

  const coordinates = query.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
  const url = new URL(coordinates ? 'https://photon.komoot.io/reverse' : 'https://photon.komoot.io/api/');
  if (coordinates) {
    url.searchParams.set('lat', coordinates[1]);
    url.searchParams.set('lon', coordinates[2]);
  } else {
    url.searchParams.set('q', query);
    url.searchParams.set('countrycode', 'IN');
    url.searchParams.set('limit', '1');
    url.searchParams.set('lang', 'en');
  }

  const wait = Math.max(0, 1000 - (Date.now() - lastGeocodeRequestAt));
  if (wait) await delay(wait);
  lastGeocodeRequestAt = Date.now();
  const response = await fetchJson(url, 'Location search');
  const feature = response.features?.[0];
  if (!feature?.geometry?.coordinates) {
    throw new Error(`Could not find “${query}”. Add a nearby area or city and try again.`);
  }
  const [longitude, latitude] = feature.geometry.coordinates;
  const resolved = {
    longitude: Number(longitude),
    latitude: Number(latitude),
    city: cityForFeature(feature, query),
    label: labelForFeature(feature, query)
  };
  if (!Number.isFinite(resolved.longitude) || !Number.isFinite(resolved.latitude)) {
    throw new Error(`Could not locate “${query}”. Try a more specific address.`);
  }
  geocodeCache.set(cacheKey, resolved);
  return resolved;
}

async function getRoadDistance(pickup, drop) {
  const key = `${pickup.longitude},${pickup.latitude};${drop.longitude},${drop.latitude}`;
  if (routeCache.has(key)) return routeCache.get(key);
  const wait = Math.max(0, 1000 - (Date.now() - lastRouteRequestAt));
  if (wait) await delay(wait);
  lastRouteRequestAt = Date.now();
  const routeUrl = new URL(`https://router.project-osrm.org/route/v1/driving/${key}`);
  routeUrl.searchParams.set('overview', 'false');
  routeUrl.searchParams.set('steps', 'false');
  routeUrl.searchParams.set('alternatives', 'false');
  const response = await fetchJson(routeUrl, 'Road routing');
  const meters = response.routes?.[0]?.distance;
  if (response.code !== 'Ok' || !Number.isFinite(meters) || meters <= 0) {
    throw new Error('A road route could not be found for these locations. Try nearby addresses.');
  }
  const distanceKm = meters / 1000;
  if (distanceKm > 200) throw new Error('This estimator supports trips up to 200 km. Choose locations within the same city or nearby area.');
  routeCache.set(key, distanceKm);
  return distanceKm;
}

function setupPlaceSuggestions(input, list) {
  let activeIndex = -1;
  const close = () => {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    activeIndex = -1;
  };
  const choose = (value) => {
    input.value = value;
    close();
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const render = () => {
    const query = input.value.trim().toLocaleLowerCase();
    list.replaceChildren();
    activeIndex = -1;
    if (!query) return close();
    const matches = places.filter((place) => place.toLocaleLowerCase().includes(query)).slice(0, 6);
    if (!matches.length) return close();
    matches.forEach((place, index) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'suggestion-option';
      option.id = `${list.id}-option-${index}`;
      option.setAttribute('role', 'option');
      option.textContent = place;
      option.addEventListener('pointerdown', (event) => event.preventDefault());
      option.addEventListener('click', () => choose(place));
      list.append(option);
    });
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  };
  input.addEventListener('input', render);
  input.addEventListener('focus', render);
  input.addEventListener('blur', () => setTimeout(close, 120));
  input.addEventListener('keydown', (event) => {
    const options = [...list.querySelectorAll('.suggestion-option')];
    if (list.hidden || !options.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      activeIndex = event.key === 'ArrowDown'
        ? (activeIndex + 1) % options.length
        : (activeIndex - 1 + options.length) % options.length;
      options.forEach((option, index) => option.classList.toggle('active', index === activeIndex));
      input.setAttribute('aria-activedescendant', options[activeIndex].id);
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      choose(options[activeIndex].textContent);
    } else if (event.key === 'Escape') {
      close();
    }
  });
}

setupPlaceSuggestions(pickupInput, document.querySelector('#pickup-suggestions'));
setupPlaceSuggestions(dropInput, document.querySelector('#drop-suggestions'));

function syncCabClassVisibility() {
  const isCab = rideTypeInput.value === 'cab';
  cabClassField.hidden = !isCab;
  cabClassInput.disabled = !isCab;
}

rideTypeInput.addEventListener('change', syncCabClassVisibility);
syncCabClassVisibility();

const vehicleLabels = { bike: 'Bike / Moto', auto: 'Auto rickshaw', cab: 'Cab' };
const serviceUrls = {
  Ola: 'https://www.olacabs.com/',
  Uber: 'https://www.uber.com/in/en/ride/',
  Rapido: 'https://www.rapido.bike/'
};

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const pickup = pickupInput.value.trim();
  const drop = dropInput.value.trim();
  const rideType = rideTypeInput.value;
  currentEstimate = null;
  results.hidden = true;
  routeStatus.textContent = 'Finding both places and calculating the road distance…';
  submitButton.disabled = true;
  submitButton.textContent = 'Finding route…';
  try {
    const pickupPlace = await geocodeLocation(pickup);
    const dropPlace = await geocodeLocation(drop);
    const distanceKm = await getRoadDistance(pickupPlace, dropPlace);
    const city = pickupPlace.city || dropPlace.city || 'India';
    const category = vehicleLabels[rideType];
    const vehicleClass = rideType === 'cab' ? cabClassInput.value : 'standard';
    const reference = window.FareModel.reference(city, category, distanceKm, vehicleClass);
    const rawEstimates = window.FareModel.estimate({ city, category, vehicleClass, distanceKm, history: readQuoteHistory() });
    const validFares = rawEstimates.map((estimate) => estimate.fare).filter(Number.isFinite);
    const lowestFare = validFares.length ? Math.min(...validFares) : null;
    const lowestCount = lowestFare === null ? 0 : validFares.filter((fare) => fare === lowestFare).length;
    const hasPuneCabBand = window.FareModel.normalizeCity(city) === 'pune' && rideType === 'cab' && reference && !reference.proxy;
    const modelEstimates = rawEstimates.map((estimate) => ({
      ...estimate,
      referenceFare: reference?.amount ?? null,
      referenceSource: reference?.source ?? '',
      referenceIsProxy: Boolean(reference?.proxy),
      gapFromCheapest: Number.isFinite(estimate.fare) && lowestFare !== null ? estimate.fare - lowestFare : null,
      gapFromCheapestPercent: Number.isFinite(estimate.fare) && lowestFare > 0 ? ((estimate.fare - lowestFare) / lowestFare) * 100 : null,
      surgeBand: hasPuneCabBand ? { low: reference.amount * 0.75, high: reference.amount * 1.5 } : null,
      lowestCount
    }));
    currentEstimate = {
      pickup,
      drop,
      city,
      category,
      vehicleClass,
      distanceKm,
      estimates: modelEstimates
    };

    const vehicleDescription = rideType === 'cab' ? `${category} · ${cabClassInput.selectedOptions[0].textContent}` : category;
    document.querySelector('#route-summary').textContent = `${pickup} → ${drop} · ${distanceKm.toFixed(1)} km road distance · ${city} · ${vehicleDescription}`;
    renderModelEstimates(modelEstimates);
    const fares = modelEstimates.map((estimate) => estimate.fare).filter(Number.isFinite);
    const sameFare = fares.length > 1 && new Set(fares).size === 1;
    const usesNationalProxy = modelEstimates.some((estimate) => estimate.referenceIsProxy);
    document.querySelector('#model-note').textContent = sameFare
      ? usesNationalProxy
        ? `${city} has no configured ${category} tariff, so all three currently use the same low-confidence India-wide proxy. Their matching imported observations have not produced different estimates yet. Road distance uses a car route; actual bike and auto routes may differ.`
        : `All three currently resolve to the same ${city} reference tariff. That does not mean the apps charge the same: provider-specific pricing is private, and distinct estimates need enough matching imported observations. Road distance uses a car route; actual bike and auto routes may differ.`
      : `Provider differences here come from matching imported observations. The reference is a published city baseline where available; demand, traffic, tolls, fees, and offers are not modelled as live data. Road distance uses a car route; actual bike and auto routes may differ.`;
    if (rideType === 'cab' && window.FareModel.normalizeCity(city) !== 'pune') {
      document.querySelector('#model-note').textContent += ` This city does not have a configured class-wise cab tariff; the selected class is recorded for matching observations, while the estimate uses the city's general cab benchmark.`;
    }
    if (hasPuneCabBand) {
      document.querySelector('#model-note').textContent += ` The 0.75×–1.5× band refers to Maharashtra surge-model pricing; it compares the base fare only, does not determine legality, and convenience-fee pricing follows separate treatment.`;
    }
    document.querySelector('#save-status').textContent = '';
    document.querySelector('#save-estimate').disabled = false;
    routeStatus.textContent = `Route found: ${distanceKm.toFixed(1)} km by road. Estimates are shown below.`;
    results.hidden = false;
    results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (error) {
    routeStatus.textContent = error.message || 'Could not calculate this route. Please try again.';
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = 'Calculate estimated fares <span>↗</span>';
  }
});

function formatRupees(amount) {
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(amount)}`;
}

function formatSignedRupees(amount) {
  if (amount > 0) return `+${formatRupees(amount)}`;
  if (amount < 0) return `−${formatRupees(Math.abs(amount))}`;
  return formatRupees(0);
}

function renderModelEstimates(estimates) {
  const container = document.querySelector('#model-estimates');
  container.replaceChildren();
  estimates.forEach((estimate) => {
    const row = document.createElement('div');
    row.className = `model-row${estimate.calibrated ? ' calibrated' : ''}`;
    const service = document.createElement('div');
    service.className = 'model-service';
    const name = document.createElement('b');
    name.textContent = estimate.provider;
    const status = document.createElement('small');
    status.textContent = estimate.status;
    const openService = document.createElement('a');
    openService.className = 'app-link';
    openService.href = serviceUrls[estimate.provider];
    openService.target = '_blank';
    openService.rel = 'noopener noreferrer';
    openService.textContent = `Open ${estimate.provider} site ↗`;
    service.append(name, status, openService);
    const estimateValue = document.createElement('div');
    estimateValue.className = 'model-value';
    estimateValue.textContent = estimate.fare === null ? 'No estimate' : formatRupees(estimate.fare);
    const range = document.createElement('small');
    range.className = 'model-range';
    range.textContent = estimate.low === null ? estimate.source : `Typical fit band ₹${estimate.low}–₹${estimate.high}`;
    const cheapest = document.createElement('small');
    cheapest.className = 'model-comparison';
    if (estimate.gapFromCheapest === null) {
      cheapest.textContent = 'No comparable estimate';
    } else if (estimate.gapFromCheapest === 0) {
      cheapest.textContent = `${estimate.lowestCount > 1 ? 'Tied for lowest' : 'Lowest estimate'} · gap ₹0 (0%)`;
    } else {
      cheapest.textContent = `${formatSignedRupees(estimate.gapFromCheapest)} (${estimate.gapFromCheapestPercent.toFixed(1)}%) vs lowest`;
    }
    const reference = document.createElement('small');
    reference.className = 'model-comparison';
    if (estimate.referenceFare > 0 && Number.isFinite(estimate.fare)) {
      const delta = estimate.fare - estimate.referenceFare;
      reference.textContent = `vs ${estimate.referenceIsProxy ? 'India-wide proxy' : 'city reference'} ${formatRupees(estimate.referenceFare)} · ${formatSignedRupees(delta)} · ${(estimate.fare / estimate.referenceFare).toFixed(2)}×`;
    } else {
      reference.textContent = 'No reference fare available';
    }
    const band = document.createElement('small');
    band.className = 'model-comparison';
    if (estimate.surgeBand) {
      const inBand = estimate.fare >= estimate.surgeBand.low && estimate.fare <= estimate.surgeBand.high;
      band.textContent = estimate.calibrated
        ? `Pune surge-model band ${formatRupees(estimate.surgeBand.low)}–${formatRupees(estimate.surgeBand.high)} · ${inBand ? 'estimate inside band' : 'estimate outside band; verify app quote'}`
        : `Pune surge-model band ${formatRupees(estimate.surgeBand.low)}–${formatRupees(estimate.surgeBand.high)} · baseline only, app quote not checked`;
    }
    const details = document.createElement('div');
    details.className = 'model-detail';
    details.append(estimateValue, cheapest, reference);
    if (estimate.surgeBand) details.append(band);
    details.append(range);
    row.append(service, details);
    container.append(row);
  });
}

document.querySelector('#save-estimate').addEventListener('click', () => {
  if (!currentEstimate) return;
  const button = document.querySelector('#save-estimate');
  const records = readSavedEstimates();
  records.push({ ...currentEstimate, savedAt: new Date().toISOString() });
  try {
    localStorage.setItem(savedEstimateKey, JSON.stringify(records));
    document.querySelector('#save-status').textContent = 'Saved in this browser. Open Saved estimates to review it.';
    button.disabled = true;
  } catch {
    document.querySelector('#save-status').textContent = 'Could not save in this browser. Check available site storage.';
  }
});

document.querySelector('#edit-route').addEventListener('click', () => {
  document.querySelector('#compare').scrollIntoView({ behavior: 'smooth', block: 'center' });
  pickupInput.focus({ preventScroll: true });
});

function readQuoteHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(quoteHistoryKey) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readSavedEstimates() {
  try {
    const parsed = JSON.parse(localStorage.getItem(savedEstimateKey) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

document.querySelector('#use-location').addEventListener('click', () => {
  const button = document.querySelector('#use-location');
  if (!navigator.geolocation) {
    button.title = 'Location is not available in this browser';
    return;
  }
  button.disabled = true;
  button.textContent = '…';
  navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    // Reverse geocoding needs a location service. Keep coordinates local and readable.
    pickupInput.value = `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`;
    button.disabled = false;
    button.textContent = '◎';
  }, () => {
    button.disabled = false;
    button.textContent = '◎';
    button.title = 'Could not get your location. Check browser permission.';
  }, { enableHighAccuracy: false, timeout: 10000 });
});
